// Modelos de fábrica. Editar um deles no app salva uma cópia por cima; "Restaurar original" volta para o que está aqui.
const BUILTIN = {
  characters: [
    { id: 'bia', name: 'Bia, dona de casa prática', image: 'bia.jpg', color: '#e8a91c', persona: 'Direta, acolhedora e bem-humorada. Fala como vizinha que dá dica boa.', phrases: 'Olha isso aqui; Gente, sério; Anota essa dica', look: 'mulher brasileira de 30 anos, pele morena, cabelo cacheado escuro na altura dos ombros, camiseta amarelo-mostarda, cozinha moderna e clara' },
    { id: 'rafa', name: 'Rafa, testador de achados', color: '#2f7de1', persona: 'Curioso e cético. Desconfia primeiro, depois mostra como funciona.', phrases: 'Será que presta?; Vamos ver na prática', look: 'homem brasileiro de 28 anos, pele negra, cabelo curto com degradê, moletom azul, mesa de testes organizada com luz de estúdio caseiro' },
    { id: 'lu', name: 'Dona Lúcia, experiente', color: '#a8465e', persona: 'Sincera, carinhosa, com autoridade de quem já viu de tudo.', phrases: 'Minha filha, escuta; No meu tempo não tinha isso', look: 'mulher brasileira de 62 anos, cabelo grisalho curto, óculos, blusa vinho, sala aconchegante com plantas' },
    { id: 'caio', name: 'Caio, tecnologia sem enrolação', color: '#0f8f83', persona: 'Objetivo e didático. Explica em uma frase o que o produto faz.', phrases: 'Na prática é isso; Resumindo', look: 'homem brasileiro de 32 anos, barba curta, óculos de armação preta, camiseta verde-petróleo, escritório em casa com monitor' },
    { id: 'nina', name: 'Nina, beleza e rotina', color: '#d6478a', persona: 'Animada e cuidadosa. Mostra a rotina, sem prometer milagre.', phrases: 'Vem ver; Amei esse detalhe', look: 'mulher brasileira de 25 anos, traços nipo-brasileiros, cabelo liso escuro, blusa rosa, penteadeira iluminada' },
    { id: 'tiao', name: 'Seu Tião, faz-tudo', color: '#c65a1e', persona: 'Prático, simples e engraçado. Mostra a gambiarra e depois o jeito certo.', phrases: 'Chega de gambiarra; Olha como é fácil', look: 'homem brasileiro de 55 anos, pele bronzeada, bigode grisalho, camisa xadrez laranja, oficina caseira arrumada' },
    { id: 'maos', name: 'Só as mãos (sem rosto)', color: '#5b6470', persona: 'Demonstração direta, foco total no produto.', phrases: 'Repara nisso', look: 'apenas as mãos de uma pessoa adulta sobre uma bancada de madeira clara, vistas de cima, sem rosto' }
  ],
  narrations: [
    { id: 'viral', name: 'Gancho viral', voiceName: 'Marcio', voiceId: 'plASsyS7JE6GCAvx9uIc', tag: '[excited]', pace: 3, tone: 'Ritmo rápido, frases curtíssimas, energia alta desde a primeira palavra.' },
    { id: 'amiga', name: 'Amiga que indica', voiceName: 'Roberta', voiceId: 'RGymW84CSmfVugnA5tvA', tag: '', pace: 2.8, tone: 'Conversa natural, próxima, com expressões do dia a dia.' },
    { id: 'varejo', name: 'Oferta de varejo', voiceName: 'Léo Antonio Comercial', voiceId: 'V6CRDroMREbPw2UYlNQe', tag: '', pace: 3, tone: 'Locução comercial ágil, preço e benefício em destaque.' },
    { id: 'mentor', name: 'Mentora confiável', voiceName: 'Nayara Técia', voiceId: '5p4THmLc2S6kXKO1pOM5', tag: '', pace: 2.6, tone: 'Segura e explicativa, passa confiança sem pressionar.' },
    { id: 'humor', name: 'Humor e ironia leve', voiceName: 'Caio', voiceId: 'Vo3lgHqRkD6mBfAYzAGm', tag: '', pace: 2.8, tone: 'Exagera a situação do problema com humor, depois mostra a solução.' },
    { id: 'energia', name: 'Energia positiva', voiceName: 'Teresinha', voiceId: 'zgJtwLCCTv9gwvuazaOj', tag: '[excited]', pace: 2.9, tone: 'Alegre, motivadora, com perguntas para o público.' },
    { id: 'historia', name: 'Contador de história', voiceName: 'Igor', voiceId: '7BHDQqSJzFMoEVPlKFW8', tag: '', pace: 2.4, tone: 'Cria curiosidade, conta uma cena curta e revela o produto no meio.' },
    { id: 'nordeste', name: 'Sotaque nordestino', voiceName: 'Eduardo Monteiro', voiceId: '83Nae6GFQiNslSbuzmE7', tag: '', pace: 2.7, tone: 'Caloroso e espontâneo, linguagem simples, sem caricatura.' },
    { id: 'premium', name: 'Premium e calma', voiceName: 'Israel', voiceId: 'b9WZGn6U6yGxqFJBqfPP', tag: '', pace: 2.2, tone: 'Elegante, pausada, poucas palavras, valoriza detalhes e acabamento.' },
    { id: 'jovem', name: 'Jovem e divertida', voiceName: 'Gyro', voiceId: 'BOYge8jiiI3FDxFbbxQr', tag: '[excited]', pace: 3, tone: 'Descontraída, linguagem de internet na medida, sem gíria forçada.' }
  ],
  scripts: [
    { id: 'pas', name: 'Problema e solução', use: 'Produtos que resolvem um incômodo do dia a dia', beats: 'gancho | 3 | Mostrar a dor de cara | Você ainda sofre com {dor}?\nproblema | 5 | Descrever a cena irritante | Todo dia a mesma coisa, e você perde tempo com isso.\nsolucao | 7 | Mostrar o produto funcionando | Olha o {produto}. {solucao}.\nprova | 5 | Um benefício concreto | {beneficio}.\ncta | 4 | Chamar para o carrinho | Toca no carrinho aqui embaixo e confere.' },
    { id: 'teste', name: 'Será que funciona?', use: 'Produtos que geram desconfiança', beats: 'gancho | 3 | Dúvida honesta | Será que o {produto} presta mesmo?\nproblema | 4 | O que ele promete resolver | A ideia é acabar com {dor}.\nsolucao | 8 | Demonstração passo a passo | Funciona assim: {solucao}.\nprova | 5 | O que dá para observar | Repara: {beneficio}.\ncta | 4 | Deixar a pessoa decidir | Quer ver os detalhes? Está no carrinho.' },
    { id: 'antes', name: 'Antes e depois', use: 'Limpeza, organização e reforma', beats: 'gancho | 2 | Mostrar o antes | Olha esse antes.\nproblema | 4 | Por que ficava assim | Culpa de {dor}.\nvirada | 2 | Corte seco | Agora olha o depois.\nsolucao | 7 | Como o produto faz | Isso é o {produto}. {solucao}.\ncta | 4 | Carrinho | Está no carrinho aqui embaixo.' },
    { id: 'tres', name: 'Três motivos', use: 'Produtos com várias vantagens', beats: 'gancho | 3 | Prometer a lista | Três motivos para conhecer o {produto}.\nprova | 5 | Motivo um | Primeiro: acaba com {dor}.\nprova | 5 | Motivo dois | Segundo: {solucao}.\nprova | 5 | Motivo três | Terceiro: {beneficio}.\ncta | 4 | Carrinho | Gostou? Toca no carrinho.' },
    { id: 'erro', name: 'Pare de fazer isso', use: 'Quando existe um jeito errado comum', beats: 'gancho | 3 | Alerta | Para de fazer isso agora.\nproblema | 5 | Explicar o erro | É assim que você acaba com {dor}.\nsolucao | 7 | O jeito certo | O certo é usar o {produto}. {solucao}.\nprova | 4 | Benefício | {beneficio}.\ncta | 4 | Carrinho | O link está no carrinho.' },
    { id: 'historia', name: 'Mini história', use: 'Presentes, família e situações engraçadas', beats: 'gancho | 3 | Começar no meio da cena | Imagina a cena: visita chegando, e {dor}.\nproblema | 5 | A tensão aumenta | Você olha para um lado, olha para o outro, e nada resolve.\nvirada | 3 | Entra o produto | Aí entra o {produto}.\nsolucao | 7 | Resolve | {solucao}. {beneficio}.\ncta | 4 | Carrinho | Está no carrinho, dá uma olhada.' },
    { id: 'oferta', name: 'Oferta direta', use: 'Preço baixo e compra por impulso', beats: 'gancho | 2 | Preço ou surpresa | Olha o que você leva por {preco}.\nsolucao | 6 | Produto em uso | {produto}: {solucao}.\nprova | 4 | Benefício principal | {beneficio}.\noferta | 3 | Reforçar o preço | Tudo isso por {preco}.\ncta | 3 | Carrinho | Toca no carrinho e confere se ainda está nesse valor.' },
    { id: 'pov', name: 'Ponto de vista', use: 'Público jovem e identificação rápida', beats: 'gancho | 3 | Situação em primeira pessoa | Quando você cansa de {dor}...\nvirada | 3 | Descoberta | ...e descobre o {produto}.\nsolucao | 8 | Mostrar em uso | {solucao}.\ncta | 4 | Carrinho | Está aqui no carrinho.' }
  ],
  visuals: [
    { id: 'impacto', name: 'Impacto amarelo', font: 'Anton', color: '#ffffff', hi: '#ffd84a', bg: '#14181d', style: 'contorno', upper: 'sim', size: 92, pos: 62, motion: 'zoom' },
    { id: 'limpo', name: 'Limpo com caixa', font: 'Manrope', color: '#14181d', hi: '#d8322f', bg: '#ffffff', style: 'caixa', upper: 'não', size: 70, pos: 64, motion: 'suave' },
    { id: 'pop', name: 'Pop rosa', font: 'Poppins', color: '#ffffff', hi: '#ff6fb1', bg: '#8a1f55', style: 'contorno', upper: 'não', size: 78, pos: 60, motion: 'zoom' },
    { id: 'luxo', name: 'Elegante', font: 'Playfair Display', color: '#fff8ea', hi: '#e2c48d', bg: '#26201a', style: 'sombra', upper: 'não', size: 74, pos: 64, motion: 'suave' },
    { id: 'tech', name: 'Tecnologia', font: 'Space Grotesk', color: '#ffffff', hi: '#5fe0d0', bg: '#0c3f45', style: 'caixa', upper: 'não', size: 70, pos: 63, motion: 'deslizar' },
    { id: 'varejo', name: 'Varejo vermelho', font: 'Anton', color: '#ffffff', hi: '#ffe04a', bg: '#c4161c', style: 'contorno', upper: 'sim', size: 94, pos: 60, motion: 'deslizar' }
  ]
};
const FONTS = ['Anton', 'Manrope', 'Poppins', 'Playfair Display', 'Space Grotesk'];
const TYPES = { gancho: 'Gancho', problema: 'Problema', virada: 'Virada', solucao: 'Solução', prova: 'Prova', oferta: 'Oferta', cta: 'Chamada final' };
const LAYOUTS = { auto: 'Automático', personagem: 'Personagem', produto: 'Produto', dividida: 'Produto + personagem', texto: 'Só texto' };
const STATUS = { rascunho: 'Rascunho', pronto: 'Pronto para revisar', aprovado: 'Aprovado', postado: 'Postado' };

// Campos dos formulários: [chave, rótulo, tipo, ajuda/opções]
const SCHEMA = {
  products: { one: 'produto', fields: [
    ['name', 'Nome do produto', 'text'], ['link', 'Link no TikTok Shop', 'url'],
    ['price', 'Preço (R$)', 'num'], ['commission', 'Comissão (%)', 'num'], ['rating', 'Avaliação (0 a 5)', 'num'], ['sales', 'Unidades vendidas', 'num'],
    ['demo', 'Facilidade de demonstrar', 'sel', { 1: '1, difícil', 2: '2', 3: '3, média', 4: '4', 5: '5, impressiona na hora' }],
    ['pain', 'Dor que resolve', 'text', 'Ex.: gordura grudada no fogão'], ['solution', 'Como resolve', 'area', 'Ex.: o vapor solta a sujeira sem esfregar'],
    ['benefits', 'Benefícios comprovados', 'area', 'Só o que está no anúncio ou você verificou'], ['media', 'Fotos e vídeos reais do produto', 'media']] },
  characters: { one: 'personagem', fields: [
    ['name', 'Nome', 'text'], ['persona', 'Personalidade', 'area'], ['phrases', 'Frases de efeito', 'text', 'Separe com ponto e vírgula'],
    ['look', 'Aparência e cenário', 'area', 'Usado para gerar a imagem. Descreva sempre uma pessoa fictícia e adulta.'], ['color', 'Cor do personagem', 'color'], ['image', 'Imagem ou vídeo', 'image']] },
  narrations: { one: 'narração', fields: [
    ['name', 'Nome do estilo', 'text'], ['voiceName', 'Nome da voz', 'text'], ['voiceId', 'ID da voz na ElevenLabs', 'text', 'Copie em ElevenLabs, Voices, menu da voz'],
    ['tag', 'Direção de atuação', 'text', 'Opcional, em inglês: [excited], [whispering], [laughs softly]'], ['pace', 'Palavras por segundo', 'num', 'Entre 2 (calmo) e 3,2 (rápido)'], ['tone', 'Como o texto deve soar', 'area']] },
  scripts: { one: 'roteiro', fields: [
    ['name', 'Nome', 'text'], ['use', 'Quando usar', 'text'],
    ['beats', 'Cenas', 'area', 'Uma por linha: tipo | segundos | objetivo | fala modelo. Tipos: ' + Object.keys(TYPES).join(', ') + '. Variáveis: {produto} {dor} {solucao} {beneficio} {preco}']] },
  visuals: { one: 'visual', fields: [
    ['name', 'Nome', 'text'], ['font', 'Fonte', 'sel', Object.fromEntries(FONTS.map(f => [f, f]))], ['color', 'Cor da legenda', 'color'], ['hi', 'Cor da palavra falada', 'color'], ['bg', 'Cor de fundo', 'color'],
    ['style', 'Acabamento', 'sel', { contorno: 'Contorno', caixa: 'Caixa', sombra: 'Sombra' }], ['upper', 'Tudo em maiúsculas', 'sel', { sim: 'Sim', 'não': 'Não' }],
    ['size', 'Tamanho da legenda', 'num', 'Entre 50 e 120'], ['pos', 'Altura na tela (%)', 'num', 'Entre 20 e 72. Abaixo disso o TikTok cobre a legenda.'], ['motion', 'Movimento', 'sel', { zoom: 'Zoom', suave: 'Suave', deslizar: 'Deslizar', nenhum: 'Nenhum' }]] }
};
