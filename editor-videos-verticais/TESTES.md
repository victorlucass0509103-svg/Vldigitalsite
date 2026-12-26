# O que foi testado

Ambiente: Linux com Chromium, WebKit (o motor do Safari) e, para os programas do Windows, Wine 9. **Nenhum teste rodou em um computador com Windows nem em um iPhone de verdade.**

## Testado

| O que o documento pede | Como foi conferido |
| --- | --- |
| Reproduzir o exemplo, alterar uma fala, desfazer e reabrir | No navegador. Desfazer devolve o projeto exatamente ao estado anterior; a página recarregada mantém as mudanças. |
| Versões com começos e desfechos diferentes, cena travada preservada | Dois produtos com cinco versões cada. Primeira fala, última fala, pessoas, lugar e desfecho são diferentes nas cinco. A cena travada volta idêntica. |
| Três clipes de 6, 7 e 6 s | Escolhidos fora de ordem, entram na ordem certa. Montagem de 19,0 s. |
| MP4 aberto fora do editor | 1080 × 1920, 30 quadros por segundo, H.264, AAC, 570 quadros em 19 s. Clarão e bipe de cada clipe com menos de um quadro de diferença. |
| Sem identidade de empresa ou marca d’água | Textos das telas, código, nomes de arquivo e bytes do MP4 vasculhados. A página só conversa com este computador. |

Também foram testados:

- os quatro comandos escritos do documento, pedido ambíguo e pedido desconhecido;
- arrastar bordas de legenda, mover, dividir e esticar cenas, legenda reposicionada na prévia, guias só no editor;
- gravar pelo microfone e pela câmera (aparelhos simulados pelo navegador), regravar só uma fala, importar áudio;
- foto recortada com o rótulo preservado, arquivos separados por produto, função sem gravação marcada como pendente;
- fila com progresso contado em quadros, cancelamento, erro isolado e nova tentativa;
- programa fechado no meio da edição, duas janelas no mesmo projeto, cópia de segurança, ZIP reaberto;
- celular (390 × 844): prévia acima, abas inferiores, nada vazando; acesso pela rede com código;
- vídeo de celular com rotação, com áudio que começa depois da imagem e em HDR (as cores voltam com erro médio de 2 em 255);
- gravações enviadas na primeira tela: entram nas tomadas em ordem, mesmo criando a versão antes de o envio terminar;
- acessibilidade automática (WCAG A e AA) sem apontamentos nas telas e janelas principais.

São 287 testes de lógica, servidor e pacote (`npm test`) e 13 cenários no navegador (`npm run navegador`).

### Safari

No WebKitGTK 2.52, em uma janela de 390 × 844 e pelo endereço de rede com código: pedido, ficha, versões, as cinco abas, as janelas, três clipes, prévia com som, aparar arrastando, exportar, assistir e voltar depois de o código mudar. Sem erro na página.

O que só existe no iPhone foi conferido lendo o código do WebKit e simulando a regra: zoom em campo com letra pequena, chave de silencioso, fala liberada pelo toque e foto HEIC.

### Programas do Windows, no Wine

INICIAR.bat, preparação da pasta, servidor, importação de clipe, voz leve e exportação de MP4 funcionaram com o Node, o FFmpeg e as bibliotecas do Windows, em uma pasta com espaço e acento. O pacote completo abriu sem baixar nada. O script que baixa o Node foi testado no PowerShell 7.

## Pendente em um Windows de verdade

1. Dois cliques no INICIAR.bat, com o aviso do SmartScreen e o antivírus ativos.
2. O script de download no Windows PowerShell 5.1, que já vem no sistema.
3. As **vozes naturais**: no Wine, o modelo compacto parou por causa do processador deste servidor (instruções AMX). A mesma biblioteca gerou fala com o modelo completo, e o compacto funciona no Linux.
4. Microfone e câmera reais, no Edge e no Chrome.
5. O botão **Mostrar na pasta** e o aviso do firewall ao usar **INICIAR COM CELULAR.bat**.

## Pendente em um iPhone de verdade

1. Abrir pelo Wi-Fi da casa, com o firewall do Windows liberado.
2. Som com a chave de silencioso ligada e voz do sistema na prévia.
3. Fotos e vídeos escolhidos na galeria, inclusive 4K em HDR.
4. **Baixar MP4** e salvar no aplicativo Fotos.
5. Fluidez da prévia. Aqui, sem placa de vídeo, o WebKit desenhou de 17 a 19 quadros por segundo.

## Depende da sua mídia

- Formato C: as três tomadas. Sem elas, a cena mostra um guia ilustrado e o aviso “Aguardando clipe”.
- Funções que se movem, quando há foto real do produto: pedem um clipe. O desenho genérico só entra se você escolher, com o aviso “Simulação ilustrada”.
- Recorte da foto: funciona melhor com fundo liso. Para fundo com muita coisa, há o pincel.

## Integrações opcionais

- **Vozes locais** (grátis, rodam no computador, não enviam nada). Sem elas, as falas podem ser gravadas ou importadas.
- **Copiar instruções da cena**: texto para usar em outra ferramenta de vídeo. Nada é enviado pelo editor.
- Não há serviço de IA na internet ligado ao editor.

## Limites conhecidos

- O modo local tem seis histórias por formato. Depois da sexta, começos e finais se repetem com variações.
- O pedido escrito e os comandos são lidos por regras, não por IA. O que não for reconhecido vai para a ficha ou mostra a lista de comandos.
- Ideias de cena muito específicas ficam guardadas na ficha, mas só viram animação quando há um modelo para elas.
