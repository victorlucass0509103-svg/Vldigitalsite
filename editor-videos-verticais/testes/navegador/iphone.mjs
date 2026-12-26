import { abrir, certo, criarVersoes, ff, igual, noDisco } from './apoio.mjs';
export const nome = 'iPhone: campos sem zoom, som com a chave de silencioso, voz do sistema liberada no toque, foto HEIC';
/** As regras do Safari no iPhone que o Chromium não tem: fala só começa dentro do toque e a chave de silencioso cala o som “ambiente”. */
const regras = () => {
  Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } }); Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
  let toque = false, livre = false; addEventListener('click', () => { toque = true; setTimeout(() => { toque = false; }, 0); }, true); window.faladas = [];
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; speechSynthesis.getVoices = () => [{ lang: 'pt-BR', name: 'Luciana' }];
  speechSynthesis.speak = (u) => { if (toque) livre = true; else if (!livre) return; if (u.text) window.faladas.push(u.text); };
};
const miudos = () => [...document.querySelectorAll('textarea, select, input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=file])')].filter((e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => `${e.getAttribute('aria-label') ?? e.closest('label')?.innerText.slice(0, 20) ?? e.className} ${getComputedStyle(e).fontSize}`);
export default async function () {
  const e = await abrir(); try {
    const p = await e.pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await p.addInitScript(regras); await p.reload(); await p.waitForSelector('.pedido');
    const semZoom = async (onde) => igual(await p.evaluate(miudos), [], `${onde}: campo com letra menor que 16 px faz o iPhone dar zoom`);
    // foto guardada em HEIC: o aparelho sabe abrir, então ela segue em JPG
    ff('-f', 'lavfi', '-i', 'color=0x2a7f62:s=1600x1200', '-frames:v', '1', '-f', 'image2', '-c:v', 'mjpeg', e.novoArquivo('foto.jpg')); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.materiais-area').tap()]); await fc.setFiles({ name: 'IMG_0412.HEIC', mimeType: 'image/heic', buffer: (await import('node:fs')).readFileSync(e.novoArquivo('foto.jpg')) }); await p.waitForSelector('.mini-midia-img img');
    let d = await noDisco(e, p); igual(d.midias.map((m) => [m.nome, m.arquivo.split('.').pop(), m.estado]), [['IMG_0412.jpg', 'jpg', 'pronta']], 'a foto chegou em JPG');
    await semZoom('pedido'); await criarVersoes(p); await semZoom('versões'); await p.locator('.etapas button', { hasText: 'Ficha' }).tap(); await semZoom('ficha'); await p.locator('.etapas button', { hasText: 'Versões' }).tap(); await p.getByRole('button', { name: 'Editar' }).first().tap(); await p.waitForSelector('.editor');
    for (const a of ['Cena', 'Legendas', 'Som', 'Pedir', 'Falas']) { await p.locator('.abas button', { hasText: a }).tap(); await p.waitForTimeout(200); await semZoom(a); }
    // sem voz gravada, a prévia pode ler com a voz do aparelho; o toque em reproduzir precisa liberar a fala
    await p.getByText('Ler com a voz do sistema').tap(); await p.locator('.transporte .tocar, .tocar').first().tap(); await p.waitForFunction(() => window.faladas.length > 0, null, { timeout: 6000 }).catch(() => {}); certo(await p.evaluate(() => window.faladas.length) > 0, 'a voz do sistema falou'); igual(await p.evaluate(() => navigator.audioSession.type), 'playback', 'som mesmo com a chave de silencioso'); certo(await p.evaluate(() => window.tocadorDoEditor.tempo) > 0, 'a prévia andou');
    igual(e.erros, [], 'nenhum erro');
  } finally { await e.fechar(); }
}
