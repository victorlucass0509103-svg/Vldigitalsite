# Gerador de vídeos para TikTok Shop

Transforma um produto em vídeo vertical 1080x1920 com narração em português, legendas sincronizadas, efeitos e música. Roda no seu computador, sem mensalidade.

## Instalar e abrir

1. Instale o Python 3.10 a 3.13 ([python.org](https://www.python.org/downloads/)). No Windows, marque "Add Python to PATH".
2. Windows: dois cliques em `iniciar.bat`. Mac ou Linux: `./iniciar.sh`.
3. O painel abre em http://127.0.0.1:5174.

Na primeira vez ele baixa o navegador interno e, ao gerar o primeiro vídeo, a voz (cerca de 350 MB). Depois funciona sem internet.

## Usar

1. **Novo produto:** nome, benefícios reais, objeção, variações e fotos.
2. **Copiar pedido:** cole em uma conversa com o Claude. Ele devolve 3 roteiros.
3. **Importar roteiros:** cole a resposta inteira.
4. Revise as falas, veja a prévia, escolha a voz e clique em **Gerar vídeo**.
5. Baixe o MP4 e publique com o produto vinculado.

Marcação das falas: `*positivo*`, `#negativo#`, `texto na tela | texto falado`.

## Antes de publicar

- Confira se cada benefício é verdadeiro e consta na página do produto.
- Verifique as regras atuais do TikTok sobre rotular conteúdo com voz de IA.
- Use fotos suas ou que o fornecedor autorizou.

## Linha de comando

    .venv/bin/python -m gerador.criar exemplos/liquidificador.json --fotos exemplos/liquidificador-*.png --saida video.mp4

`--musica arquivo.mp3` usa uma música sua. Os exemplos são produtos fictícios com ilustrações.

## Onde mexer

| Arquivo | Conteúdo |
|---|---|
| `palco/desenho.js` | personagens, ícones, fundos |
| `palco/cenas.js` | as 12 cenas |
| `gerador/roteiro.py` | regras do roteiro e pedido ao Claude |
| `gerador/voz.py`, `som.py` | narração, efeitos, trilha |
| `gerador/render.py` | quadros e MP4 |

Testes: `pip install pytest && python -m pytest`.

## Licenças

Voz Kokoro: Apache 2.0. Fontes Lilita One e Nunito: SIL OFL (`palco/fontes/LICENCAS.txt`). Efeitos e trilha são sintetizados pelo próprio programa.
