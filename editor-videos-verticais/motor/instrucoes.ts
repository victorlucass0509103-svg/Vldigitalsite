// “Copiar instruções da cena”: um texto que funciona sozinho em outra ferramenta de vídeo ou na mão de quem vai gravar.
import type { Cena, Projeto, Versao } from './tipos.ts';
import { modelo } from './desenho/elenco.ts';
import { flexao, maiuscula, minuscula, normal } from './portugues.ts';
import { montagem, relogio } from './tempo.ts';

const s = (n: number) => `${(Math.round(n * 10) / 10).toString().replace('.', ',')} s`;
const ESTILO: Record<Versao['formato'], string> = {
  A: 'Animação 2D original, traço simples com contorno escuro grosso, cores chapadas, cabeças arredondadas, braços finos e sobrancelhas muito expressivas.',
  B: 'Ilustração 2D original e detalhada, contorno fino, sombras suaves, olhos expressivos, cenário em camadas de profundidade.',
  C: 'Gravação real com celular na vertical, câmera parada na altura dos olhos, aparência natural, sem filtro.',
};

export function pessoasDaCena(v: Versao, c: Cena): string[] {
  const ids = new Set(c.falas.map((f) => f.quem).filter((q) => q !== 'narrador')), sem = 'params' in c.visual && ['radial', 'claro'].includes(c.visual.acao);
  if ('params' in c.visual && !sem) { for (const k of ['esq', 'dir', 'quem']) { const x = c.visual.params[k]; if (typeof x === 'string') ids.add(x); } if (['sumiu', 'bilhete', 'barulho'].includes(c.visual.acao)) ids.delete(String(c.visual.params.esq)); if (c.visual.acao === 'flagra') { ids.delete(String(c.visual.params.dir)); if (c.visual.params.quem) ids.delete(String(c.visual.params.esq)); } if (c.visual.acao.startsWith('caneca')) { ids.add('p1'); ids.add('p2'); } }
  for (const f of c.falas) if (f.quem !== 'narrador') ids.add(f.quem);
  return [...ids].filter((id) => v.elenco.some((e) => e.id === id));
}

export function instrucoesDaCena(pr: Projeto, v: Versao, cenaId: string): string {
  const m = montagem(v), i = m.cenas.findIndex((x) => x.cena.id === cenaId), x = m.cenas[i]; if (!x) return '';
  const c = x.cena, d = c.direcao, p = pr.produtos.find((z) => z.id === v.produtoId), ant = m.cenas[i - 1]?.cena, prox = m.cenas[i + 1]?.cena, L: string[] = [], real = v.formato === 'C';
  const nome = (id: string) => (id === 'narrador' ? 'Narração (voz fora de cena)' : v.elenco.find((e) => e.id === id)?.nome ?? 'Pessoa');
  L.push(`VÍDEO VERTICAL 9:16 (1080 × 1920), 30 quadros por segundo. DURAÇÃO DESTA CENA: ${s(c.duracao)}.`, '', 'ESTILO', ESTILO[v.formato], '');
  L.push('ENQUADRAMENTO', d.plano || 'Plano médio, câmera na altura dos olhos.', '', 'CENÁRIO', d.cenario || 'Ambiente de casa.', '', 'ILUMINAÇÃO', d.luz || 'Luz natural suave.', '');
  const gente = pessoasDaCena(v, c);
  if (gente.length) { L.push('PESSOAS'); for (const id of gente) { const e = v.elenco.find((z) => z.id === id)!; L.push(real ? `- ${e.nome}: ${modelo(e.modelo).aparencia}. Mantenha roupa e cabelo iguais nas outras tomadas. Se você for gravar, apareça como você é, com roupa lisa e sem marca aparente.` : `- ${e.nome} (${e.papel}): ${modelo(e.modelo).aparencia}. Mantenha roupa, cabelo e proporções iguais nas outras cenas.`); } L.push(''); }
  if (p?.nome) {
    const f = flexao(p.genero, p.plural), np = normal(p.nome), fatos = p.fatos.map((z) => z.texto.replace(/[.]+$/, '')).filter((z) => !np.includes(normal(z).replace(/^(?:e|sao) /, '')));
    L.push('OBJETO', `${maiuscula(f.um)} ${p.nome}.${fatos.length ? ` ${fatos.join('. ')}.` : ''}`);
    if (p.funcoes.length) L.push(`O que ${f.ele} faz: ${p.funcoes.map((z) => z.texto).join('; ')}.`);
    if (p.midias.length) L.push('Use a foto ou o clipe original como referência. Preserve rótulo, cores e proporções.');
    L.push('Não acrescente funções, resultados, medidas, preços ou textos que não estejam aqui.'); L.push('');
  }
  L.push('MOVIMENTOS, EM ORDEM'); d.movimentos.filter((z) => z.trim()).forEach((z, k) => L.push(`${k + 1}. ${z}`)); L.push('');
  if (d.olhar) L.push('OLHAR', d.olhar, ''); if (d.maos) L.push('MÃOS', d.maos, '');
  if (d.objetoNoInicio || d.objetoNoFim) L.push('POSIÇÃO DO OBJETO', `Primeiro quadro: ${minuscula(d.objetoNoInicio || 'fora de quadro.')}`, `Último quadro: ${minuscula(d.objetoNoFim || 'fora de quadro.')}`, '');
  L.push('FALAS EXATAS');
  if (c.falas.some((f) => f.texto)) for (const f of c.falas) { if (!f.texto) continue; const e = v.elenco.find((z) => z.id === f.quem); L.push(`- De ${s(f.inicio)} a ${s(f.inicio + f.duracao)}, ${nome(f.quem)}: “${f.texto}”${e?.jeito && !real ? ` (${e.jeito.replace(/\.$/, '').toLowerCase()})` : ''}`); }
  else L.push('- Sem fala. A ação conta a história.');
  L.push('Português do Brasil, tom de conversa. Não mude as palavras.', '', 'ÁUDIO', d.audio ? `${maiuscula(d.audio)}.` : real ? 'Voz próxima do microfone, sem música.' : 'Voz em primeiro plano, som ambiente baixo e efeitos discretos nos contatos.', '');
  if (ant) L.push('COMO A CENA ANTERIOR TERMINA', ant.direcao.posicaoFinal || ant.titulo, '');
  L.push('POSIÇÃO FINAL', d.posicaoFinal || 'Todos parados por meio segundo.', '');
  if (prox) L.push('A CENA SEGUINTE COMEÇA COM', prox.direcao.movimentos[0] ?? prox.titulo, '');
  L.push('EVITE', 'Textos na tela, logotipos, marcas d’água, pessoas reconhecíveis e mudanças de cenário no meio da cena.');
  return L.join('\n');
}

/** Roteiro completo em texto simples. */
export function roteiroTxt(pr: Projeto, v: Versao): string {
  const m = montagem(v), p = pr.produtos.find((z) => z.id === v.produtoId), L: string[] = [pr.nome || 'Vídeo', v.nome, `Duração: ${relogio(m.duracao, 0)}`, ''];
  if (p?.nome) L.push(`Produto: ${p.nome}`); L.push(`Quem: ${v.resumo.quem}`, `Onde: ${v.resumo.contexto}`, `O que o objeto mostra: ${v.resumo.acao}`, `Como termina: ${v.resumo.desfecho}`, '');
  if (v.elenco.length) { L.push('ELENCO'); for (const e of v.elenco) L.push(`- ${e.nome} (${e.papel}). ${e.jeito}`); L.push(''); }
  for (const x of m.cenas) {
    const c = x.cena; L.push(`CENA ${x.indice + 1} — ${c.titulo}`, `${relogio(x.inicio)} a ${relogio(x.fim)}`, `Imagem: ${c.direcao.movimentos.join(' ') || c.direcao.plano}`);
    if (c.visual.tipo === 'aguardando') L.push(`Pendente: ${c.visual.motivo}`);
    for (const f of c.falas) if (f.texto) L.push(`${f.quem === 'narrador' ? 'NARRAÇÃO' : (v.elenco.find((e) => e.id === f.quem)?.nome ?? 'VOZ').toUpperCase()}: ${f.texto}`);
    if (!c.falas.length) L.push('(sem fala)'); if (c.direcao.posicaoFinal) L.push(`Último quadro: ${c.direcao.posicaoFinal}`); L.push('');
  }
  return `${L.join('\r\n').trimEnd()}\r\n`;
}
