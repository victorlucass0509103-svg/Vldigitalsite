// Cópia editável do projeto: um ZIP com o projeto e as mídias que ele usa.
import { Unzip, UnzipInflate, UnzipPassThrough, Zip, ZipDeflate, ZipPassThrough, strToU8 } from 'fflate';
import fs from 'node:fs';
import path from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { once } from 'node:events';
import { novoId } from '../motor/padroes.ts';
import type { Midia, Projeto } from '../motor/tipos.ts';
import { dentro } from './caminhos.ts';
import { Falha, gravarAtomico, lerProjeto, pastaProjeto } from './projetos.ts';

const LIMITE = 3.9 * 1024 ** 3, CAMPOS = ['arquivo', 'proxy', 'audio', 'miniatura', 'ultimoQuadro'] as const;
const LEIA = 'Cópia editável de um projeto de vídeo.\r\n\r\nPara abrir: no editor, vá em “Projetos”, escolha “Abrir cópia (.zip)” e selecione este arquivo.\r\nNão é preciso descompactar.\r\n';

function arquivosDo(p: Projeto): string[] {
  const s = new Set<string>(); for (const m of p.midias) { for (const c of CAMPOS) if (m[c]) s.add(m[c]!); if (m.tira) s.add(m.tira.arquivo); }
  return [...s].filter((r) => { try { return fs.existsSync(dentro(pastaProjeto(p.id), r)); } catch { return false; } });
}
export function tamanhoDaCopia(id: string): number { return arquivosDo(lerProjeto(id)).reduce((a, r) => a + fs.statSync(path.join(pastaProjeto(id), r)).size, 0); }

export async function exportarZip(id: string, saida: Writable): Promise<void> {
  const p = lerProjeto(id), arqs = arquivosDo(p), dir = pastaProjeto(id);
  if (tamanhoDaCopia(id) > LIMITE) throw new Falha(413, 'O projeto passa de 3,9 GB e não cabe em um ZIP. Copie a pasta do projeto inteira.');
  let falha: Error | null = null, cheio = false;
  const z = new Zip((e, d, fim) => { if (e) { falha = e; saida.destroy(e); return; } if (!saida.write(d)) cheio = true; if (fim) saida.end(); });
  const texto = (nome: string, s: string) => { const f = new ZipDeflate(nome, { level: 6 }); z.add(f); f.push(strToU8(s), true); };
  texto('LEIA-ME.txt', LEIA); const { revisao: _, ...limpo } = p as Projeto & { revisao?: number }; texto('projeto.json', JSON.stringify(limpo, null, 1));
  for (const r of arqs) {
    // mídia já é comprimida: guardar sem comprimir é mais rápido e não muda o tamanho
    const f = new ZipPassThrough(r.replaceAll('\\', '/')); z.add(f);
    for await (const b of fs.createReadStream(path.join(dir, r), { highWaterMark: 1 << 20 })) { if (falha || saida.destroyed) return; f.push(new Uint8Array(b as Buffer)); if (cheio) { cheio = false; await Promise.race([once(saida, 'drain'), once(saida, 'close')]); } }
    f.push(new Uint8Array(0), true);
  }
  z.end();
}

const NOME = /^midias\/[\w\u00c0-\u017f][\w\u00c0-\u017f .()-]{0,150}$/;
const ok = (r: unknown): r is string => typeof r === 'string' && NOME.test(r) && !r.includes('..');
/** Abre uma cópia. O conteúdo é conferido: só entram o projeto e arquivos da pasta de mídias. */
export async function importarZip(fluxo: Readable): Promise<Projeto> {
  const id = novoId('p'), dir = pastaProjeto(id), partes: Uint8Array[] = []; let erro: Error | null = null, json = false; const abertos = new Set<number>();
  fs.mkdirSync(path.join(dir, 'midias'), { recursive: true }); fs.mkdirSync(path.join(dir, 'copias'), { recursive: true });
  try {
    const u = new Unzip((f) => {
      const nome = f.name.replaceAll('\\', '/'), ehProjeto = nome === 'projeto.json'; if (!ehProjeto && !ok(nome)) return;
      if (ehProjeto) json = true; const fd = ehProjeto ? -1 : fs.openSync(dentro(dir, nome), 'w'); if (fd >= 0) abertos.add(fd); let n = 0;
      f.ondata = (e, d, fim) => { if (e) { erro ??= e; return; } n += d.length; if (ehProjeto) { if (n > 80e6) { erro ??= new Error('Projeto grande demais.'); return; } partes.push(d); } else fs.writeSync(fd, d); if (fim && fd >= 0) { fs.closeSync(fd); abertos.delete(fd); } };
      f.start();
    });
    u.register(UnzipInflate); u.register(UnzipPassThrough);
    let inicio = true; for await (const b of fluxo) { const x = new Uint8Array(b as Buffer); if (inicio) { if (x[0] !== 0x50 || x[1] !== 0x4b) throw new Falha(415, 'Este arquivo não é uma cópia de projeto (.zip).'); inicio = false; } u.push(x); if (erro) throw erro; }
    u.push(new Uint8Array(0), true); if (erro) throw erro;
    if (!json || !partes.length) throw new Falha(415, 'Este ZIP não tem um projeto do editor.');
    let p: Projeto; try { p = JSON.parse(Buffer.concat(partes).toString('utf8')) as Projeto; } catch { throw new Falha(415, 'O projeto dentro do ZIP está danificado.'); }
    if (p?.esquema !== 1 || !Array.isArray(p.versoes) || !Array.isArray(p.produtos) || !Array.isArray(p.midias) || !p.preferencias) throw new Falha(415, 'O projeto dentro do ZIP é de outra versão ou está incompleto.');
    const midias = p.midias.filter((m) => m && typeof m.id === 'string' && ok(m.arquivo)).map((m): Midia => { const r = { ...m }; for (const c of CAMPOS) if (r[c] !== undefined && (!ok(r[c]) || !fs.existsSync(dentro(dir, r[c]!)))) { if (c === 'arquivo' || c === 'proxy' || c === 'audio') r.estado = 'erro', r.erro = 'O arquivo não veio na cópia.'; if (c !== 'arquivo') delete r[c]; } if (r.tira && !(ok(r.tira.arquivo) && fs.existsSync(dentro(dir, r.tira.arquivo)))) delete r.tira; return r; });
    const novo = { ...p, id, nome: String(p.nome ?? '').slice(0, 120), midias, atualizadoEm: new Date().toISOString(), revisao: 1 };
    gravarAtomico(path.join(dir, 'projeto.json'), JSON.stringify(novo)); return novo;
  } catch (e) { for (const fd of abertos) fs.closeSync(fd); fs.rmSync(dir, { recursive: true, force: true }); throw e instanceof Falha ? e : new Falha(415, 'Não consegui abrir este ZIP. O arquivo pode estar incompleto.', (e as Error).message); }
}
