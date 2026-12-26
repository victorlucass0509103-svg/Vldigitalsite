// Leitura de vídeo no navegador: quadros em instantes exatos, sem servidor e sem recodificar o arquivo.

/** Abre um vídeo já guardado (endereço temporário) e espera o primeiro quadro. */
export function criarVideo(url: string): Promise<HTMLVideoElement> {
  return new Promise((ok, nao) => {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    // o desenho lê width/height (como uma imagem): num vídeo eles ficam em 0 e o quadro nunca aparece; a prévia faz o mesmo
    v.onloadeddata = () => { v.width = v.videoWidth; v.height = v.videoHeight; ok(v); };
    v.onerror = () => nao(new Error('Este vídeo não abre neste aparelho. Grave em MOV ou MP4 e tente de novo.'));
    v.src = url; v.load();
  });
}

/** Leva o vídeo ao instante pedido e espera o quadro certo estar pronto. */
export function irPara(v: HTMLVideoElement, t: number): Promise<void> {
  const alvo = Math.max(0, Math.min(t, Math.max(0, (v.duration || 0) - 0.02)));
  if (Math.abs(v.currentTime - alvo) < 0.004 && v.readyState >= 2) return Promise.resolve();
  return new Promise((ok) => {
    let feito = false, limite: ReturnType<typeof setTimeout> | undefined;
    const fim = () => { if (feito) return; feito = true; v.removeEventListener('seeked', fim); clearTimeout(limite); ok(); };
    v.addEventListener('seeked', fim); limite = setTimeout(fim, 2500);
    v.currentTime = alvo;
  });
}

/** Tela de desenho do tamanho pedido. */
export function tela(largura: number, altura: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(largura)); c.height = Math.max(1, Math.round(altura)); return c;
}

/** Desenha o quadro atual do vídeo cobrindo a tela (como a foto no quadro), sem distorcer. */
export function desenharQuadro(v: HTMLVideoElement, c: HTMLCanvasElement) {
  const x = c.getContext('2d')!, k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k;
  x.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
}

/** Imagem de um instante do vídeo, com o tamanho pedido. */
export async function quadroEm(v: HTMLVideoElement, t: number, largura: number, altura: number): Promise<HTMLCanvasElement> {
  await irPara(v, t); const c = tela(largura, altura); desenharQuadro(v, c); return c;
}

export const paraBlob = (c: HTMLCanvasElement, tipo: string, qualidade?: number): Promise<Blob> =>
  new Promise((ok, nao) => c.toBlob((b) => (b ? ok(b) : nao(new Error('Não consegui gerar a imagem deste arquivo.'))), tipo, qualidade));
