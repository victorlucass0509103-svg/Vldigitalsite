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

**Sem WebGL.** Templates só com camadas 2D continuam funcionando em Canvas; os demais aparecem marcados. O Modo rápido funciona inteiro.

## 4. Etapas (cada uma testada antes da próxima)
1. Infraestrutura 3D. 2. Motor de animação. 3. Cenas e templates. 4. Biblioteca. 5. Editor e personalização. 6. Timeline. 7. Exportação e projetos. 8. Integração, reserva e desempenho. 9. Verificação final.

## 5. O que seria fracasso
Botão que não faz nada; template que é só imagem; prévia diferente do arquivo; texto cortado em algum formato; projeto antigo que não abre.
