# Estúdio de motion graphics: design

**Intenção.** O dono da VL Digital produz anúncios e vídeos de atualização, para a própria marca e para clientes, sem animar cada um do zero. Uso individual.

**Metas.** Três modelos (App/Serviço, Produtos/Ofertas, Novidade/Atualização); prévia ao vivo; cenas editáveis (ordem, duração, conteúdo); MP4 em 9:16, 1:1 e 16:9 com layout próprio; marcas salvas; música com cortes na batida.

**Fora do escopo.** Login, cobrança, roteiro por IA, narração, objetos 3D reais.

**O que seria fracasso.** Vídeo com cara de slide, texto cortado em algum formato, prévia diferente do arquivo final, copiar marcas das referências.

## Abordagens
1. **Canvas 2D + WebCodecs no navegador (escolhida).** Sem custo por vídeo, quadro exato. Exige Chrome ou Edge atual.
2. HTML/CSS gravado por servidor. CSS mais livre, mas exige servidor pago; o site é estático.
3. API de vídeo de terceiros. Rápida de ligar, mas cobra por vídeo e prende ao fornecedor.

O usuário aprovou o plano e delegou as decisões.

## Como funciona
- `estudio/` é independente do site: sem build, abre por URL ou com dois cliques no `index.html` (scripts clássicos, por causa do `file://`).
- Todo quadro é função pura de `(projeto, tempo)`. Prévia e exportação usam o mesmo desenho.
- A soma das durações é a duração do vídeo; a transição é centrada no corte, para o corte cair na batida.
- Batida: ataques medidos por faixa de frequência e posições por programação dinâmica (Ellis, 2007). Em música de pulso fraco pode cair no contratempo: o estúdio avisa, e o botão "Deslocar meia batida" corrige.
- Projetos, marcas, imagens e músicas ficam no IndexedDB do navegador.
- Exportação: H.264 + AAC; se o navegador não tiver esses codecs, usa alternativa e avisa.
- Página com `noindex` e sem link no site. Isso não é senha: publicada, abre para quem souber o endereço.

## Etapas
1. Núcleo testável (tempo, batidas, cores). 2. Desenho e cenas. 3. Modelos. 4. Interface e armazenamento. 5. Exportação. 6. Verificação com arquivos reais nos três formatos.
