/* Modelos prontos e criação de cenas/projetos. */
(function () {
  'use strict';
  const id = () => Math.random().toString(36).slice(2, 10);
  function novaCena(tipo, dados = {}, duracao, transicao = 'deslizar') {
    const d = window.Cenas[tipo];
    return { id: id(), tipo, duracao: duracao || d.dur, transicao, dados: Object.assign(structuredClone(d.padrao), dados) };
  }
  const MARCA = { id: 'vl', nome: 'VL Digital', cor: '#3355ff', fonte: 'inter-tight', logo: '', logoUmaCor: false };

  const MODELOS = {
    app: {
      nome: 'App ou serviço', desc: 'O caminho do cliente, do toque à confirmação.',
      cenas: () => [
        novaCena('frase', { fundo: 'escuro', texto: 'Seu cliente quer *agendar* agora', efeito: 'colchetes' }, 2.4),
        novaCena('palavras', { titulo: 'Marque seu', lista: 'Corte\nTreino\nHorário' }, 2.8, 'circulo'),
        novaCena('app', {}, 4.4, 'deslizar'),
        novaCena('progresso', {}, 3.2, 'zoom'),
        novaCena('tela', { titulo: 'Tudo pelo *celular*', imagem: 'demo:lume-mobile' }, 4, 'circulo'),
        novaCena('logo', { fundo: 'marca', chamada: 'Quero para o meu negócio' }, 3.2, 'faixa'),
      ],
    },
    produtos: {
      nome: 'Produtos e ofertas', desc: 'Lançamento, vitrine com preços e chamada.',
      cenas: () => [
        novaCena('frase', { texto: 'Chegou a *nova coleção*' }, 2),
        novaCena('destaque', { imagem: 'demo:garrafa', selo: 'Lançamento', titulo: 'Garrafa térmica', apoio: 'Gelada o dia inteiro, do treino ao trabalho', de: 'R$ 149', preco: 'R$ 119' }, 3.6, 'circulo'),
        novaCena('produtos', { titulo: 'Os mais pedidos', itens: [{ imagem: 'demo:garrafa', nome: 'Garrafa térmica', preco: 'R$ 119' }, { imagem: 'demo:caneca', nome: 'Caneca de cerâmica', preco: 'R$ 59' }, { imagem: 'demo:vela', nome: 'Vela aromática', preco: 'R$ 79' }] }, 4.6, 'deslizar'),
        novaCena('numero', { fundo: 'escuro', prefixo: '', valor: '20', sufixo: '%', legenda: 'de desconto na primeira compra' }, 2.6, 'zoom'),
        novaCena('logo', { fundo: 'claro', chamada: 'Peça agora', contato: '@sualoja' }, 3, 'faixa'),
      ],
    },
    novidade: {
      nome: 'Novidade ou atualização', desc: 'Conta o que mudou e leva a pessoa até lá.',
      cenas: () => [
        novaCena('mensagem', { itens: [{ texto: 'O site está diferente?', lado: 'cliente' }, { texto: 'Está de cara nova.', lado: 'marca' }] }, 3),
        novaCena('busca', { digitado: 'vldigitalsite.com.br' }, 3.8, 'zoom'),
        novaCena('tela', { titulo: 'Novo *visual*', aparelho: 'navegador', imagem: 'demo:ebano-desktop', url: 'vldigitalsite.com.br' }, 4, 'circulo'),
        novaCena('lista', {}, 3.8, 'deslizar'),
        novaCena('logo', { fundo: 'escuro', chamada: 'Veja agora' }, 3.2, 'faixa'),
      ],
    },
  };
  function novoProjeto(modelo, marca) {
    const m = MODELOS[modelo];
    return { id: id(), nome: m.nome, formato: 'v', marca: structuredClone(marca || MARCA), cenas: m.cenas(), musica: null, criado: Date.now() };
  }
  window.Modelos = { MODELOS, MARCA, novaCena, novoProjeto, id };
})();
