import type { Quadro } from '../desenho/palco.ts';
import * as caneca from './caneca.ts';
import type { AcaoDef } from './comum.ts';
import { ACOES_B } from './aulas.ts';
import { ACOES_C } from './camera.ts';
import { ACOES_A } from './duplas.ts';

export type Acao = (q: Quadro) => void;

export const DEFINICOES: Record<string, AcaoDef> = Object.fromEntries([...ACOES_A, ...ACOES_B, ...ACOES_C].map((a) => [a.id, a]));
export const ACOES: Record<string, Acao> = {
  ...Object.fromEntries(Object.values(DEFINICOES).map((a) => [a.id, (q: Quadro) => a.desenhar(q)])),
  'caneca-pegar': caneca.canecaPegar,
  'caneca-receita': caneca.canecaReceita,
  'caneca-suporte': caneca.canecaSuporte,
  'caneca-reflexo': caneca.canecaReflexo,
  'caneca-gole': caneca.canecaGole,
};
