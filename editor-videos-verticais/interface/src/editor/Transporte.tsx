import { useEffect, useRef, useSyncExternalStore } from 'react';
import { relogio } from '../../../motor/tempo.ts';
import { Icone } from '../componentes/icones.tsx';
import { BotaoIcone } from '../componentes/ui.tsx';
import { loja, usar } from '../nucleo/estado.ts';
import { tocador } from '../nucleo/tocador.ts';

export const usarTocando = () => useSyncExternalStore(tocador.ouvirEstado, () => tocador.tocando);
export function Relogio({ total }: { total: number }) { const r = useRef<HTMLElement>(null); useEffect(() => { const por = (t: number) => { if (r.current) r.current.textContent = relogio(t); }; por(tocador.tempo); return tocador.ouvir(por); }, []); return <span className="relogio num"><b ref={r}>0:00,0</b> / {relogio(total)}</span>; }
/** Barra fina de progresso, para telas sem linha do tempo. */
export function Percurso({ total }: { total: number }) { const r = useRef<HTMLInputElement>(null); useEffect(() => { const por = (t: number) => { const e = r.current; if (e) { e.value = String(t); e.style.setProperty('--k', `${(t / Math.max(0.01, total)) * 100}%`); } }; por(tocador.tempo); return tocador.ouvir(por); }, [total]); return <div className="deslizante percurso"><input ref={r} type="range" min={0} max={total} step={1 / 30} defaultValue={0} aria-label="Posição do vídeo" onChange={(e) => tocador.irPara(+e.target.value)} /></div>; }
export function Transporte({ total, simples }: { total: number; simples?: boolean }) {
  const tocando = usarTocando(), guias = usar((e) => e.guias);
  return <div className="transporte">{!simples && <BotaoIcone icone="esquerda" rotulo="Voltar um quadro (←)" className="so-larga" onClick={() => tocador.quadroA(-1)} />}<button type="button" className="tocar" aria-label={tocando ? 'Pausar' : 'Reproduzir'} title={tocando ? 'Pausar (espaço)' : 'Reproduzir (espaço)'} onClick={() => tocador.alternar()}><Icone nome={tocando ? 'pausar' : 'tocar'} tam={24} /></button>{!simples && <BotaoIcone icone="direita" rotulo="Avançar um quadro (→)" className="so-larga" onClick={() => tocador.quadroA(1)} />}<Relogio total={total} />{!simples && <BotaoIcone icone="guias" rotulo={guias ? 'Esconder guias de área segura' : 'Mostrar guias de área segura'} ativo={guias} onClick={() => loja.mudar({ guias: !guias })} />}</div>;
}
