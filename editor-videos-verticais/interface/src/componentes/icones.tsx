// Ícones desenhados para o editor: traço único, grade de 20.
const D = {
  desfazer: 'M7.5 4 3.5 8l4 4M3.8 8H11a5 5 0 0 1 0 10H8', refazer: 'M12.5 4l4 4-4 4M16.2 8H9a5 5 0 0 0 0 10h3',
  tocar: 'M6 3.8v12.4a.6.6 0 0 0 .9.5l10-6.2a.6.6 0 0 0 0-1l-10-6.2a.6.6 0 0 0-.9.5z', pausar: 'M7 4v12M13 4v12',
  dividir: 'M10 2.5v15M7 6H3.5v8H7M13 6h3.5v8H13', apagar: 'M3.5 5.5h13M8 5.5V3.5h4v2M5 5.5l.8 11h8.4l.8-11M8.4 8.6v5M11.6 8.6v5',
  duplicar: 'M7 7h9.5v9.5H7zM4 13H3.5V3.5H13V4', travado: 'M5 9h10v7.5H5zM7 9V6.5a3 3 0 0 1 6 0V9', solto: 'M5 9h10v7.5H5zM7 9V6.5a3 3 0 0 1 5.8-1',
  mais: 'M10 4v12M4 10h12', menos: 'M4 10h12', fechar: 'M5 5l10 10M15 5 5 15', certo: 'M4 10.5l4 4 8-9', alerta: 'M10 3 2.5 16.5h15zM10 8v4M10 14.3v.2',
  microfone: 'M10 3a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0v-4A2.5 2.5 0 0 0 10 3zM4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5', camera: 'M3 6h9.5v8H3zM12.5 9l4.5-2.5v7L12.5 11',
  importar: 'M10 13V3.5M6 7.2l4-3.7 4 3.7M3.5 13v3.5h13V13', baixar: 'M10 3.5V13M6 9.3l4 3.7 4-3.7M3.5 13v3.5h13V13', copiar: 'M7 3.5h6V6H7zM7 4.7H4.5v12h11v-12H13M7.5 10h5M7.5 13h5',
  pasta: 'M3 5h5l1.5 2H17v9H3z', direita: 'M7.5 4.5 13 10l-5.5 5.5', esquerda: 'M12.5 4.5 7 10l5.5 5.5', cima: 'M4.5 12.5 10 7l5.5 5.5', baixo: 'M4.5 7.5 10 13l5.5-5.5', seta: 'M3.5 10h13M11.5 5l5 5-5 5',
  guias: 'M6 2.5h8v15H6zM3 6.5h1M3 13.5h1M16 6.5h1M16 13.5h1M8 5.5h4M8 13.5h4', legenda: 'M3 5h14v10H3zM5.5 11.8h4M11.5 11.8h3M5.5 9h2.5M10 9h4.5', som: 'M3.5 8v4h2.7L10 15V5L6.2 8zM12.8 7.5a3.5 3.5 0 0 1 0 5M15 5.3a6.7 6.7 0 0 1 0 9.400', mudo: 'M3.5 8v4h2.7L10 15V5L6.2 8zM13 8l4 4M17 8l-4 4',
  musica: 'M8 15.5V5l8-1.5V14M8 15.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM16 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0z', fala: 'M3 4.5h14v9H9.5L6 16.8V13.5H3z', cena: 'M3 4h14v12H3zM6.5 4v12M13.5 4v12M3 8h3.5M3 12h3.5M13.5 8H17M13.5 12H17', pedir: 'M3 5h14v8.5H3zM6 8.2l2 1.3-2 1.3M10.5 11h3.5M7 16.5h6',
  lista: 'M4 5.5h12M4 10h12M4 14.5h7', relogio: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM10 6v4.3l2.8 1.7', ajuste: 'M3 6h7M14 6h3M12 4v4M3 14h3M10 14h7M8 12v4', foto: 'M3 4h14v12H3zM3 13l4-4 4 4 2.5-2.5L17 14M13 7.3v.2', recorte: 'M5.5 5.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5.5 14.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5.2 6.8 17 15M5.2 13.2 17 5', trocar: 'M4 7h11.5M12.5 4l3 3-3 3M16 13H4.5M7.5 10l-3 3 3 3', girar: 'M16.5 10a6.5 6.5 0 1 1-2-4.7M16.5 3v3.5H13', olho: 'M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM10 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
  mover: 'M7 5h.01M7 10h.01M7 15h.01M13 5h.01M13 10h.01M13 15h.01', parar: 'M5.5 5.5h9v9h-9z', computador: 'M3 4h14v9H3zM7.5 16.5h5M10 13v3.5', alvo: 'M10 4.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM10 2v4M10 14v4M2 10h4M14 10h4',
} as const;
export type IconeId = keyof typeof D;
const CHEIOS = new Set<IconeId>(['tocar', 'parar']);
export function Icone({ nome, tam = 20 }: { nome: IconeId; tam?: number }) { const cheio = CHEIOS.has(nome); return <svg width={tam} height={tam} viewBox="0 0 20 20" aria-hidden="true" focusable="false" fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={nome === 'mover' ? 2.6 : nome === 'pausar' ? 2.8 : cheio ? 0 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={D[nome]} /></svg>; }
