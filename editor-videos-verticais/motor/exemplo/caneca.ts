// Exemplo incluído: “A caneca pediu demissão”, 20 segundos.
import type { Cena, Efeito, Fala, Midia, Produto, Projeto, Versao } from '../tipos.ts';
import { cenaVazia, integrante, legendasDo, novoId, projetoVazio, trilhasDo } from '../padroes.ts';
import { duracaoEstimada } from '../fala.ts';

export interface VozDoExemplo { arquivo: string; duracao: number; envelope: number[] }

const COZINHA = 'Cozinha clara de casa, parede verde-água, azulejo creme, janela ao fundo com cortina coral, luminária vermelha pendurada sobre uma mesa de madeira com toalha xadrez coral e creme.';
const LUZ = 'Luz de dia vinda da janela ao fundo e luz quente da luminária sobre a mesa.';

const e = (som: string, marca: string | undefined, em: number, volume = 0.8): Efeito => ({ id: novoId('e'), som, marca, em, volume });

export function criarExemplo(vozes?: Record<string, VozDoExemplo>): Projeto {
  const pr = projetoVazio('A caneca pediu demissão');
  const fala = (chave: string, quem: string, texto: string, inicio: number, extra: Partial<Fala> = {}): Fala => {
    const v = vozes?.[chave];
    let midiaId: string | undefined;
    if (v) {
      const m: Midia = { id: `voz-${chave}`, tipo: 'audio', nome: `Voz: ${texto}`, arquivo: v.arquivo, audio: v.arquivo, duracao: v.duracao, temAudio: true, envelope: v.envelope, falaDe: 0, falaAte: v.duracao, origem: 'exemplo', estado: 'pronta' };
      pr.midias.push(m); midiaId = m.id;
    }
    return { id: `fala-${chave}`, quem, texto, inicio, duracao: v?.duracao ?? duracaoEstimada(texto), origem: v ? 'sintese' : 'sem-voz', midiaId, corteDe: v ? 0 : undefined, volume: 1, ...extra };
  };
  const cena = (o: Partial<Cena> & Pick<Cena, 'titulo' | 'papel' | 'duracao' | 'marcas' | 'falas' | 'efeitos' | 'direcao'>, acao: string): Cena =>
    cenaVazia({ ambiente: 'ambiente-cozinha', visual: { tipo: 'animacao', acao, cenario: 'cozinha', params: {} }, semente: 3, ...o });

  const produto: Produto = {
    id: 'produto-exemplo', nome: 'suporte dobrável para celular', curto: 'suporte', genero: 'm', plural: false, porte: 'mesa', categoria: 'suporte-celular',
    pedido: 'Tenho um suporte dobrável para celular. O celular está apoiado numa caneca e alguém resolve pegar o café. Mostre como o suporte abre e como dá para mudar a inclinação.',
    fatos: [{ id: 'fato-1', texto: 'É dobrável' }, { id: 'fato-2', texto: 'É feito para apoiar o celular' }],
    funcoes: [
      { id: 'funcao-1', texto: 'abre pela dobradiça', mecanismo: 'abrir', demonstracao: { tipo: 'peca', peca: 'suporte-celular' } },
      { id: 'funcao-2', texto: 'muda a inclinação', mecanismo: 'inclinar', demonstracao: { tipo: 'peca', peca: 'suporte-celular' } },
    ],
    ideias: [{ id: 'ideia-1', texto: 'O celular está apoiado numa caneca e alguém resolve pegar o café' }],
    tom: 'humor de família', midias: [], peca: 'suporte-celular', pontos: [],
  };

  const cenas: Cena[] = [
    cena({
      titulo: 'A mão chega na caneca', papel: 'gancho', duracao: 4, marcas: { pega: 1.05, escorrega: 1.8, segura: 2.2 },
      falas: [fala('1', 'p1', 'Posso pegar meu café?', 0.22)],
      efeitos: [e('louca-toque', 'pega', 0, 0.7), e('escorrega', 'escorrega', 0, 0.8), e('tapa-mesa', 'segura', 0, 0.9), e('susto', 'escorrega', 0.12, 0.42)],
      direcao: {
        plano: 'Começa fechado na caneca com o celular apoiado nela e abre até um plano médio das duas pessoas atrás da mesa.', luz: LUZ, cenario: COZINHA,
        movimentos: ['A mão de Beto se aproxima da caneca vermelha.', 'Os dedos fecham na asa e puxam a caneca.', 'O celular, que estava apoiado nela, começa a escorregar para trás.', 'Lia larga o batedor e segura o celular pela borda.', 'Os dois congelam.'],
        olhar: 'Beto olha a caneca; Lia lê a receita. Os dois viram para o celular no instante em que ele escorrega.', maos: 'Beto segura a asa da caneca. Lia segura a lateral do celular.',
        objetoNoInicio: 'Celular em pé, apoiado na caneca, com a receita visível.', objetoNoFim: 'Celular inclinado, preso pela mão de Lia. Caneca na mão de Beto.', posicaoFinal: 'Beto parado com a caneca no ar; Lia segurando o celular.',
      },
    }, 'caneca-pegar'),
    cena({
      titulo: 'Se tirar a caneca, cai a receita', papel: 'problema', duracao: 3, marcas: { olham: 1.95, pousa: 2.6 },
      falas: [fala('2', 'p2', 'Se tirar a caneca, cai a receita!', 0.06)],
      efeitos: [e('gota', 'olham', 0.32, 0.5), e('louca-pousa', 'pousa', 0, 0.62)],
      direcao: {
        plano: 'Plano médio das duas pessoas com aproximação lenta.', luz: LUZ, cenario: COZINHA,
        movimentos: ['Lia aponta para a caneca e depois para o celular.', 'Os dois viram a cabeça e olham para o celular.', 'Pausa curta; piscam juntos.', 'Beto devolve a caneca à mesa com cuidado.'],
        olhar: 'Lia olha para Beto e, no fim da frase, os dois olham para o celular.', maos: 'Lia continua segurando o celular com uma das mãos.', objetoNoInicio: 'Celular na mão de Lia.', objetoNoFim: 'Celular na mão de Lia; caneca sobre a mesa, à esquerda.', posicaoFinal: 'Os dois calados olhando para o celular.',
      },
    }, 'caneca-receita'),
    cena({
      titulo: 'O suporte abre e recebe o celular', papel: 'demonstração', duracao: 5, simulacao: true, marcas: { tira: 0.25, pousa: 1.1, abre: 1.35, aberto: 2.3, encaixa: 3.45 }, falas: [],
      efeitos: [e('pano', 'tira', 0, 0.55), e('pousa-suave', 'pousa', 0, 0.7), e('dobradica', 'abre', 0, 0.62), e('trava', 'aberto', -0.05, 0.8), e('clique', 'encaixa', 0, 1), e('brilho', 'encaixa', 0.1, 0.4)],
      direcao: {
        plano: 'Aproxima até um plano fechado na mesa durante a abertura e volta ao plano médio depois do encaixe.', luz: LUZ, cenario: COZINHA,
        movimentos: ['Beto tira o suporte fechado do bolso do moletom e coloca na mesa.', 'Uma mão firma a base; a outra levanta o apoio, que gira na dobradiça.', 'Lia leva o celular até os ganchos.', 'O celular encaixa com um clique.', 'As mãos soltam e a receita continua visível.'],
        olhar: 'Os dois acompanham a peça que gira e depois leem a tela.', maos: 'Os dedos acompanham a borda do apoio durante todo o giro.', objetoNoInicio: 'Suporte fechado.', objetoNoFim: 'Suporte aberto com o celular encaixado.', posicaoFinal: 'Os dois sorriem com as mãos livres.',
      },
    }, 'caneca-suporte'),
    cena({
      titulo: 'Tá dando reflexo', papel: 'demonstração', duracao: 4, simulacao: true, marcas: { inclina: 1.85, limpo: 2.8, leem: 3.05 },
      falas: [fala('3', 'p2', 'Tá dando reflexo.', 0.3)],
      efeitos: [e('reflexo', undefined, 0.02, 0.4), e('dobradica-curta', 'inclina', 0.05, 0.6), e('brilho', 'limpo', 0, 0.5)],
      direcao: {
        plano: 'Plano médio que se aproxima da tela durante a inclinação.', luz: `${LUZ} A luminária reflete na tela.`, cenario: COZINHA,
        movimentos: ['Lia aperta os olhos e protege a vista com a mão.', 'Beto segura a lateral do celular.', 'O apoio inclina na dobradiça.', 'O reflexo desliza para fora da tela.', 'Os dois se aproximam e leem.'],
        olhar: 'Os dois olham para a tela.', maos: 'Beto inclina o apoio com a ponta dos dedos.', objetoNoInicio: 'Suporte inclinado para trás, tela com reflexo.', objetoNoFim: 'Suporte mais em pé, tela legível.', posicaoFinal: 'Os dois lendo a receita, aliviados.',
      },
    }, 'caneca-reflexo'),
    cena({
      titulo: 'Agora ela só trabalha com café', papel: 'desfecho', duracao: 4, respiro: 0.2, marcas: { pega: 0.52, gole: 1.14, fim_gole: 1.6, brinde: 1.84 },
      falas: [fala('4', 'p2', 'E a caneca?', 0.04), fala('5', 'p1', 'Agora ela só trabalha com café.', 1.92, { piada: true })],
      efeitos: [e('louca-toque', 'pega', 0, 0.55), e('gole', 'gole', 0.02, 0.85), e('tim', undefined, 3.4, 0.5)],
      direcao: {
        plano: 'Plano médio que se aproxima de Beto no gole.', luz: LUZ, cenario: COZINHA,
        movimentos: ['Lia aponta para a caneca.', 'Beto pega a caneca pela asa e dá um gole.', 'Ele baixa a caneca e apresenta com a outra mão.', 'Lia ri.'],
        olhar: 'Beto fecha os olhos no gole e depois olha para Lia.', maos: 'Os dedos ficam na asa o tempo todo.', objetoNoInicio: 'Caneca na mesa.', objetoNoFim: 'Caneca na mão de Beto; celular no suporte, com a receita visível.', posicaoFinal: 'Beto orgulhoso com a caneca erguida.',
      },
    }, 'caneca-gole'),
  ];

  const v: Versao = {
    id: 'versao-exemplo', produtoId: produto.id, nome: 'A caneca pediu demissão', formato: 'A', modoVoz: 'dialogo', arco: 'exemplo-caneca', semente: 3,
    elenco: [
      integrante('p1', 'beto', 'Beto', 'pai', 'Voz masculina calma, meio sonolenta, frases curtas.', { id: 'kokoro:alex', velocidade: 1, tom: 1 }),
      integrante('p2', 'lia', 'Lia', 'mãe', 'Voz feminina clara e rápida, com pausas para olhar.', { id: 'kokoro:dora', velocidade: 1, tom: 1 }),
    ],
    narrador: { id: '', velocidade: 1, tom: 1 }, cenas, legendas: legendasDo('A'), trilhas: trilhasDo('A'), musica: 'musica-cozinha',
    resumo: { quem: 'Beto e Lia', contexto: 'Cozinha, no meio de uma receita', acao: 'O suporte abre pela dobradiça, encaixa o celular e muda a inclinação', desfecho: 'A caneca volta a servir só para o café' },
    mostrarAvisoSimulacao: true, duracaoAlvo: 20,
  };
  pr.produtos.push(produto); pr.versoes.push(v); pr.versaoAberta = v.id;
  return pr;
}
