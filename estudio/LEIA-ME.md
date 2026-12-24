# Motion Studio X

Suíte de motion design que roda no navegador, sem servidor. Abra `index.html` (dois cliques bastam) ou publique a pasta em qualquer hospedagem estática.

## Usar

1. Escolha um comercial, um template ou uma cena e clique em **USE TEMPLATE**.
2. Em **Personalizar**, troque textos, logo, cores, materiais, luz, câmera, velocidade e duração.
3. Clique em **Exportar** e escolha formato, resolução e quadros por segundo.

O projeto se salva sozinho **neste navegador, neste aparelho**. Para guardar fora daqui ou passar do computador para o celular, use *Exportar → Projeto* (arquivo com imagens, modelos e música dentro) e, no outro aparelho, *Importar*.

Aperte `?` no editor para ver os atalhos. O estúdio anterior continua em `rapido.html` (Modo rápido).

## Biblioteca

71 templates (14 deles comerciais completos, com várias cenas) e 20 cenas cinematográficas. Todos têm capa e prévia em vídeo geradas pelo próprio motor.

| Onde | O que dá para fazer |
|---|---|
| Início | destaques em vídeo, “O que você quer criar?” com dez objetivos, coleções e categorias |
| Explorar | filtrar por formato, estilo, duração, cor e conteúdo (com logo, com tela, com número) e ordenar |
| Busca | aceita o jeito de falar, sem acento: “barbearia”, “black friday”, “antes e depois” |
| **Ver com a minha marca** | informe nome, cor e logo uma vez: as capas são repintadas e tudo abre assim |
| PREVIEW | testar o seu texto, as cores, a marca e o formato antes de abrir. Setas passam de um para o outro |
| Coração | guarda nos Favoritos, neste aparelho |

Nos comerciais, a seção **Cenas** de *Personalizar* leva o cursor a cada uma. Fundo, iluminação, câmera, acabamento e *Trocar cenário* valem só para a cena que está na tela; textos, marca, cores e materiais valem para o vídeo inteiro.

## No celular

Em telas pequenas o editor muda de disposição: vídeo em cima, controle de tempo no meio e painel embaixo.

| Gesto | O que faz |
|---|---|
| Tocar em um objeto | seleciona e mostra Editar, Animar, Material, Duplicar e Apagar |
| Arrastar o objeto | move |
| Dois dedos | afastar aumenta, torcer gira |
| Dois toques em um texto | edita o texto |
| Segurar o dedo | abre o menu, no vídeo, nas camadas e na linha do tempo |
| Puxar o título do painel | muda a altura; até embaixo, fecha |
| Botão ao lado do tempo | abre a linha do tempo: arrastar rola, dois dedos dão zoom |

Depois de exportar, toque em **Salvar no aparelho**. Deixe a tela ligada e o estúdio aberto até o vídeo terminar.

## Requisitos

| Recurso | Chrome e Edge atuais | Firefox e Safari atuais | Sem WebGL 2 |
|---|---|---|---|
| Editor 3D completo | sim | sim | modo de reserva, sem reflexo, vidro, partículas e efeitos |
| MP4 quadro a quadro | sim | depende da versão | sim |
| Alternativa WebM em tempo real | não precisa | sim | sim |

O 4K depende da placa de vídeo. A janela de exportação testa o codificador antes de liberar o botão.

## Pastas

| Caminho | O que é |
|---|---|
| `src/motor` | composição, animador, renderizador, materiais, geometria, tipos de camada, exportação |
| `src/biblioteca` | templates, comerciais, cenas, curadoria (`vitrine.js`), elementos, animações, luzes, câmeras e paletas |
| `src/ui` | biblioteca, editor, visor, timeline, inspetor, personalização e painéis |
| `dist/msx.js` | pacote gerado a partir de `src`. **Não edite à mão** |
| `miniaturas`, `previas` | capas, folhas de miniaturas e clipes, gerados pelo próprio motor |
| `js` | módulos do Modo rápido; alguns também servem ao editor novo |

## Desenvolver

```
npm install
npm run construir      # gera dist/msx.js
npm run observar       # refaz a cada mudança
npm run previas        # refaz capas e clipes da biblioteca (precisa de playwright e ffmpeg); aceita ids: -- ad-site showreel
npm run miniaturas     # refaz as folhas dos painéis: materiais, elementos, ambientes…
node ferramentas/publicar.mjs <pasta vazia>   # separa só o que precisa ir para o ar, sem o Modo rápido
```

Testes, na pasta `tests/estudio`:

```
node --test motor.test.cjs nucleo.test.js
node msx.e2e.cjs <biblioteca|personalizar|visor|timeline|arquivos|exportar|exportar2|reserva|celular|robusto>
node cores.e2e.cjs
node fluxo.e2e.js <v|q|h>      # Modo rápido
node gravacao.e2e.js
node migracao.e2e.cjs <pasta da versão antiga>
```

### Criar um template

Em `src/biblioteca/modelos.js`, com `T(id, categoria, nome, descrição, { dur, capa, pal }, k => { … })`. `k.poe(tipo, nome, propriedades, trilhas, extras)` acrescenta uma camada; uma trilha é `{ propriedade: [[tempo, valor, curva], …] }`. Os tipos e as propriedades estão em `src/motor`, e o teste recusa qualquer nome que não exista. Depois rode `npm run previas -- <id>` e `npm run construir`.

Comerciais ficam em `src/biblioteca/comerciais.js`. `plano(k, nome, início, fim, { amb, cam }, P => { … })` cria uma cena com ambiente e câmera próprios; os tempos dentro dela contam a partir do início da cena. Objetivos, destaques, ordem e palavras de busca ficam em `src/biblioteca/vitrine.js`.

## Licenças

Three.js (MIT), mp4-muxer (MIT), meshoptimizer (MIT) e fontes OFL (`fonts/LICENCAS.md`). O motor de animação é próprio e usa os mesmos nomes de curva do GSAP, sem o código dele: a licença padrão do GSAP proíbe ferramentas de animação visual sem código. Detalhes em `docs/superpowers/specs/2026-12-23-motion-studio-x-design.md`.
