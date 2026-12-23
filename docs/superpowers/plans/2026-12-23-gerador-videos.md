# Gerador de vídeos: plano

**Goal:** ferramenta local que transforma produto + roteiro em MP4 vertical.
**Architecture:** `roteiro` valida, `voz` narra e mede, `som` mixa, `palco/` desenha qualquer instante t, `render` captura em paralelo, `app` expõe o painel.
**Tech Stack:** Python 3.10+, Flask, Playwright, kokoro-onnx, numpy, ffmpeg.
**Spec:** `docs/superpowers/specs/2026-12-23-gerador-videos-design.md`

## Review Focus
- JSON colado com texto em volta ou cercas de código: deve ser lido.
- Fala longa: legenda não pode sair da área segura.
- Texto com `<`, `&` ou aspas: aparece literal.
- Cena citando foto inexistente: usa a primeira.
- Roteiro com cena desconhecida: erro claro, em português.

## Tarefas
- [x] 1. `roteiro.py`: `extrair_json(str)`, `validar(dict) -> list[str]`, `avisos(dict)`, `montar_pedido(produto)`, `separar_fala(str) -> (texto, voz)`; testes.
- [x] 2. `voz.py`: `narrar(cenas, voz, velocidade) -> (audio, cenas com inicio/fim)`; teste de limites crescentes.
- [x] 3. `som.py`: `mixar(voz, cenas, musica) -> estéreo`; teste de duração e pico.
- [x] 4. `palco/`: `montar(projeto)`, `buscar(t)`, 12 cenas; teste de área segura e escape em todas.
- [x] 5. `render.py`: `renderizar(...)`; teste com ffprobe.
- [x] 6. `app.py` + `painel/`: fluxo produto, roteiro, vídeo; teste pela interface.
- [x] 7. Dois exemplos bem diferentes, revisão visual, README.
