# Gerador de vídeos para TikTok Shop: desenho

**Intenção:** permitir que o dono da VL Digital teste muitos produtos e ganchos no TikTok Shop sem editar cada vídeo à mão. Uso pessoal.

**Metas:** cadastrar produto (nome, fotos, benefícios reais, variações, público, objeção); obter 3 roteiros com ganchos diferentes; revisar; gerar MP4 1080x1920 com voz em português, legendas sincronizadas, efeitos e música; receber legenda e hashtags.

**Fora do escopo:** login, clientes, hospedagem, publicação automática, chamada paga à API de IA.

**Anti-metas:** copiar personagens, textos ou visual do vídeo de referência; inventar benefícios; produzir vídeos iguais que só trocam a foto.

## Abordagens
1. **Cenas em HTML/SVG renderizadas quadro a quadro (escolhida).** Controle total, sem custo por vídeo, visual próprio. Exige construir a biblioteca de cenas.
2. IA generativa de vídeo. Mais variada, mas paga por vídeo e instável em texto e no produto real.
3. Modelos no Canva ou CapCut. Rápido de começar, mas manual e com sincronia limitada.

## Decisões
- Tudo em Python local: painel Flask em 127.0.0.1, Chromium para os quadros, ffmpeg embutido.
- Voz: Kokoro (Apache 2.0), local. O modelo devolve durações, usadas para sincronizar as legendas.
- Roteiro: o painel monta o pedido, o usuário cola no Claude e cola a resposta de volta.
- Visual próprio: papel recortado, contorno branco de adesivo, legendas em tiras de papel.
- 12 cenas: personagens, conversa, virada, produto, detalhes, medidor, comparacao, opcoes, beneficios, objecao, festa, carrinho.
- Música e efeitos sintetizados pelo próprio programa; opção de arquivo próprio.
- Legendas e cenas dentro da área livre da interface do TikTok (x 140 a 940, y 200 a 1480).
