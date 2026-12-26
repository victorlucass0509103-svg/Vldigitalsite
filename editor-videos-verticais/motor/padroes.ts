import type { Cena, EstiloLegenda, FormatoId, Integrante, Preferencias, Projeto, Trilha, TrilhaId, VozEscolhida } from './tipos.ts';

let contador = 0;
/** Identificador curto e único. */
export function novoId(prefixo = 'x'): string {
  contador = (contador + 1) % 46656;
  return `${prefixo}-${Date.now().toString(36)}${contador.toString(36).padStart(3, '0')}${Math.floor(Math.random() * 46656).toString(36).padStart(3, '0')}`;
}

export const SEM_VOZ: VozEscolhida = { id: '', velocidade: 1, tom: 1 };

export function legendasDo(formato: FormatoId): EstiloLegenda {
  const base: EstiloLegenda = { ativas: true, posicao: 'base', y: 1408, tamanho: 82, cor: '#ffffff', destaque: '#ffd23f', contorno: '#1f1426', maxPalavras: 5, destacarPalavra: true, caixaAlta: false };
  if (formato === 'B') return { ...base, posicao: 'topo', y: 300, tamanho: 78 };
  if (formato === 'C') return { ...base, ativas: false, tamanho: 70, y: 1430 };
  return base;
}

export function trilhasDo(formato: FormatoId): Record<TrilhaId, Trilha> {
  return { voz: { volume: 1, mudo: false }, ambiente: { volume: 0.5, mudo: false }, efeitos: { volume: 0.85, mudo: false }, musica: { volume: 0.32, mudo: formato === 'C' } };
}

export const preferenciasPadrao = (): Preferencias => ({ formato: 'A', duracao: 62, quantidade: 5, modoVoz: 'dialogo', legendas: true, vozes: 'automaticas' });

export const integrante = (id: string, modelo: string, nome: string, papel: string, jeito: string, voz: VozEscolhida = SEM_VOZ): Integrante => ({ id, modelo, nome, papel, jeito, voz });

export function cenaVazia(o: Partial<Cena> & Pick<Cena, 'visual' | 'duracao'>): Cena {
  return {
    id: novoId('c'), titulo: 'Cena', papel: 'cena', travada: false, marcas: {}, falas: [], efeitos: [], respiro: 0.3, semente: 1,
    direcao: { plano: '', luz: '', cenario: '', movimentos: [], posicaoFinal: '' }, ...o,
  };
}

export function projetoVazio(nome = ''): Projeto {
  const agora = new Date().toISOString();
  return { esquema: 1, id: novoId('p'), nome, criadoEm: agora, atualizadoEm: agora, produtos: [], midias: [], versoes: [], versaoAberta: null, preferencias: preferenciasPadrao() };
}
