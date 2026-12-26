import { memo, useEffect, useRef } from 'react';
import type { Ctx } from '../../../motor/desenho/base.ts';
import { desenharCena } from '../../../motor/quadro.ts';
import { ALTURA, LARGURA, type Cena, type Midia, type Projeto, type Versao } from '../../../motor/tipos.ts';
import { aoChegar, fontesProntas, recursosParados } from '../nucleo/recursos.ts';

const espera: (() => void)[] = []; let rodando = false;
const agendar = (f: () => void) => { espera.push(f); if (rodando) return; rodando = true; const passo = () => { const i = performance.now(); while (espera.length && performance.now() - i < 9) espera.shift()!(); if (espera.length) requestAnimationFrame(passo); else rodando = false; }; requestAnimationFrame(passo); };
/** Miniaturas em sequência de uma cena, em um desenho só. */
export const Fita = memo(function Fita({ projeto, versao, cena, larg, alt }: { projeto: Projeto; versao: Versao; cena: Cena; larg: number; alt: number }) {
  const r = useRef<HTMLCanvasElement>(null), w = Math.min(2400, Math.max(20, Math.ceil(larg / 24) * 24));
  useEffect(() => {
    let vivo = true; const dp = Math.min(2, devicePixelRatio || 1), passo = (alt * LARGURA) / ALTURA, n = Math.ceil(w / passo), k = (alt * dp) / ALTURA;
    const desenhar = () => { const c = r.current; if (!c || !vivo) return; const W = Math.round(w * dp), H = Math.round(alt * dp); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d')!, no = { cena, indice: 0, inicio: 0, fim: cena.duracao };
      for (let i = 0; i < n; i++) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.beginPath(); x.rect(i * passo * dp, 0, passo * dp + 1, H); x.clip(); x.setTransform(k, 0, 0, k, i * passo * dp, 0); desenharCena(x as unknown as Ctx, projeto, versao, no, Math.min(cena.duracao - 0.03, ((i + 0.5) * passo * cena.duracao) / Math.max(w, 1)), recursosParados, { legendas: false, avisos: false }); x.restore(); } };
    void fontesProntas(); agendar(desenhar); const sair = aoChegar(() => agendar(desenhar)); return () => { vivo = false; sair(); };
  }, [cena, w, alt, versao.elenco, versao.formato, versao.produtoId, projeto.produtos, chave(projeto.midias)]);
  return <canvas ref={r} className="fita" style={{ width: w, height: alt }} aria-hidden="true" />;
}, (a, b) => a.cena === b.cena && a.larg === b.larg && a.alt === b.alt && a.versao.elenco === b.versao.elenco && a.versao.formato === b.versao.formato && a.projeto.produtos === b.projeto.produtos && chave(a.projeto.midias) === chave(b.projeto.midias));
const chaves = new WeakMap<Midia[], string>();
/** Muda só quando uma imagem ou um vídeo muda; vozes novas não redesenham a fita. */
function chave(ms: Midia[]): string { let c = chaves.get(ms); if (c === undefined) { c = ms.filter((m) => m.tipo !== 'audio').map((m) => `${m.id}${m.estado}`).join(); chaves.set(ms, c); } return c; }
