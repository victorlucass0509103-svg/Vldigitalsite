// Desenhos feitos com o mesmo motor do vídeo: quadros parados, prévia ao vivo e pequenas animações.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Ctx } from '../../../motor/desenho/base.ts';
import { desenharQuadro } from '../../../motor/quadro.ts';
import { cenaEm, montagem } from '../../../motor/tempo.ts';
import { ALTURA, LARGURA, type Projeto, type Versao } from '../../../motor/tipos.ts';
import { usar } from '../nucleo/estado.ts';
import { RecursosAoVivo, aoChegar, fontesProntas, recursosParados } from '../nucleo/recursos.ts';
import { tocador } from '../nucleo/tocador.ts';

const ponto = () => Math.min(2, window.devicePixelRatio || 1);
// quadros parados são desenhados aos poucos para não travar a rolagem
const espera: (() => void)[] = []; let rodando = false;
function agendar(f: () => void) { espera.push(f); if (rodando) return; rodando = true; const passo = () => { const ini = performance.now(); while (espera.length && performance.now() - ini < 10) espera.shift()!(); if (espera.length) requestAnimationFrame(passo); else rodando = false; }; requestAnimationFrame(passo); }

/** Um instante do vídeo, sem animação. */
export function Quadro({ projeto, versao, t, larg, legendas = true, avisos = true, rotulo, className }: { projeto: Projeto; versao: Versao; t: number; larg: number; legendas?: boolean; avisos?: boolean; rotulo?: string; className?: string }) {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let vivo = true; const desenhar = () => { const c = r.current; if (!c || !vivo) return; const w = Math.round(larg * ponto()), h = Math.round((w * ALTURA) / LARGURA); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const x = c.getContext('2d')!; x.setTransform(w / LARGURA, 0, 0, w / LARGURA, 0, 0); desenharQuadro(x as unknown as Ctx, projeto, versao, t, recursosParados, { legendas, avisos }); };
    void fontesProntas(); agendar(desenhar); const sair = aoChegar(() => agendar(desenhar)); return () => { vivo = false; sair(); };
  }, [projeto.midias, projeto.produtos, versao, t, larg, legendas, avisos]);
  return <canvas ref={r} className={className} style={{ width: larg, height: (larg * ALTURA) / LARGURA }} role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true} />;
}

/** Trecho curto em repetição. Para quando sai da tela ou quando a pessoa prefere menos movimento. */
export function MiniAnimacao({ projeto, versao, de, ate, rotulo }: { projeto: Projeto; versao: Versao; de: number; ate: number; rotulo: string }) {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = r.current!; let q = 0, visivel = true, ultimo = 0; const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, x = c.getContext('2d')!, t0 = performance.now(); void fontesProntas();
    const desenhar = (t: number) => { const w = Math.round(Math.max(60, c.clientWidth) * ponto()), h = Math.round((w * ALTURA) / LARGURA); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } x.setTransform(w / LARGURA, 0, 0, w / LARGURA, 0, 0); desenharQuadro(x as unknown as Ctx, projeto, versao, t, recursosParados, { avisos: false }); };
    const andar = (agora: number) => { q = requestAnimationFrame(andar); if (!visivel || agora - ultimo < 55) return; ultimo = agora; desenhar(de + (((agora - t0) / 1000) % (ate - de))); };
    desenhar(de + (ate - de) * 0.6); const o = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }); o.observe(c); const sair = aoChegar(() => { if (calma) desenhar(de + (ate - de) * 0.6); }); if (!calma) q = requestAnimationFrame(andar);
    return () => { cancelAnimationFrame(q); o.disconnect(); sair(); };
  }, [projeto, versao, de, ate]);
  return <canvas ref={r} className="mini" role="img" aria-label={rotulo} />;
}

/** A prévia: mesmo desenho e mesmos tempos do arquivo final. */
export function Previa({ projeto, versao, guias = false, legendas = true }: { projeto: Projeto; versao: Versao; guias?: boolean; legendas?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null), rec = useRef<RecursosAoVivo>(null), [larg, setLarg] = useState(0), vozDoSistema = usar((e) => e.vozDoSistema);
  tocador.vozDoSistema = vozDoSistema; if (!rec.current) rec.current = new RecursosAoVivo();
  useLayoutEffect(() => { const c = r.current!, o = new ResizeObserver(() => setLarg(c.clientWidth)); o.observe(c); setLarg(c.clientWidth); return () => o.disconnect(); }, []);
  useEffect(() => { tocador.definir(projeto, versao); }, [projeto, versao]);
  useEffect(() => () => { tocador.pausar(); rec.current?.fechar(); }, []);
  useEffect(() => {
    if (!larg) return; const c = r.current!, x = c.getContext('2d', { alpha: false })!, R = rec.current!, m = montagem(versao); let qual = 1, media = 0, sujo = 0; void fontesProntas();
    const desenhar = (t: number) => {
      const alvo = Math.min(LARGURA, Math.round(larg * ponto() * (tocador.tocando ? qual : 1))), h = Math.round((alvo * ALTURA) / LARGURA); if (c.width !== alvo || c.height !== h) { c.width = alvo; c.height = h; }
      const ini = performance.now(), a = cenaEm(m, t); R.tocando = tocador.tocando; R.cena = a?.cena.id ?? ''; x.setTransform(alvo / LARGURA, 0, 0, alvo / LARGURA, 0, 0);
      desenharQuadro(x as unknown as Ctx, projeto, versao, t, R, { guias, legendas }); R.arrumar();
      if (tocador.tocando && a) { const p = m.cenas[a.indice + 1]; if (p && p.cena.visual.tipo === 'clipe' && p.inicio - t < 0.9) R.adiantar(p.cena.visual.midiaId, p.cena.id, p.cena.visual.de); media = media * 0.9 + (performance.now() - ini) * 0.1; if (media > 21 && qual > 0.42) { qual *= 0.85; media = 12; } }
    };
    const marcar = (t: number) => { if (tocador.tocando) desenhar(t); else { cancelAnimationFrame(sujo); sujo = requestAnimationFrame(() => desenhar(tocador.tempo)); } };
    desenhar(Math.min(tocador.tempo, m.duracao)); const a = tocador.ouvir(marcar), b = aoChegar(() => marcar(tocador.tempo)); return () => { a(); b(); cancelAnimationFrame(sujo); };
  }, [projeto, versao, larg, guias, legendas]);
  return <canvas ref={r} className="previa-tela" role="img" aria-label={`Prévia de ${versao.nome}`} />;
}
