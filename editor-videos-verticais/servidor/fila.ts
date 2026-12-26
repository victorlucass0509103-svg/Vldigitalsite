// Fila de exportação: um vídeo por vez, cada um em seu processo. O erro de um não derruba os outros.
import { type ChildProcess, fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { roteiroTxt } from '../motor/instrucoes.ts';
import { paraSrt } from '../motor/legenda.ts';
import { novoId } from '../motor/padroes.ts';
import { montagem } from '../motor/tempo.ts';
import type { Projeto, Versao } from '../motor/tipos.ts';
import { PRONTOS, TEMP, dentro, livre, nomeDeArquivo } from './caminhos.ts';
import type { Aviso, PedidoExportacao } from './exportar-trabalho.ts';
import { roteiroIrmao } from './processos.ts';
import { Falha, existe, gravarAtomico, lerProjeto, pastaProjeto } from './projetos.ts';

export type EstadoTrabalho = 'na-fila' | 'som' | 'imagem' | 'final' | 'pronto' | 'erro' | 'cancelado';
export interface Trabalho {
  id: string; projetoId: string; versaoId: string; projeto: string; nome: string; estado: EstadoTrabalho;
  /** Quadros prontos e total: o progresso é contado, não estimado. */
  feito: number; total: number; duracao: number; bytes?: number; arquivo?: string; srt?: string; txt?: string; erro?: string; tentativas: number; criadoEm: string; comecouEm?: string; terminouEm?: string;
}
const vivos: EstadoTrabalho[] = ['na-fila', 'som', 'imagem', 'final'];
export const emAndamento = (t: Trabalho) => vivos.includes(t.estado);

export const srtDaVersao = (v: Versao) => paraSrt(montagem(v).cenas.map((c) => ({ inicioCena: c.inicio, falas: c.cena.falas })), v.legendas.maxPalavras);

export class Fila {
  trabalhos: Trabalho[] = [];
  private copias = new Map<string, Projeto>();
  private atual: { t: Trabalho; filho: ChildProcess } | null = null;
  private registro = path.join(TEMP, 'fila.json');

  constructor() {
    try {
      const l = JSON.parse(fs.readFileSync(this.registro, 'utf8')) as Trabalho[];
      this.trabalhos = l.filter((t) => t.estado !== 'pronto' || (t.arquivo && fs.existsSync(path.join(PRONTOS, t.arquivo)))).map((t) => (emAndamento(t) ? { ...t, estado: 'erro', erro: 'O editor foi fechado durante a exportação. Tente de novo.' } : t));
    } catch { /* primeira abertura */ }
  }
  private gravar() { try { fs.mkdirSync(TEMP, { recursive: true }); gravarAtomico(this.registro, JSON.stringify(this.trabalhos.slice(-60))); } catch { /* o histórico é só conveniência */ } }
  private achar(id: string) { const t = this.trabalhos.find((x) => x.id === id); if (!t) throw new Falha(404, 'Este item não está mais na fila.'); return t; }

  /** A versão é copiada agora: editar depois não muda o que está na fila. */
  adicionar(projetoId: string, versoes: string[]): Trabalho[] {
    const pr = lerProjeto(projetoId), novos = versoes.map((vid) => {
      const v = pr.versoes.find((x) => x.id === vid); if (!v) throw new Falha(404, 'Uma das versões não existe mais.');
      if (!v.cenas.length) throw new Falha(400, `A versão “${v.nome}” está sem cenas.`);
      const m = montagem(v), t: Trabalho = { id: novoId('t'), projetoId, versaoId: vid, projeto: pr.nome, nome: v.nome, estado: 'na-fila', feito: 0, total: Math.round(m.duracao * 30), duracao: m.duracao, tentativas: 1, criadoEm: new Date().toISOString() };
      this.copias.set(t.id, structuredClone({ ...pr, versoes: [v] })); return t;
    });
    this.trabalhos.push(...novos); this.gravar(); this.proximo(); return novos;
  }
  repetir(id: string): Trabalho {
    const t = this.achar(id); if (emAndamento(t)) return t;
    if (!this.copias.has(id)) { const pr = existe(t.projetoId) ? lerProjeto(t.projetoId) : null, v = pr?.versoes.find((x) => x.id === t.versaoId); if (!pr || !v) throw new Falha(404, 'A versão não existe mais no projeto. Coloque outra na fila.'); this.copias.set(id, structuredClone({ ...pr, versoes: [v] })); Object.assign(t, { nome: v.nome, projeto: pr.nome, duracao: montagem(v).duracao, total: Math.round(montagem(v).duracao * 30) }); }
    Object.assign(t, { estado: 'na-fila', feito: 0, erro: undefined, arquivo: undefined, srt: undefined, txt: undefined, bytes: undefined, comecouEm: undefined, terminouEm: undefined, tentativas: t.tentativas + 1 });
    this.trabalhos = [...this.trabalhos.filter((x) => x !== t), t]; this.gravar(); this.proximo(); return t;
  }
  cancelar(id: string): Trabalho {
    const t = this.achar(id); if (!emAndamento(t)) return t;
    Object.assign(t, { estado: 'cancelado', terminouEm: new Date().toISOString() });
    if (this.atual?.t === t) { const f = this.atual.filho; try { f.send('cancelar'); } catch { /* já saiu */ } setTimeout(() => { if (f.exitCode === null && f.signalCode === null) f.kill('SIGKILL'); }, 4000).unref(); }
    this.gravar(); return t;
  }
  /** Tira da lista; o vídeo pronto continua na pasta. */
  remover(id: string) { const t = this.achar(id); if (emAndamento(t)) this.cancelar(id); this.trabalhos = this.trabalhos.filter((x) => x !== t); this.copias.delete(id); this.gravar(); }
  caminho(id: string, tipo: 'mp4' | 'srt' | 'txt'): string { const t = this.achar(id), r = tipo === 'mp4' ? t.arquivo : t[tipo]; if (!r) throw new Falha(404, 'O arquivo ainda não está pronto.'); const f = dentro(PRONTOS, r); if (!fs.existsSync(f)) throw new Falha(404, 'O arquivo foi movido ou apagado da pasta de vídeos prontos.'); return f; }
  encerrar() { for (const t of this.trabalhos) if (emAndamento(t)) this.cancelar(t.id); }

  private proximo() {
    if (this.atual) return;
    const t = this.trabalhos.find((x) => x.estado === 'na-fila'); if (!t) return;
    const pr = this.copias.get(t.id), falhar = (m: string) => { Object.assign(t, { estado: 'erro', erro: m, terminouEm: new Date().toISOString() }); this.gravar(); };
    let saida = '', base = '', nome = '';
    try {
      if (!pr) throw new Error('Os dados desta versão se perderam. Coloque-a na fila de novo.');
      base = path.join(PRONTOS, nomeDeArquivo(pr.nome, 'Vídeo sem nome')); fs.mkdirSync(base, { recursive: true });
      saida = livre(base, nomeDeArquivo(t.nome, 'Vídeo'), '.mp4'); nome = saida.slice(0, -4);
    } catch (e) { falhar((e as Error).message); setImmediate(() => this.proximo()); return; }
    const filho = fork(roteiroIrmao('exportar-trabalho'), { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], serialization: 'json' }); let erro = '', resposta = false;
    this.atual = { t, filho }; Object.assign(t, { estado: 'som', comecouEm: new Date().toISOString() }); this.gravar();
    filho.stderr?.on('data', (d) => { erro = (erro + d).slice(-1500); });
    filho.on('message', (a: Aviso) => {
      if (t.estado === 'cancelado') return;
      if (a.tipo === 'progresso') Object.assign(t, { estado: a.etapa, ...(a.etapa === 'som' ? {} : { feito: a.feito, total: a.total }) });
      else if (a.tipo === 'erro') { resposta = true; falhar(a.mensagem); }
      else {
        resposta = true; const v = pr!.versoes[0], rel = (f: string) => path.relative(PRONTOS, f);
        try { fs.writeFileSync(`${nome}.srt`, `\ufeff${srtDaVersao(v)}`); fs.writeFileSync(`${nome}.txt`, `\ufeff${roteiroTxt(pr!, v)}`); Object.assign(t, { srt: rel(`${nome}.srt`), txt: rel(`${nome}.txt`) }); } catch { /* o vídeo é o que importa */ }
        Object.assign(t, { estado: 'pronto', feito: t.total, arquivo: rel(saida), bytes: a.bytes, duracao: a.duracao, terminouEm: new Date().toISOString() }); this.gravar();
      }
    });
    filho.on('error', (e) => { if (!resposta && t.estado !== 'cancelado') { resposta = true; falhar(e.message); } });
    filho.on('exit', (c) => {
      if (!resposta && t.estado !== 'cancelado') falhar(`A exportação parou sem concluir${c === null ? '' : ` (código ${c})`}. ${erro.trim().split('\n').slice(-1)[0] ?? ''}`.trim());
      if (t.estado !== 'pronto') for (const f of [`${saida}.parcial.mp4`, `${saida}.parcial.wav`]) try { fs.rmSync(f, { force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* o próximo início do editor limpa */ }
      if (this.atual?.filho === filho) this.atual = null;
      this.proximo();
    });
    filho.send({ projeto: pr!, versaoId: t.versaoId, pasta: pastaProjeto(t.projetoId), saida } satisfies PedidoExportacao);
  }
}
