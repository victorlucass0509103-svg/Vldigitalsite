// Material das pequenas prévias dos formatos: feito pelo mesmo gerador que cria os vídeos.
import { projetoVazio } from '../../../motor/padroes.ts';
import { interpretarPedido } from '../../../motor/roteiro/ficha.ts';
import { FORMATOS, gerarVersoes } from '../../../motor/roteiro/gerar.ts';
import { montagem } from '../../../motor/tempo.ts';
import type { FormatoId, Projeto, Versao } from '../../../motor/tipos.ts';

export interface Amostra { projeto: Projeto; versao: Versao; de: number; ate: number }
let feitas: Record<FormatoId, Amostra> | null = null;
export function amostras(): Record<FormatoId, Amostra> {
  if (feitas) return feitas;
  const projeto = projetoVazio(); projeto.produtos = interpretarPedido('Tenho um suporte dobrável para celular. Mostre como o suporte abre e como dá para mudar a inclinação.').produtos;
  const fazer = (formato: FormatoId, semente: number, cena: number, a: number, b: number): Amostra => { const versao = gerarVersoes({ produto: projeto.produtos[0], formato, quantidade: 1, modoVoz: FORMATOS[formato].modoVoz, duracao: FORMATOS[formato].duracao, legendas: true, semente, midias: [] }).versoes[0], c = montagem(versao).cenas[cena]; return { projeto, versao, de: c.inicio + a, ate: Math.min(c.fim - 0.02, c.inicio + b) }; };
  return (feitas = { A: fazer('A', 3, 1, 0.3, 6.6), B: fazer('B', 1, 4, 0.4, 7.4), C: fazer('C', 1, 0, 0, 5.8) });
}
