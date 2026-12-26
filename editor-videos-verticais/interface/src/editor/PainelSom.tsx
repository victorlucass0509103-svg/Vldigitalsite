import { useState } from 'react';
import * as Ed from '../../../motor/edicao.ts';
import { novoId } from '../../../motor/padroes.ts';
import SONS from '../../../motor/sons.json' with { type: 'json' };
import { tempoDoEfeito } from '../../../motor/tempo.ts';
import type { Projeto, TrilhaId, Versao } from '../../../motor/tipos.ts';
import { Icone } from '../componentes/icones.tsx';
import { Botao, BotaoIcone, Campo, Deslizante, Selecao, cx, seg } from '../componentes/ui.tsx';
import { cenaAtual } from '../nucleo/acoes.ts';
import { avisar, naVersao, usar } from '../nucleo/estado.ts';
import { enviarArquivo, escolherArquivos } from '../nucleo/envios.ts';
import { enderecoDaMidia, ouvirSom } from '../nucleo/som.ts';
import { tocador } from '../nucleo/tocador.ts';

const TRILHAS: [TrilhaId, string, 'fala' | 'cena' | 'som' | 'musica'][] = [['voz', 'Voz', 'fala'], ['ambiente', 'Som ambiente', 'cena'], ['efeitos', 'Efeitos', 'som'], ['musica', 'Música', 'musica']];
const url = (id: string) => `/recursos/sons/${SONS.find((s) => s.id === id)?.arquivo}`;
export function PainelSom({ pr, v }: { pr: Projeto; v: Versao }) {
  const id = usar((e) => e.cenaId), i = Math.max(0, v.cenas.findIndex((c) => c.id === id)), c = v.cenas[i], musicas = SONS.filter((s) => s.tipo === 'musica'), minhas = pr.midias.filter((m) => (m.tipo === 'audio' && m.origem === 'enviada' && m.estado === 'pronta') || v.musica === `midia:${m.id}`), [oc, setOc] = useState(false), [novo, setNovo] = useState('clique'), ambientes = SONS.filter((s) => s.tipo === 'ambiente');
  const musica = (m: string) => naVersao('música', (x) => ({ versao: { ...x, musica: m, trilhas: m ? { ...x.trilhas, musica: { ...x.trilhas.musica, mudo: false } } : x.trilhas } }));
  const importar = async () => { const [a] = await escolherArquivos({ aceita: 'audio/*,.m4a' }); if (!a) return; setOc(true); try { const m = await enviarArquivo(a, { papel: 'musica' }); if (m) { musica(`midia:${m.id}`); avisar('Música trocada. Use só músicas que você tem autorização para usar em anúncio.'); } } finally { setOc(false); } };
  const ouvirMusica = () => { if (!v.musica) return; const m = v.musica.startsWith('midia:') ? pr.midias.find((x) => x.id === v.musica.slice(6)) : undefined; void ouvirSom(m ? enderecoDaMidia(pr.id, m.audio ?? m.arquivo) : url(v.musica), 0.6, 8); };
  return <div className="painel-colunas">
    <section className="grade-campos" aria-label="Volumes">{TRILHAS.map(([t, nome, ic]) => <div key={t} className="canal"><BotaoIcone icone={v.trilhas[t].mudo ? 'mudo' : ic} rotulo={v.trilhas[t].mudo ? `Ligar: ${nome}` : `Silenciar: ${nome}`} ativo={v.trilhas[t].mudo} onClick={() => naVersao('volume', (x) => Ed.mudarTrilha(x, t, { mudo: !v.trilhas[t].mudo }))} /><Deslizante rotulo={nome} valor={v.trilhas[t].volume} de={0} ate={1.5} mostrar={(x) => (v.trilhas[t].mudo ? 'desligado' : `${Math.round(x * 100)}%`)} mudar={(volume) => naVersao('volume', (x) => Ed.mudarTrilha(x, t, { volume, mudo: false }), { junta: `vol-${t}` })} /></div>)}</section>
    <section className="grade-campos"><Campo rotulo="Música" dica="Músicas e sons originais, feitos para este editor. A música abaixa sozinha durante as falas.">{(k, d) => <span className="junto"><Selecao id={k} aria-describedby={d} value={v.musica} onChange={(e) => musica(e.target.value)}><option value="">Sem música</option>{musicas.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}{minhas.map((m) => <option key={m.id} value={`midia:${m.id}`}>{m.nome}</option>)}</Selecao><BotaoIcone icone="tocar" rotulo="Ouvir a música" tam={17} disabled={!v.musica} onClick={ouvirMusica} /></span>}</Campo><div><Botao tam="p" icone="importar" ocupado={oc} onClick={() => void importar()}>Importar música</Botao></div>
      {c && c.visual.tipo !== 'clipe' && <Campo rotulo={`Som ambiente da cena ${i + 1}`}>{(k) => <Selecao id={k} value={c.ambiente ?? ''} disabled={c.travada} onChange={(e) => naVersao('som ambiente', (x) => Ed.mudarCena(x, c.id, { ambiente: e.target.value || undefined }))}><option value="">Nenhum</option>{ambientes.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</Selecao>}</Campo>}</section>
    {c && <section className="grade-campos" aria-label={`Efeitos da cena ${i + 1}`}><h3>Efeitos da cena {i + 1}</h3><ul className="efeitos">{[...c.efeitos].sort((a, b) => tempoDoEfeito(c, a) - tempoDoEfeito(c, b)).map((x) => <li key={x.id} className={cx('efeito')}><BotaoIcone icone="tocar" rotulo={`Ouvir ${SONS.find((s) => s.id === x.som)?.nome}`} tam={16} onClick={() => void ouvirSom(url(x.som), x.volume)} /><Deslizante rotulo={SONS.find((s) => s.id === x.som)?.nome ?? x.som} valor={x.volume} de={0} ate={1.5} mostrar={(y) => `${seg(Math.max(0, tempoDoEfeito(c, x)))} · ${Math.round(y * 100)}%`} desligado={c.travada} mudar={(volume) => naVersao('volume do efeito', (y) => Ed.mudarCena(y, c.id, (z) => ({ ...z, efeitos: z.efeitos.map((w) => (w.id === x.id ? { ...w, volume } : w)) })), { junta: `ef-${x.id}` })} /><BotaoIcone icone="fechar" rotulo="Remover efeito" tam={16} disabled={c.travada} onClick={() => naVersao('efeito removido', (y) => Ed.mudarCena(y, c.id, (z) => ({ ...z, efeitos: z.efeitos.filter((w) => w.id !== x.id) })))} /></li>)}{!c.efeitos.length && <li className="dica">Nenhum efeito nesta cena.</li>}</ul>
      <div className="junto"><Selecao aria-label="Efeito para acrescentar" value={novo} onChange={(e) => { setNovo(e.target.value); void ouvirSom(url(e.target.value), 0.8); }}>{SONS.filter((s) => s.tipo === 'efeito').map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</Selecao><Botao tam="p" icone="mais" disabled={c.travada} onClick={() => { const a = cenaAtual(), em = a?.cena.id === c.id ? tocador.tempo - a.inicio : 0; naVersao('efeito acrescentado', (y) => Ed.mudarCena(y, c.id, (z) => ({ ...z, efeitos: [...z.efeitos, { id: novoId('e'), som: novo, em: Math.max(0, em), volume: 0.8 }] }))); }}>Pôr aqui</Botao></div></section>}
  </div>;
}
void Icone;
