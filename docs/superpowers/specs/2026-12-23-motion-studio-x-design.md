# Motion Studio X: auditoria e design

**Pedido.** Evoluir o estúdio atual para uma suíte profissional de motion design: 40+ templates reais em 16 categorias, 20 cenas cinematográficas, 3D, timeline com keyframes, personalização completa e exportação real. Sem começar do zero e sem perder o que já funciona. Uso individual do dono da VL Digital.

## 1. Auditoria do que existe

| Módulo (`estudio/js/`) | Estado | Destino |
|---|---|---|
| `nucleo.js`: tempo, cores, batidas, RGB para YUV | Testado, sem DOM | Reaproveitado inteiro |
| `audio.js`: leitura, prévia, mixagem | Testado | Reaproveitado; vira a faixa de música da timeline |
| `exportar.js`: WebCodecs para MP4, com reserva | Testado | Generalizado: qualquer fonte de quadros, 4K, 24/30/60 fps |
| `banco.js`: IndexedDB | Testado | Versão 2: lojas novas, dados antigos intactos |
| `cenas.js`, `motor.js`, `desenho.js`: 12 cenas 2D | Testado | Preservadas e também disponíveis como camada na timeline nova |
| `app.js`: editor linear de cenas | Testado | Preservado como **Modo rápido** (`rapido.html`) |

**Limites que pedem arquitetura nova.** Cada cena é uma função fechada: não há camadas, keyframes nem objetos selecionáveis. Tudo é Canvas 2D, sem profundidade, luz ou material. O projeto é uma fila de cenas, sem sobreposição no tempo.

**O que já estava certo e foi mantido como regra.** Todo quadro é função pura de `(projeto, tempo)`: por isso a prévia, a miniatura e o arquivo final são sempre o mesmo desenho, e dá para tocar ao contrário.

## 2. Decisões

- **Three.js 0.188 (MIT)** para o 3D, empacotado com esbuild em um script clássico. Assim o estúdio continua abrindo com dois cliques, sem servidor. O código-fonte fica em `src/`, o resultado em `dist/`.
- **GSAP não foi usado.** O pedido cita GSAP, mas a licença gratuita dele ("Prohibited Uses", texto de 30/04/2025) proíbe, sem autorização por escrito, o uso em ferramentas que permitem criar animações visuais sem código e que ajudem a criar algo que concorra com a Webflow. Esta é uma ferramenta desse tipo, e o pedido também exige não usar nada com problema de licença. O motor próprio fica isolado em `src/motor/animador.js` e usa os mesmos nomes de curva do GSAP. Com a autorização da Webflow, a troca se limita a esse módulo.
- **Nada baixado para compor.** Geometria, materiais, texturas, ambientes de luz (HDRI), fundos, partículas e painéis são gerados por código. GLB/GLTF, HDR e imagens são opcionais.
- **Fontes** sob licença OFL, convertidas em contornos para extrusão 3D, com acentos.

## 3. Arquitetura

Uma **composição** é um JSON: formato, fps, duração, paleta, marca, música, marcadores e **camadas**. Cada camada tem tipo, propriedades, trilhas de keyframes (`{t, v, e}`), modificadores contínuos (flutuar, orbitar, girar, tremer, pulsar) e um trecho na timeline. Ambiente, efeitos, câmera e luz também são camadas: tudo é animável do mesmo jeito.

- `src/base`: curvas, ruído determinístico, utilidades de interface.
- `src/motor`: animador, composição, palco (JSON para cena 3D), render (HDR, foco, bloom, efeitos de lente, YUV na GPU), materiais, geometria, texto 3D, partículas, fundos, ambientes, mundos e camadas 2D.
- `src/biblioteca`: 20 cenas, templates, paletas e presets de animação.
- `src/ui`: biblioteca, editor, visor, personalização, inspetor, timeline, projetos e exportação.

**Templates são composições**, não imagens. As cores apontam para a paleta (`@a`, `@b`…), então trocar uma cor muda o template inteiro. O painel de personalização é montado a partir da própria composição, por isso funciona em qualquer template, inclusive nos criados pelo usuário.

**Formatos.** 16:9, 9:16, 1:1 e 4:5: o campo de visão, a quebra do texto e a posição das camadas se adaptam.

**Sem WebGL.** Um renderizador de reserva projeta os triângulos na CPU e pinta em Canvas 2D: camadas 2D, formas e textos 3D aparecem com sombreamento simples e a exportação funciona. Reflexo, sombra, vidro, partículas e efeitos de lente não aparecem, e o estúdio avisa. O Modo rápido funciona inteiro.

## 4. Etapas (cada uma testada antes da próxima)
1. Infraestrutura 3D. 2. Motor de animação. 3. Cenas e templates. 4. Biblioteca. 5. Editor e personalização. 6. Timeline. 7. Exportação e projetos. 8. Integração, reserva e desempenho. 9. Verificação final.

## 5. O que seria fracasso
Botão que não faz nada; template que é só imagem; prévia diferente do arquivo; texto cortado em algum formato; projeto antigo que não abre.

## 6. Como ficou

- 57 templates (71 depois da seção 8), 20 cenas, 42 materiais, 47 formas, 212 elementos de um clique, 22 animações, 12 esquemas de luz, 12 movimentos de câmera, 14 paletas.
- **Editar uma propriedade animada** desloca a animação inteira. Em cima de um keyframe, muda só ele; com *Gravar* ligado, cria um novo. É o que permite personalizar sem refazer o movimento.
- **Texto trocado se ajusta** ao lugar que o original ocupava e à borda do quadro, em cada formato (`texto0` guarda o original). Dá para desligar por camada.
- **Exportação**: planos YUV gerados na GPU, H.264 por WebCodecs, um renderizador próprio só para exportar. O arquivo é aberto e conferido antes de ser entregue. Sem WebCodecs, grava em tempo real com MediaRecorder.
- **Projeto recebido de fora** é saneado campo a campo e não pode buscar nada na internet.
- **Marca padrão** fica no IndexedDB, junto da marca. No `localStorage` ela podia se perder ao recarregar logo depois de salvar.

Limites conhecidos: GLB com compressão Draco não abre (o estúdio explica como exportar sem); não há edição de vídeo gravado por câmera; a velocidade em placas de vídeo reais não foi medida, porque o ambiente de desenvolvimento só tem emulação por software.

## 7. Celular

Pedido: "Quero acessar pelo celular". O primeiro teste mostrou que caber na tela não bastava: em um telefone de 390 px o vídeo tinha 150 px de largura e vários botões eram menores que um dedo.

- **Disposição própria** até 760 px de largura ou 520 px de altura: o vídeo ocupa a largura toda, a linha do tempo vira uma barra e só abre quando a pessoa pede, revezando com o painel. As propriedades abrem no painel, sem gaveta por cima do vídeo.
- **Gestos**: arrastar move, dois dedos escalam e giram, segurar abre o menu. Na linha do tempo, arrastar o vazio rola; mover uma camada exige tocá-la antes, para não estragar o tempo sem querer.
- **Teclado**: ao digitar ficam só o vídeo e o campo, na metade de cima. Dentro de um aplicativo a página não fica sabendo que o teclado abriu, então a posição não depende disso.
- **Tela cheia** cobre o editor quando o navegador não oferece o recurso, caso do iPhone.
- **Salvar** no celular parte sempre de um toque. No link do Claude quem grava o arquivo é o próprio aplicativo (`claude.use('downloads')`), porque ali a página não pode baixar nada sozinha.
- `ferramentas/publicar.mjs` separa só o necessário para ir ao ar.

Verificado com toque emulado em telas de 320 a 412 px, em pé e deitado. Não foi testado em um aparelho físico: velocidade da exportação, codificador de vídeo do telefone e comportamento do teclado real ainda precisam dessa confirmação.

## 8. Biblioteca

Pedido: "Melhore a biblioteca quero que você fique mais profissional nisso e melhore mais!!". A biblioteca antiga era uma grade de 57 cartões iguais: capas de 640 px, sem movimento, sem curadoria, e vários templates com direção de arte abaixo do resto. O pedido foi lido nos dois sentidos, a tela e o que há dentro dela.

**A tela**
- **Início com curadoria**: destaque em vídeo, dez objetivos ("Divulgar um site", "Anunciar uma oferta"…), coleções e categorias. A lista completa fica em *Explorar*, com filtros e ordem.
- **Prévia em movimento** sem custo de 3D: cada template tem um clipe curto, sem som, renderizado pelo próprio motor. Tocam só os que estão na tela. A janela de prévia começa pelo clipe e passa para a composição viva, no mesmo instante, assim que ela fica pronta ou quando a pessoa muda algo.
- **Experimentar antes de abrir**: texto próprio, paleta, formato e marca. USE TEMPLATE leva tudo isso.
- **"Ver com a minha marca"** repinta as capas com nome, cor e logo da pessoa, uma por vez, só as visíveis.
- **Busca** por palavras do dia a dia; quando nada tem todas elas, mostra o mais próximo e avisa.
- Cor, brilho e tom de cada capa são medidos na imagem de verdade (`dados/previas.json`), e é isso que os filtros usam.

**O conteúdo**
- **14 comerciais completos**, de 3 a 9 cenas, voltados a quem vende sites, aplicativos, páginas de venda e serviços.
- **Vários ambientes por composição**: cada cena tem fundo, luz, câmera e acabamento próprios. O painel e a troca de cenário agem só na cena que está no ar. Os textos aparecem separados por cena, e tocar em um leva o cursor até ela.
- **Dois estúdios novos, cromo e ouro**, com preto de verdade entre os refletores. Metal só parece metal quando reflete contraste; os ambientes anteriores refletiam cinza.
- **Reflexo por objeto**: o Three.js ignora a força de reflexo do material quando o ambiente vem da cena. O valor existia no painel e não fazia efeito; agora faz.
- **18 templates refeitos e 11 com luz, material ou enquadramento novos**, todos com os mesmos identificadores, então projetos e links antigos continuam valendo.
- **Cópias em massa ficaram leves**: a sala de espelhos desenhava 34 milhões de triângulos por quadro e a onda de cubos, 8 milhões. O detalhe da malha agora cai conforme o número de cópias (cerca de 1 milhão nas duas, com o mesmo visual), e um teste recusa camada acima do limite.
- **Prism Light** trocou o triângulo em fundo preto por um cristal com leques de cor: a composição antiga lembrava demais a capa de um disco conhecido.
- Símbolo neutro no lugar das letras "SM" quando ainda não há marca.

Limites: os clipes mostram o template original, então com "Ver com a minha marca" ligado a capa fica parada até a pessoa passar o mouse ou abrir a prévia. Dentro de um comercial, as transições continuam com as cores da paleta, não com as do cenário trocado.
