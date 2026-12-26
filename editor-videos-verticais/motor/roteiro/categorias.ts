// O que o editor sabe sobre tipos de objeto: tamanho, peça animada disponível e as gambiarras que ele substitui.
import type { Mecanismo, Porte } from '../tipos.ts';

export interface PecaInfo { id: string; nome: string; mecanismos: Mecanismo[]; porte: Porte }
/** Peças desenhadas no aplicativo. Sempre aparecem como simulação ilustrada. */
export const PECAS: PecaInfo[] = [
  { id: 'suporte-celular', nome: 'Suporte de celular', mecanismos: ['abrir', 'inclinar', 'encaixar'], porte: 'mesa' },
  { id: 'cadeira', nome: 'Cadeira com alavanca', mecanismos: ['subir', 'inclinar', 'girar'], porte: 'chao' },
  { id: 'luminaria', nome: 'Luminária articulada', mecanismos: ['ligar', 'inclinar', 'subir', 'abrir'], porte: 'mesa' },
  { id: 'garrafa', nome: 'Garrafa com tampa', mecanismos: ['abrir', 'encaixar'], porte: 'mesa' },
  { id: 'organizador', nome: 'Caixa organizadora', mecanismos: ['abrir', 'guardar'], porte: 'mesa' },
];
export const pecaInfo = (id?: string) => PECAS.find((p) => p.id === id);

export type Improviso = 'caneca' | 'livros' | 'pote' | 'vaso' | 'tenis' | 'almofadas' | 'lanterna' | 'copo' | 'sacola' | 'fita';
export interface Categoria {
  id: string; quando: RegExp; porte: Porte; peca?: string;
  /** Soluções improvisadas engraçadas que abrem as histórias. */
  improvisos: Improviso[];
  /** Verbo de uso em “deixa eu …”. */
  usar: string;
}
export const CATEGORIAS: Categoria[] = [
  { id: 'suporte-celular', quando: /\b(?:suporte|apoio|tripe|base|dock)\b.*\b(?:celular|telefone|smartphone|tablet)\b/, porte: 'mesa', peca: 'suporte-celular', improvisos: ['caneca', 'livros', 'pote', 'vaso', 'tenis'], usar: 'usar' },
  { id: 'cadeira', quando: /\b(?:cadeira|poltrona|banqueta|banco)\b/, porte: 'chao', peca: 'cadeira', improvisos: ['almofadas', 'livros', 'fita', 'sacola', 'pote'], usar: 'sentar' },
  { id: 'luminaria', quando: /\b(?:luminaria|abajur|lampada|lanterna)\b/, porte: 'mesa', peca: 'luminaria', improvisos: ['lanterna', 'livros', 'copo', 'vaso', 'fita'], usar: 'acender' },
  { id: 'garrafa', quando: /\b(?:garrafa|squeeze|copo termico|garrafinha|cantil)\b/, porte: 'mesa', peca: 'garrafa', improvisos: ['copo', 'caneca', 'sacola', 'pote', 'fita'], usar: 'beber' },
  { id: 'organizador', quando: /\b(?:organizador|porta-treco|cesto|nicho|caixa organizadora)\b/, porte: 'mesa', peca: 'organizador', improvisos: ['sacola', 'pote', 'copo', 'livros', 'fita'], usar: 'arrumar' },
  { id: 'movel', quando: /\b(?:mesa|estante|sofa|armario|escrivaninha|rack|colchao|cama|bicicleta|esteira)\b/, porte: 'chao', improvisos: ['livros', 'almofadas', 'fita', 'sacola', 'pote'], usar: 'usar' },
];
export const GERAL: Categoria = { id: 'geral', quando: /.^/, porte: 'mesa', improvisos: ['fita', 'pote', 'sacola', 'livros', 'caneca'], usar: 'usar' };
export const categoria = (id: string): Categoria => CATEGORIAS.find((c) => c.id === id) ?? GERAL;
