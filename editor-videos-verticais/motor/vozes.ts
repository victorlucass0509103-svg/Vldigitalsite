// Vozes sintéticas que podem ser usadas em anúncio. A licença de cada uma foi conferida.
import type { Genero } from './tipos.ts';

export interface PacoteDeVoz {
  id: string; nome: string; resumo: string; baixaMB: number; ocupaMB: number; licenca: string;
  url: string; pasta: string; motor: 'kokoro' | 'piper'; modelo: string;
}
export interface VozCatalogo { id: string; pacote: string; nome: string; genero: Genero; locutor: number; descricao: string }

const BASE = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/';
export const PACOTES: PacoteDeVoz[] = [
  { id: 'kokoro', nome: 'Vozes naturais', resumo: 'Uma voz feminina e duas masculinas em português, com ritmo de conversa.', baixaMB: 126, ocupaMB: 183, licenca: 'Apache 2.0 (uso comercial liberado)', url: `${BASE}kokoro-int8-multi-lang-v1_0.tar.bz2`, pasta: 'kokoro-int8-multi-lang-v1_0', motor: 'kokoro', modelo: 'model.int8.onnx' },
  { id: 'faber', nome: 'Voz leve 1', resumo: 'Voz masculina rápida de gerar, boa para computadores mais simples.', baixaMB: 64, ocupaMB: 79, licenca: 'CC0 (domínio público)', url: `${BASE}vits-piper-pt_BR-faber-medium.tar.bz2`, pasta: 'vits-piper-pt_BR-faber-medium', motor: 'piper', modelo: 'pt_BR-faber-medium.onnx' },
  { id: 'cadu', nome: 'Voz leve 2', resumo: 'Outra voz masculina leve, um pouco mais grave.', baixaMB: 64, ocupaMB: 79, licenca: 'CC0 (domínio público)', url: `${BASE}vits-piper-pt_BR-cadu-medium.tar.bz2`, pasta: 'vits-piper-pt_BR-cadu-medium', motor: 'piper', modelo: 'pt_BR-cadu-medium.onnx' },
];
export const VOZES_LOCAIS: VozCatalogo[] = [
  { id: 'kokoro:dora', pacote: 'kokoro', nome: 'Feminina natural', genero: 'f', locutor: 42, descricao: 'Clara e próxima' },
  { id: 'kokoro:alex', pacote: 'kokoro', nome: 'Masculina natural', genero: 'm', locutor: 43, descricao: 'Calma, tom médio' },
  { id: 'kokoro:santa', pacote: 'kokoro', nome: 'Masculina encorpada', genero: 'm', locutor: 44, descricao: 'Mais cheia, boa para personagens mais velhos' },
  { id: 'piper:faber', pacote: 'faber', nome: 'Masculina leve 1', genero: 'm', locutor: 0, descricao: 'Rápida de gerar' },
  { id: 'piper:cadu', pacote: 'cadu', nome: 'Masculina leve 2', genero: 'm', locutor: 0, descricao: 'Rápida de gerar, mais grave' },
];
export const vozLocal = (id: string) => VOZES_LOCAIS.find((v) => v.id === id);
