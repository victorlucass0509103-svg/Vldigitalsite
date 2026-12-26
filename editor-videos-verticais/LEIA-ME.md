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

## Abrir no celular

1. Feche o editor e abra **INICIAR COM CELULAR.bat**.
2. Se o Windows perguntar sobre o firewall, permita em **redes privadas**.
3. No celular, na mesma rede Wi-Fi, digite o endereço e o código que aparecem na janela preta.

No celular, o navegador não libera a câmera e o microfone por esse caminho. Grave com o aplicativo do aparelho e use **Importar**.

## Se algo der errado

| O que aparece | O que fazer |
| --- | --- |
| “Primeiro extraia o ZIP” | O INICIAR.bat foi aberto de dentro do ZIP. Extraia a pasta antes. |
| “Não consegui preparar…” | Confira a internet e abra o INICIAR.bat de novo. O download continua do que faltou. |
| Antivírus bloqueou um arquivo | Libere a pasta do editor e abra de novo. |
| Faixa amarela “O programa do editor está fechado” | Abra o INICIAR.bat outra vez. As mudanças estavam guardadas no navegador. |
| Foto HEIC não entra | No celular, exporte a foto como JPG. |

O que foi testado e o que falta testar está em [TESTES.md](TESTES.md). Para mexer no código, veja [DESENVOLVIMENTO.md](DESENVOLVIMENTO.md).
