// Personagens originais. Silhuetas, roupas e proporções distintas para serem reconhecidos de longe.
import type { Genero } from '../tipos.ts';

export type Cabelo = 'cachos' | 'curto' | 'coque' | 'calvo-lados' | 'marias' | 'topete' | 'chanel' | 'careca';
export type Roupa = 'camiseta' | 'moletom' | 'avental' | 'cardiga' | 'polo' | 'jardineira' | 'xadrez' | 'blusa';

export interface Modelo {
  id: string;
  nome: string;
  papel: string;
  genero: Genero;
  escala: number;
  pele: string;
  rosto: {
    rx: number; ry: number; queixo: number; olho: number; iris: string;
    sobrancelha: string; espessura: number; nariz: number;
    barba?: 'cheia' | 'rala'; bigode?: boolean; oculos?: 'redondo' | 'reto'; rugas?: boolean; cilios?: boolean; sardas?: boolean;
  };
  cabelo: { tipo: Cabelo; cor: string; enfeite?: string };
  corpo: { tronco: number; ombro: number; quadril: number; barriga: number };
  roupa: { tipo: Roupa; cor: string; cor2: string; manga: 'curta' | 'longa'; calca: string; sapato: string };
  brinco?: string;
  /** Aparência em texto, usada nas instruções da cena. */
  aparencia: string;
}

export const ELENCO: Modelo[] = [
  {
    id: 'lia', nome: 'Lia', papel: 'mãe', genero: 'f', escala: 1, pele: '#b9744a',
    rosto: { rx: 112, ry: 124, queixo: 0.82, olho: 1.05, iris: '#5b3420', sobrancelha: '#2b1712', espessura: 13, nariz: 1, cilios: true },
    cabelo: { tipo: 'cachos', cor: '#3a1f1a', enfeite: '#ffc83d' },
    corpo: { tronco: 300, ombro: 84, quadril: 84, barriga: 0 },
    roupa: { tipo: 'avental', cor: '#d93f63', cor2: '#fff1d6', manga: 'curta', calca: '#36517a', sapato: '#f4efe6' },
    brinco: '#ffc83d',
    aparencia: 'mulher de cerca de 35 anos, pele morena, cabelo cacheado escuro e volumoso preso com faixa amarela, blusa framboesa de manga curta e avental creme',
  },
  {
    id: 'beto', nome: 'Beto', papel: 'pai', genero: 'm', escala: 1.03, pele: '#e3a877',
    rosto: { rx: 114, ry: 128, queixo: 0.98, olho: 1, iris: '#3f2a1c', sobrancelha: '#2e1d18', espessura: 17, nariz: 1.15, barba: 'rala' },
    cabelo: { tipo: 'curto', cor: '#33211d' },
    corpo: { tronco: 310, ombro: 98, quadril: 88, barriga: 6 },
    roupa: { tipo: 'moletom', cor: '#f2a92c', cor2: '#d98a12', manga: 'longa', calca: '#4a4560', sapato: '#efe9df' },
    aparencia: 'homem de cerca de 38 anos, pele clara bronzeada, cabelo curto escuro com topete, barba rala, sobrancelhas grossas e moletom amarelo-mostarda',
  },
  {
    id: 'cida', nome: 'Dona Cida', papel: 'avó', genero: 'f', escala: 0.9, pele: '#dca27c',
    rosto: { rx: 118, ry: 116, queixo: 0.9, olho: 0.94, iris: '#4c5a4a', sobrancelha: '#9b95a3', espessura: 11, nariz: 1.05, oculos: 'redondo', rugas: true, cilios: true },
    cabelo: { tipo: 'coque', cor: '#d9d5de' },
    corpo: { tronco: 270, ombro: 90, quadril: 108, barriga: 16 },
    roupa: { tipo: 'cardiga', cor: '#8a64b8', cor2: '#fdf0e2', manga: 'longa', calca: '#5a4a72', sapato: '#7d4b57' },
    brinco: '#fff6e8',
    aparencia: 'senhora de cerca de 70 anos, baixa, cabelo grisalho preso em coque, óculos redondos, brincos de pérola e cardigã lilás sobre blusa creme',
  },
  {
    id: 'jorge', nome: 'Seu Jorge', papel: 'pai', genero: 'm', escala: 1.04, pele: '#a9673f',
    rosto: { rx: 120, ry: 124, queixo: 1.04, olho: 0.92, iris: '#33211a', sobrancelha: '#5d565f', espessura: 18, nariz: 1.35, bigode: true, rugas: true },
    cabelo: { tipo: 'calvo-lados', cor: '#77707b' },
    corpo: { tronco: 305, ombro: 104, quadril: 116, barriga: 40 },
    roupa: { tipo: 'polo', cor: '#2c8c82', cor2: '#f6e7c4', manga: 'curta', calca: '#54483f', sapato: '#3b2f33' },
    aparencia: 'homem de cerca de 60 anos, pele marrom, calvo com cabelo grisalho nas laterais, bigode farto, barriga saliente e camisa polo verde-petróleo listrada',
  },
  {
    id: 'nina', nome: 'Nina', papel: 'filha', genero: 'f', escala: 0.78, pele: '#c98a5c',
    rosto: { rx: 122, ry: 118, queixo: 0.8, olho: 1.2, iris: '#5a3622', sobrancelha: '#4a2719', espessura: 11, nariz: 0.8, cilios: true, sardas: true },
    cabelo: { tipo: 'marias', cor: '#5c2e1e', enfeite: '#36b5c9' },
    corpo: { tronco: 240, ombro: 70, quadril: 74, barriga: 4 },
    roupa: { tipo: 'jardineira', cor: '#ff7d4f', cor2: '#3c6fb4', manga: 'curta', calca: '#3c6fb4', sapato: '#ffd23f' },
    aparencia: 'menina de cerca de 9 anos, sardas, cabelo castanho em maria-chiquinha com elásticos turquesa, camiseta coral e jardineira azul',
  },
  {
    id: 'teo', nome: 'Téo', papel: 'filho', genero: 'm', escala: 1, pele: '#8f5636',
    rosto: { rx: 104, ry: 126, queixo: 0.86, olho: 1.06, iris: '#2b1a13', sobrancelha: '#21130f', espessura: 15, nariz: 1.05 },
    cabelo: { tipo: 'topete', cor: '#221512' },
    corpo: { tronco: 312, ombro: 86, quadril: 74, barriga: 0 },
    roupa: { tipo: 'moletom', cor: '#3f63d6', cor2: '#2947ab', manga: 'longa', calca: '#2f2d3b', sapato: '#f2f2f2' },
    aparencia: 'rapaz alto e magro de cerca de 18 anos, pele negra, cabelo crespo alto com laterais raspadas e moletom azul com cordão',
  },
  {
    id: 'rosa', nome: 'Tia Rosa', papel: 'tia', genero: 'f', escala: 0.98, pele: '#f0bd98',
    rosto: { rx: 110, ry: 122, queixo: 0.84, olho: 1.02, iris: '#3f6a52', sobrancelha: '#8c3323', espessura: 12, nariz: 0.95, cilios: true },
    cabelo: { tipo: 'chanel', cor: '#c1452b' },
    corpo: { tronco: 296, ombro: 86, quadril: 96, barriga: 10 },
    roupa: { tipo: 'blusa', cor: '#1f7f6b', cor2: '#ffd65c', manga: 'curta', calca: '#6b3b57', sapato: '#f0b429' },
    brinco: '#ff6f91',
    aparencia: 'mulher de cerca de 50 anos, cabelo ruivo na altura do queixo com franja, brincos grandes cor-de-rosa e blusa verde com flores amarelas',
  },
  {
    id: 'davi', nome: 'Davi', papel: 'vizinho', genero: 'm', escala: 1.06, pele: '#d79566',
    rosto: { rx: 110, ry: 128, queixo: 1, olho: 0.96, iris: '#3b4d63', sobrancelha: '#6b3a1e', espessura: 16, nariz: 1.1, barba: 'cheia', oculos: 'reto' },
    cabelo: { tipo: 'careca', cor: '#7a4322' },
    corpo: { tronco: 318, ombro: 104, quadril: 92, barriga: 8 },
    roupa: { tipo: 'xadrez', cor: '#c8463b', cor2: '#7c2430', manga: 'longa', calca: '#3b4a5e', sapato: '#6a4a35' },
    aparencia: 'homem de cerca de 40 anos, careca, barba cheia castanho-avermelhada, óculos de armação preta e camisa xadrez vermelha',
  },
];

export const modelo = (id: string): Modelo => ELENCO.find((m) => m.id === id) ?? ELENCO[0];
