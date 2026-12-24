/* Clipes da biblioteca: vídeos curtos, sem som, que tocam só enquanto aparecem na tela. A composição de verdade toca na janela de prévia e no editor. */
import { PREVIAS } from '../biblioteca/vitrine.js';
import { el, naClaude, calmo } from './dom.js';

const urls = new Map(), MAX = 12, tocando = new Set();
export const temClipe = id => !!PREVIAS[id]?.p;
/** Endereço de um clipe. No link do Claude o arquivo é lido inteiro antes: o iPhone só toca vídeo de servidor que entrega em partes. */
export function urlClipe(nome) {
  const arq = `previas/${nome}.mp4`; if (!naClaude) return Promise.resolve(arq);
  if (!urls.has(nome)) urls.set(nome, fetch(arq).then(r => { if (!r.ok) throw new Error(`${arq}: ${r.status}`); return r.blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(e => { urls.delete(nome); throw e; })); return urls.get(nome);
}
/** Cria um <video> mudo pronto para tocar em qualquer celular. `t` é o instante inicial. */
export function video(nome, { t = 0, loop = true, classe = 'clipe' } = {}) {
  const v = el('video', { class: classe, tabIndex: -1, 'aria-hidden': 'true', disablePictureInPicture: true, preload: 'auto' }); v.muted = v.defaultMuted = true; v.loop = loop; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.addEventListener('loadedmetadata', () => { if (t > 0 && t < v.duration) v.currentTime = t; }, { once: true }); v.pronto = urlClipe(nome).then(u => { v.src = u; }); return v;
}
/** Respeita quem pediu menos movimento e quem está economizando dados. */
export const automatico = app => app.prefs.movimento !== 'mouse' && !calmo() && !navigator.connection?.saveData;

export function tocarClipe(tela) {
  const id = tela.dataset.clipe; if (!id || !temClipe(id)) return; clearTimeout(tela.solta); tocando.delete(tela); tocando.add(tela);
  if (tocando.size > MAX) pararClipe(tocando.values().next().value);
  if (tela.video) { tela.video.play().catch(() => {}); return; }
  const v = tela.video = video(id, { t: PREVIAS[id].t }); v.addEventListener('playing', () => { if (tela.video === v) tela.classList.add('com-clipe'); }, { once: true }); v.addEventListener('error', () => pararClipe(tela, true), { once: true }); tela.querySelector('img, .sem-mini')?.after(v);
  v.pronto.then(() => (tela.video === v && tocando.has(tela) ? v.play() : null)).catch(() => pararClipe(tela, true)); // aparelho em economia de energia recusa: fica a capa
}
export function pararClipe(tela, ja = false) {
  tocando.delete(tela); const v = tela.video; if (!v) return; v.pause(); clearTimeout(tela.solta);
  const solta = () => { if (tocando.has(tela)) return; tela.classList.remove('com-clipe'); tela.video = null; setTimeout(() => { v.removeAttribute('src'); v.load(); v.remove(); }, 260); }; if (ja) solta(); else tela.solta = setTimeout(solta, 5000); // devolve o decodificador ao aparelho
}
let obs = null;
/** Passa a cuidar de um cartão: toca quando metade dele aparece e para quando sai. */
export function observar(app, tela) {
  obs ||= new IntersectionObserver(es => es.forEach(e => { const t = e.target; if (!t.isConnected) { obs.unobserve(t); pararClipe(t, true); return; } if (e.intersectionRatio >= 0.5) { if (automatico(t.app) && !t.app.naMarca) tocarClipe(t); } else if (tocando.has(t)) pararClipe(t); }), { threshold: [0, 0.5, 1] }); tela.app = app; obs.observe(tela);
}
export function pararTodos() { [...tocando].forEach(t => pararClipe(t, true)); }
