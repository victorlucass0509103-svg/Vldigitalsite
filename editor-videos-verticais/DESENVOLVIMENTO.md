# Como o editor é feito

```
motor/      dados, tempos, roteiros, desenho e plano de áudio. TypeScript puro, sem dependência de navegador ou de servidor.
servidor/   programa local: projetos, mídias, fila de exportação, vozes, recorte e ZIP.
interface/  telas em React.
recursos/   sons originais, fontes livres e o exemplo.
scripts/    construção do programa, dos sons e do pacote.
testes/     lógica e servidor (Vitest); testes/navegador (Playwright).
programa/   gerado por `npm run build`; é o que o INICIAR.bat abre.
```

## Uma montagem só

A prévia e o MP4 usam as mesmas funções. `desenharQuadro(ctx, projeto, versão, t, recursos)` desenha qualquer instante. No navegador, `recursos` entrega imagens e vídeos da página; na exportação, entrega quadros lidos pelo FFmpeg. `planoDeAudio(projeto, versão)` diz o que toca, quando e com que volume: a prévia agenda esse plano, e a exportação soma as amostras dele, com o mesmo limitador.

Cada cena tem **marcas** (por exemplo, `clique` em 3,45 s). O movimento e o efeito sonoro leem a mesma marca, então mudar uma muda os dois.

As operações de edição são funções puras: recebem uma versão e devolvem outra. Desfazer é voltar ao objeto anterior.

## Comandos

```
npm install          dependências
npm run dev          servidor e interface com recarga (http://localhost:4590)
npm run build        gera a pasta programa/
npm start            abre o programa construído
npm test             testes de lógica e de servidor
npm run tipos        confere os tipos
npm run navegador    cenários no navegador (precisa do Playwright)
npm run pacote       gera o ZIP em pacote/
```

Precisa de Node 20.11 ou mais novo e de FFmpeg com libx264.

## Acrescentar

- **Uma história:** `motor/roteiro/arcos.ts`. Cada arco tem pessoas, cenário, falas em diálogo e em narração.
- **Uma ação animada:** crie um `AcaoDef` em `motor/acoes/` e inclua na lista do arquivo. Ele define o desenho, as marcas, os sons e a direção em texto.
- **Uma peça animada:** `motor/desenho/pecas.ts` e `motor/roteiro/categorias.ts`. A dobradiça é o ponto de rotação.
- **Um comando escrito:** `motor/comandos.ts`.

## Safari no iPhone

- Campo com letra menor que 16 px faz a página dar zoom. A regra está em `base.css`.
- `popover` traz `height: fit-content`, e o Safari estica uma grade assim até a tela inteira. Defina a altura.
- Som e fala só começam dentro do toque. `liberarFala` e `contexto`, em `som.ts`, cuidam disso e da chave de silencioso.
- Pela rede, o endereço não é seguro: não há câmera, microfone, área de transferência nem compartilhamento.

## Privacidade e segurança

O servidor atende só este computador (`127.0.0.1`), recusa pedidos vindos de outras páginas e não faz chamadas externas durante o uso. As exceções partem de um clique ou da primeira abertura, e só recebem arquivos: componentes do programa e pacotes de voz, com a integridade conferida. `--rede` libera o acesso na rede local com código.
