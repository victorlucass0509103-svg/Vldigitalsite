import type { Quadro } from '../desenho/palco.ts';
import * as caneca from './caneca.ts';

export type Acao = (q: Quadro) => void;

export const ACOES: Record<string, Acao> = {
  'caneca-pegar': caneca.canecaPegar,
  'caneca-receita': caneca.canecaReceita,
  'caneca-suporte': caneca.canecaSuporte,
  'caneca-reflexo': caneca.canecaReflexo,
  'caneca-gole': caneca.canecaGole,
};
