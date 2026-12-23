"""Roteiro + fotos -> MP4. Também funciona pela linha de comando."""
import argparse
import json
from pathlib import Path

from . import render, som, voz
from .roteiro import ErroRoteiro, validar


def criar(roteiro, fotos, destino, nome_voz="pf_dora", velocidade=1.15, musica=None, progresso=lambda etapa, p: None):
    erros = validar(roteiro)
    if erros:
        raise ErroRoteiro("\n".join(erros))
    if not fotos:
        raise ErroRoteiro("Adicione pelo menos uma foto do produto.")
    mono, cenas = voz.narrar(roteiro["cenas"], nome_voz, velocidade, progresso=lambda p: progresso("Gravando a voz", p))
    progresso("Mixando o som", 0)
    audio = som.mixar(mono, voz.TAXA, cenas, musica, ffmpeg=render.ffmpeg())
    projeto = {"cenas": cenas, "fotos": [render.foto_url(f) for f in fotos], "focos": [render.focos(f) for f in fotos]}
    Path(destino).parent.mkdir(parents=True, exist_ok=True)
    return render.renderizar(projeto, audio, destino, lambda p: progresso("Desenhando os quadros", p))


if __name__ == "__main__":
    a = argparse.ArgumentParser(description="Gera um vídeo a partir de um roteiro JSON.")
    a.add_argument("roteiro", type=Path)
    a.add_argument("--fotos", nargs="+", required=True)
    a.add_argument("--saida", default="video.mp4")
    a.add_argument("--voz", default="pf_dora", choices=list(voz.VOZES))
    a.add_argument("--velocidade", type=float, default=1.15)
    a.add_argument("--musica", help='arquivo de áudio ou "sem"')
    o = a.parse_args()
    criar(json.loads(o.roteiro.read_text(encoding="utf-8")), o.fotos, o.saida, o.voz, o.velocidade, o.musica,
          lambda e, p: print(f"\r{e}: {p:.0%}   ", end="", flush=True))
    print(f"\nPronto: {o.saida}")
