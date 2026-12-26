# Editor de vídeos verticais

Transforma uma ideia escrita, fotos e gravações em vídeos 9:16 de produto. Funciona no seu computador, sem conta e sem mensalidade.

## Instalar no Windows (uma vez)

1. Clique no ZIP com o botão direito e escolha **Extrair tudo**. Uma pasta em Documentos serve bem.
2. Abra a pasta extraída e dê dois cliques em **INICIAR.bat**.
3. Se aparecer “O Windows protegeu o seu computador”, clique em **Mais informações** e em **Executar assim mesmo**. O aviso aparece porque o arquivo veio da internet.
4. Uma janela preta abre e, em seguida, o editor aparece no navegador. Deixe a janela preta aberta enquanto usa.

Há dois pacotes. O **completo** (`…-windows-completo.zip`) já traz tudo e abre sem internet. O **leve** baixa o que falta na primeira vez: de 55 a 145 MB.

Precisa de Windows 10 ou 11 de 64 bits e de cerca de 1 GB livre.

## Usar no dia a dia

- **Abrir:** dois cliques em INICIAR.bat. Depois da primeira vez, abre sem internet.
- **Fechar:** feche a janela preta. Seu trabalho é salvo sozinho.
- **Experimentar:** toque em **Experimentar com um exemplo** e aperte o botão amarelo de reproduzir.

O caminho é este: escreva o pedido → confira a ficha → compare as versões → edite → **Exportar**.

## Onde fica o vídeo pronto

Na pasta **`videos-prontos`**, dentro da pasta do editor. Cada projeto tem uma subpasta com o MP4, o roteiro (TXT) e as legendas (SRT). Em **Vídeos** também há os botões **Baixar MP4** e **Mostrar na pasta**.

Os projetos ficam em `projetos`. Para levar um projeto a outro computador, use **Projetos → Baixar projeto com mídias (ZIP)**.

## Vozes

O exemplo já vem com voz. Para gerar voz nos seus vídeos, abra **Vozes** e instale **Vozes naturais** (126 MB, grátis, uso comercial liberado). Elas rodam no seu computador. Você também pode gravar pelo microfone ou importar um áudio.

## Abrir no iPhone ou em outro celular

O editor roda no computador e o celular serve de tela. Os dois precisam estar no mesmo Wi-Fi, com o computador ligado.

1. No computador, feche o editor e abra **INICIAR COM CELULAR.bat**.
2. Se o Windows perguntar sobre o firewall, marque **redes privadas** e permita.
3. A janela preta mostra um endereço, parecido com `http://192.168.0.15:4580`, e um código de 6 números.
4. No iPhone, abra o **Safari**, digite o endereço inteiro, com `http://`, e depois o código.

O código muda a cada vez que o editor é aberto. Use um iPhone com **iOS 17 ou mais novo**: no iOS 16 o editor abre, mas os avisos podem ficar atrás das janelas.

**Enviar do iPhone:** toque em **Fotos, vídeos ou áudio**. Fotos em HEIC são convertidas sozinhas. Para o formato de conversa com a câmera, grave as tomadas no aplicativo Câmera e envie todas de uma vez: elas entram na montagem na ordem dos nomes.

**Guardar o vídeo no iPhone:** em **Vídeos**, toque em **Baixar MP4**. Abra o arquivo pela seta de downloads do Safari e toque em **Compartilhar → Salvar Vídeo**. Ele aparece no aplicativo Fotos.

Por esse caminho, o navegador não libera a câmera e o microfone dentro da página. Grave com o aplicativo do aparelho e use **Importar**.

## Se algo der errado

| O que aparece | O que fazer |
| --- | --- |
| “Primeiro extraia o ZIP” | O INICIAR.bat foi aberto de dentro do ZIP. Extraia a pasta antes. |
| “Não consegui preparar…” | Confira a internet e abra o INICIAR.bat de novo. O download continua do que faltou. |
| Antivírus bloqueou um arquivo | Libere a pasta do editor e abra de novo. |
| Faixa amarela “O programa do editor está fechado” | Abra o INICIAR.bat outra vez. As mudanças estavam guardadas no navegador. |
| O iPhone não abre o endereço | Confira se ele está no mesmo Wi-Fi, e não nos dados móveis ou na rede de convidados. No Windows, em **Configurações → Rede e Internet → Wi-Fi → Propriedades**, marque a rede como **Privada**. |
| A janela preta mostra mais de um endereço | Use o primeiro. Os outros costumam ser de VPN ou de máquinas virtuais. |
| “O editor foi aberto de novo no computador” | Toque em **Digitar o código** e use o número novo da janela preta. Suas mudanças voltam. |
| Foto HEIC não entra pelo computador | Envie a foto pelo próprio iPhone, que ela é convertida sozinha. Se preferir, em **Ajustes → Câmera → Formatos**, escolha **Mais Compatível** antes de fotografar. |

O que foi testado e o que falta testar está em [TESTES.md](TESTES.md). Para mexer no código, veja [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md).
