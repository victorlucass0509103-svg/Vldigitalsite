"""Lento: baixa a voz na primeira vez. Gera um vídeo curto de ponta a ponta."""
import re
import subprocess

import numpy as np

from gerador import som, voz
from gerador.criar import criar
from gerador.render import ffmpeg


def test_tempos_da_voz_crescem():
    cenas = [{"tipo": "festa", "falas": ["Você não tem", "#preguiça#,", "né?"]}, {"tipo": "carrinho", "falas": ["Toca aqui!"]}]
    onda, s = voz.narrar(cenas)
    ts = [f["inicio"] for c in s for f in c["falas"]]
    assert ts == sorted(ts) and len(set(ts)) == 4 and ts[0] == 0
    assert abs(s[-1]["fim"] - len(onda) / voz.TAXA) < 1e-6
    m = som.mixar(onda, voz.TAXA, s)
    assert abs(len(m) / som.TAXA - s[-1]["fim"]) < 0.01 and np.abs(m).max() <= 0.951


def test_video_final(tmp_path):
    r = {"cenas": [{"tipo": "produto", "fundo": "sol", "falas": ["Olha *isso*!"]}, {"tipo": "carrinho", "fundo": "uva", "falas": ["Toca no carrinho!"]}]}
    f = criar(r, ["exemplos/tira-pelos-1.png"], tmp_path / "v.mp4", musica="sem")
    i = subprocess.run([ffmpeg(), "-i", str(f)], capture_output=True, text=True).stderr
    assert "1080x1920" in i and "30 fps" in i and "aac" in i and re.search(r"yuv420p\(tv, bt709", i), i
