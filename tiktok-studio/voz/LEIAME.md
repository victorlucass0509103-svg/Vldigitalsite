# Voz grátis do Estúdio

Os arquivos `.bin` e `.wasm` (cerca de 126 MB) ficam fora do Git e estão no app publicado.

- `modelo0..3.bin`: Kokoro-82M v1.0, `onnx-community/Kokoro-82M-v1.0-ONNX/onnx/model_quantized.onnx`, dividido em partes de 24.000.000 bytes. Apache 2.0.
- `vozes.bin`: 9 vozes do Kokoro (510 x 256, float32), na ordem de `vocab.json`.
- `ort.wasm`, `ort.mjs`, `ort-wasm-simd-threaded.mjs`: onnxruntime-web 1.22.0. MIT.
- `espeak-ng.js`, `espeak-ng.wasm`: pacote npm `espeak-ng` 1.0.2. GPL 3.0 ou posterior.
- `mp4-muxer.js`: mp4-muxer 5.2.2. MIT.
