// Modelo de dados do projeto. Os mesmos objetos alimentam a prévia e o vídeo final.

export const LARGURA = 1080;
export const ALTURA = 1920;
/** Quadros por segundo da prévia e da exportação. */
export const QPS = 30;
/** Amostras por segundo do envelope de volume usado na boca dos personagens. */
export const ENVELOPE_HZ = 30;

export type FormatoId = 'A' | 'B' | 'C';
export type ModoVoz = 'dialogo' | 'narrador' | 'direta';
export type Genero = 'm' | 'f';
export type Porte = 'mao' | 'mesa' | 'chao';

export type OrigemMidia = 'enviada' | 'gravada' | 'sintese' | 'recorte' | 'exemplo';

export interface Midia {
  id: string;
  tipo: 'imagem' | 'video' | 'audio';
  /** Nome mostrado na interface (o nome do arquivo que a pessoa enviou). */
  nome: string;
  /** Caminhos relativos à pasta do projeto. */
  arquivo: string;
  /** Versão normalizada (30 qps, H.264) usada na prévia e na exportação. */
  proxy?: string;
  /** Áudio extraído em WAV 48 kHz. */
  audio?: string;
  miniatura?: string;
  largura?: number;
  altura?: number;
  duracao?: number;
  temAudio?: boolean;
  /** Volume 0–1 em ENVELOPE_HZ amostras por segundo. */
  envelope?: number[];
  /** Trecho com fala, sem o silêncio das pontas. */
  falaDe?: number;
  falaAte?: number;
  temTransparencia?: boolean;
  /** Trechos com voz, separados por pausas. */
  trechosFala?: [number, number][];
  /** Imagem do último quadro: guia para a próxima tomada. */
  ultimoQuadro?: string;
  /** Fileira de miniaturas do clipe, uma a cada `passo` segundos. */
  tira?: { arquivo: string; quadros: number; passo: number };
  aviso?: string;
  /** Texto e voz que geraram este áudio: evita gerar a mesma fala duas vezes. */
  fala?: { texto: string; voz: string; velocidade: number; tom: number };
  origem: OrigemMidia;
  produtoId?: string;
  estado: 'pronta' | 'processando' | 'erro';
  progresso?: number;
  erro?: string;
}

export type Mecanismo =
  | 'abrir' | 'inclinar' | 'subir' | 'girar' | 'ligar' | 'encaixar' | 'guardar' | 'apertar' | 'mostrar';

export interface Demonstracao {
  tipo: 'foto' | 'clipe' | 'peca' | 'pendente';
  midiaId?: string;
  /** Peça animada (simulação ilustrada) usada na demonstração. */
  peca?: string;
  /** Onde o detalhe fica na foto do produto (0 a 1, a partir do canto superior esquerdo). */
  ponto?: { x: number; y: number };
}

export interface Funcao {
  id: string;
  /** Frase com verbo na terceira pessoa: “abre pela dobradiça”. */
  texto: string;
  mecanismo: Mecanismo;
  demonstracao: Demonstracao;
}

export interface ItemTexto { id: string; texto: string }

export interface Produto {
  id: string;
  /** Nome completo: “suporte dobrável para celular”. */
  nome: string;
  /** Como as pessoas chamam o objeto na conversa: “suporte”. */
  curto: string;
  genero: Genero;
  plural: boolean;
  porte: Porte;
  categoria: string;
  /** Texto original do pedido. */
  pedido: string;
  /** O que a pessoa informou sobre o objeto. */
  fatos: ItemTexto[];
  funcoes: Funcao[];
  /** Ideias para a história, separadas dos fatos. */
  ideias: ItemTexto[];
  tom: string;
  midias: string[];
  recorteId?: string;
  peca?: string;
  /** Cor principal da peça desenhada, para lembrar o produto real. */
  cor?: string;
}

export interface VozEscolhida {
  /** Identificador do motor + voz: “kokoro:dora”. Vazio = gravar ou importar. */
  id: string;
  velocidade: number;
  /** 1 = original; acima de 1 mais aguda. */
  tom: number;
}

export interface Integrante {
  id: string;
  modelo: string;
  nome: string;
  papel: string;
  voz: VozEscolhida;
  /** Jeito de falar, usado nas instruções da cena. */
  jeito: string;
}

export interface BlocoLegenda { id: string; texto: string; de: number; ate: number }

export type OrigemVoz = 'sem-voz' | 'gravada' | 'importada' | 'sintese' | 'clipe';

export interface Fala {
  id: string;
  /** id do integrante ou “narrador”. */
  quem: string;
  texto: string;
  /** Segundos a partir do começo da cena. */
  inicio: number;
  duracao: number;
  origem: OrigemVoz;
  midiaId?: string;
  /** Ponto do áudio em que a fala começa. */
  corteDe?: number;
  volume: number;
  /** Blocos corrigidos à mão; ausentes = calculados. */
  blocos?: BlocoLegenda[];
  /** Marca a fala que fecha a piada. */
  piada?: boolean;
  /** A fala segue na cena seguinte sem emenda (cena dividida no meio da frase). */
  continua?: boolean;
  tom?: string;
}

export interface Efeito {
  id: string;
  som: string;
  /** Se houver marca, o som acompanha o movimento da cena. */
  marca?: string;
  /** Segundos: deslocamento da marca ou posição na cena. */
  em: number;
  volume: number;
}

export interface Enquadramento { x: number; y: number; zoom: number }

export type Visual =
  | { tipo: 'animacao'; acao: string; cenario: string; params: Record<string, unknown> }
  | { tipo: 'clipe'; midiaId: string; de: number; quadro: Enquadramento; volume: number }
  | { tipo: 'foto'; midiaId: string; de: Enquadramento; ate: Enquadramento }
  | { tipo: 'aguardando'; acao: string; cenario: string; params: Record<string, unknown>; motivo: string };

export interface Direcao {
  plano: string;
  luz: string;
  cenario: string;
  /** Movimentos em ordem. */
  movimentos: string[];
  olhar?: string;
  maos?: string;
  objetoNoInicio?: string;
  objetoNoFim?: string;
  audio?: string;
  posicaoFinal: string;
}

export interface Cena {
  id: string;
  titulo: string;
  /** Papel da cena na história (gancho, teste, detalhe, desfecho…). */
  papel: string;
  duracao: number;
  travada: boolean;
  visual: Visual;
  /** Parte de um movimento maior, quando a cena foi dividida ou aparada. */
  trecho?: { de: number; total: number };
  /** Pontos de sincronia: guiam o movimento e os sons ao mesmo tempo. */
  marcas: Record<string, number>;
  falas: Fala[];
  efeitos: Efeito[];
  ambiente?: string;
  camera?: { aproximar: number; x: number; y: number };
  direcao: Direcao;
  /** Segundos de respiro depois da última fala. */
  respiro: number;
  /** Mostra o aviso “Simulação ilustrada”. */
  simulacao?: boolean;
  semente: number;
}

export type PosicaoLegenda = 'topo' | 'centro' | 'base' | 'livre';

export interface EstiloLegenda {
  ativas: boolean;
  posicao: PosicaoLegenda;
  /** Altura do centro do texto em pixels do vídeo (0–1920). */
  y: number;
  tamanho: number;
  cor: string;
  destaque: string;
  contorno: string;
  /** Palavras por bloco. */
  maxPalavras: number;
  destacarPalavra: boolean;
  caixaAlta: boolean;
}

export type TrilhaId = 'voz' | 'ambiente' | 'efeitos' | 'musica';
export interface Trilha { volume: number; mudo: boolean }

export interface Versao {
  id: string;
  produtoId: string;
  nome: string;
  formato: FormatoId;
  modoVoz: ModoVoz;
  arco: string;
  /** Qual dos começos e finais alternativos do arco está em uso. */
  variacao?: number;
  semente: number;
  elenco: Integrante[];
  narrador: VozEscolhida;
  cenas: Cena[];
  legendas: EstiloLegenda;
  trilhas: Record<TrilhaId, Trilha>;
  musica: string;
  resumo: { quem: string; contexto: string; acao: string; desfecho: string };
  copiaDe?: string;
  mostrarAvisoSimulacao: boolean;
  duracaoAlvo: number;
}

export interface Preferencias {
  formato: FormatoId;
  duracao: number;
  quantidade: number;
  modoVoz: ModoVoz;
  legendas: boolean;
  vozes: string;
}

export interface Projeto {
  esquema: 1;
  id: string;
  nome: string;
  criadoEm: string;
  atualizadoEm: string;
  produtos: Produto[];
  midias: Midia[];
  versoes: Versao[];
  versaoAberta: string | null;
  preferencias: Preferencias;
  /** Texto do campo “O que deve acontecer no vídeo?”. */
  pedido?: string;
}
