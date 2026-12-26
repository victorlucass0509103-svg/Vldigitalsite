// Microfone e câmera do navegador. Nada é enviado para fora: o arquivo vai direto para o programa neste computador.
import { useCallback, useEffect, useRef, useState } from 'react';

export type Problema = { titulo: string; texto: string };
export function explicar(e: unknown, oque: 'microfone' | 'câmera'): Problema {
  const n = (e as Error)?.name ?? '';
  if (n === 'NotAllowedError' || n === 'SecurityError') return { titulo: `O navegador não liberou ${oque === 'câmera' ? 'a câmera' : 'o microfone'}`, texto: 'Toque no ícone ao lado do endereço, permita o acesso e tente de novo.' };
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return { titulo: `Não encontrei ${oque === 'câmera' ? 'uma câmera' : 'um microfone'}`, texto: 'Conecte o aparelho e tente de novo, ou importe um arquivo já gravado.' };
  if (n === 'NotReadableError' || n === 'AbortError') return { titulo: `${oque === 'câmera' ? 'A câmera está' : 'O microfone está'} em uso`, texto: 'Feche o outro programa que está usando o aparelho e tente de novo.' };
  return { titulo: `Não consegui usar ${oque === 'câmera' ? 'a câmera' : 'o microfone'}`, texto: 'Você ainda pode importar um arquivo gravado em outro programa.' };
}
/** No celular pela rede, o endereço não é seguro e o navegador bloqueia a captura direta. */
export const podeCapturar = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
const tipo = (l: string[]) => l.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
export const TIPO_AUDIO = () => tipo(['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg']);
export const TIPO_VIDEO = () => tipo(['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']);
export const extensaoDe = (t: string) => (t.includes('mp4') ? 'mp4' : t.includes('ogg') ? 'ogg' : 'webm');

export type Fase = 'abrindo' | 'pronto' | 'contando' | 'gravando' | 'revisao' | 'problema';
export interface Gravacao { fase: Fase; problema: Problema | null; fluxo: MediaStream | null; conta: number; tempo: number; arquivo: Blob | null; url: string | null; comecar: () => void; parar: () => void; refazer: () => void; reabrir: () => void; nivel: React.RefObject<number> }
/** Abre o aparelho, conta, grava e mostra o resultado. `limite` encerra sozinho. */
export function useGravador(op: { restricoes: MediaStreamConstraints; oque: 'microfone' | 'câmera'; tipo: () => string; contagem: number; limite: number; bits?: number }): Gravacao {
  const [fase, setFase] = useState<Fase>('abrindo'), [problema, setProblema] = useState<Problema | null>(null), [fluxo, setFluxo] = useState<MediaStream | null>(null), [conta, setConta] = useState(0), [tempo, setTempo] = useState(0), [arquivo, setArquivo] = useState<Blob | null>(null), [url, setUrl] = useState<string | null>(null), [vez, setVez] = useState(0);
  const rec = useRef<MediaRecorder | null>(null), nivel = useRef(0), relogio = useRef<ReturnType<typeof setInterval> | undefined>(undefined), chave = JSON.stringify(op.restricoes);
  useEffect(() => {
    if (!podeCapturar()) { setFase('problema'); setProblema({ titulo: `${op.oque === 'câmera' ? 'A câmera' : 'O microfone'} não está disponível neste endereço`, texto: 'Pelo celular na rede, o navegador só libera a captura direta em endereços seguros. Grave com o aplicativo do aparelho e use Importar.' }); return; }
    let vivo = true, f: MediaStream | null = null, ctx: AudioContext | null = null, q = 0; setFase('abrindo'); setProblema(null);
    navigator.mediaDevices.getUserMedia(op.restricoes).then((s) => { if (!vivo) { s.getTracks().forEach((t) => t.stop()); return; } f = s; setFluxo(s); setFase('pronto'); if (s.getAudioTracks().length) { ctx = new AudioContext(); const a = ctx.createAnalyser(), d = new Float32Array(1024); a.fftSize = 1024; ctx.createMediaStreamSource(s).connect(a); const ver = () => { a.getFloatTimeDomainData(d); let m = 0; for (const v of d) m += v * v; nivel.current = Math.max(Math.min(1, Math.sqrt(m / d.length) * 5), nivel.current * 0.88); q = requestAnimationFrame(ver); }; ver(); } }).catch((e) => { if (!vivo) return; setFase('problema'); setProblema(explicar(e, op.oque)); });
    return () => { vivo = false; cancelAnimationFrame(q); void ctx?.close(); clearInterval(relogio.current); if (rec.current?.state === 'recording') { rec.current.onstop = null; rec.current.stop(); } f?.getTracks().forEach((t) => t.stop()); setFluxo(null); };
  }, [chave, vez]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const parar = useCallback(() => { clearInterval(relogio.current); if (rec.current?.state === 'recording') rec.current.stop(); }, []);
  const gravar = useCallback(() => {
    if (!fluxo) return; const t = op.tipo(), r = new MediaRecorder(fluxo, { ...(t ? { mimeType: t } : {}), ...(op.bits ? { videoBitsPerSecond: op.bits } : {}), audioBitsPerSecond: 160000 }), ps: Blob[] = []; r.ondataavailable = (e) => { if (e.data.size) ps.push(e.data); }; let ini = 0;
    r.onstop = () => { clearInterval(relogio.current); const b = new Blob(ps, { type: r.mimeType || t }); setArquivo(b); setUrl(URL.createObjectURL(b)); setFase('revisao'); }; r.onstart = () => { ini = performance.now(); clearInterval(relogio.current); relogio.current = setInterval(() => { const s = (performance.now() - ini) / 1000; setTempo(s); if (s >= op.limite) parar(); }, 40); }; rec.current = r; setTempo(0); setFase('gravando'); r.start(500);
  }, [fluxo, op.limite, op.bits, parar]);
  const comecar = useCallback(() => { let n = op.contagem; if (!n) { gravar(); return; } setConta(n); setFase('contando'); clearInterval(relogio.current); relogio.current = setInterval(() => { n--; if (n <= 0) { clearInterval(relogio.current); gravar(); } else setConta(n); }, 800); }, [gravar, op.contagem]);
  const refazer = useCallback(() => { setArquivo(null); setUrl(null); setTempo(0); setFase('pronto'); }, []);
  return { fase, problema, fluxo, conta, tempo, arquivo, url, comecar, parar, refazer, reabrir: () => setVez((v) => v + 1), nivel };
}
