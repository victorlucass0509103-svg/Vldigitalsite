"""Narração local com Kokoro, com o tempo exato de cada fala."""
import os
import urllib.request
from pathlib import Path

import numpy as np

from .roteiro import separar_fala

TAXA = 24000
AMOSTRAS_POR_UNIDADE = 600
VOZES = {"pf_dora": "Dora (feminina)", "pm_alex": "Alex (masculina)", "pm_santa": "Santa (masculina, mais grave)"}
PASTA = Path(os.environ.get("GERADOR_MODELOS", Path(__file__).parent.parent / "modelos"))
ARQUIVOS = {
    "kokoro.onnx": "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/main/onnx/model.onnx",
    "vozes.bin": "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin",
}
_motor = None


def baixar_modelos():
    PASTA.mkdir(parents=True, exist_ok=True)
    for nome, url in ARQUIVOS.items():
        destino = PASTA / nome
        if destino.exists():
            continue
        print(f"Baixando {nome} (só na primeira vez)...", flush=True)
        parcial = destino.with_suffix(".parcial")
        urllib.request.urlretrieve(url, parcial)
        parcial.replace(destino)


def _carregar():
    global _motor
    if _motor is None:
        from kokoro_onnx import Kokoro
        baixar_modelos()
        _motor = Kokoro(str(PASTA / "kokoro.onnx"), str(PASTA / "vozes.bin"))
    return _motor


def _sintetizar(falas, voz, velocidade):
    """Devolve (áudio, inícios de cada fala em segundos)."""
    k = _carregar()
    ids, marcas = [], []
    for f in falas:
        marcas.append(len(ids) + 1)  # +1: marcador inicial
        ids += k.tokenizer.tokenize(k.tokenizer.phonemize(separar_fala(f)[1], "pt-br") + " ")
    ids = ids[:-1]
    if len(ids) > 500:
        raise ValueError("Cena com texto demais para narrar de uma vez. Divida em duas cenas.")
    estilo = np.asarray(k.get_voice_style(voz)[len(ids)], dtype=np.float32).reshape(1, 256)
    onda, dur = k.sess.run(None, {
        "input_ids": np.array([[0, *ids, 0]], dtype=np.int64),
        "style": estilo,
        "speed": np.array([velocidade], dtype=np.float32),
    })
    onda = np.asarray(onda, dtype=np.float32).squeeze()
    dur = np.maximum(np.round(np.asarray(dur).squeeze()), 1)
    passos = np.concatenate([[0], np.cumsum(dur)]) * AMOSTRAS_POR_UNIDADE
    passos *= len(onda) / passos[-1]
    # corta o silêncio das pontas
    fortes = np.flatnonzero(np.abs(onda) > 0.01)
    a = max(0, fortes[0] - 480)
    b = min(len(onda), fortes[-1] + 1440)
    inicios = [max(0.0, (passos[m] - a) / TAXA) for m in marcas]
    inicios[0] = 0.0
    return onda[a:b], inicios


def narrar(cenas, voz="pf_dora", velocidade=1.15, pausa=0.14, final=0.9, progresso=lambda p: None):
    """Narra todas as cenas. Devolve (áudio mono, cópia das cenas com tempos)."""
    if voz not in VOZES:
        raise ValueError(f"Voz desconhecida: {voz}")
    partes, saida, t = [], [], 0.0
    for n, c in enumerate(cenas):
        onda, inicios = _sintetizar(c["falas"], voz, velocidade)
        ultima = n == len(cenas) - 1
        sil = np.zeros(int(TAXA * (final if ultima else pausa)), dtype=np.float32)
        partes += [onda, sil]
        dur = (len(onda) + len(sil)) / TAXA
        falas = [{"texto": separar_fala(f)[0], "inicio": t + inicios[i],
                  "fim": t + (inicios[i + 1] if i + 1 < len(inicios) else dur)}
                 for i, f in enumerate(c["falas"])]
        saida.append({**c, "falas": falas, "inicio": t, "fim": t + dur})
        t += dur
        progresso((n + 1) / len(cenas))
    return np.concatenate(partes), saida
