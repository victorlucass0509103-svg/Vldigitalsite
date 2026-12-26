"""Desenha os quadros em paralelo e monta o MP4. Uso: python render.py pasta_voz saida H1 H2 ..."""
import base64
import json
import multiprocessing as mp
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import numpy as np
import soundfile as sf

AQUI = Path(__file__).parent
QPS = 30


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def abrir(p, nome, tempos):
    alvo = os.environ.get("CHROMIUM_PATH") or "/opt/pw-browsers/chromium"
    nav = p.chromium.launch(**({"executable_path": alvo} if os.path.exists(alvo) else {}))
    pg = nav.new_page(viewport={"width": 1080, "height": 1920})
    erros = []
    pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.on("console", lambda m: erros.append(m.text) if "ERRO" in m.text else None)
    pg.goto((AQUI / "palco.html").as_uri())
    pg.evaluate("f => inicia(f)", {f.stem: "data:image/png;base64," + base64.b64encode(f.read_bytes()).decode() for f in (AQUI / "arte").glob("*.png")})
    info = pg.evaluate("([n, t]) => prepara(n, t)", [nome, tempos])
    return nav, pg, info, erros


def trecho(a):
    nome, tempos, ini, fim, destino = a
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav, pg, _, erros = abrir(p, nome, tempos)
        enc = subprocess.Popen([ffmpeg(), "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(QPS), "-i", "-",
                                "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
                                "-threads", "1", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", destino], stdin=subprocess.PIPE)
        for q in range(ini, fim):
            enc.stdin.write(base64.b64decode(pg.evaluate("t => pega(t)", q / QPS)))
        enc.stdin.close()
        if enc.wait():
            raise RuntimeError("ffmpeg falhou")
        nav.close()
        if erros:
            raise RuntimeError(f"{nome}: {erros[:3]}")


def renderizar(nome, pasta, saida, pool, n):
    from playwright.sync_api import sync_playwright
    from trilha import mixar
    t0 = time.time()
    dados = json.loads(Path(pasta, f"{nome}.json").read_text())
    with sync_playwright() as p:
        nav, _, info, erros = abrir(p, nome, dados["tempos"])
        nav.close()
    if erros:
        raise RuntimeError(f"{nome}: {erros[:3]}")
    voz, sr = sf.read(Path(pasta, f"{nome}.wav"))
    som = mixar(voz, sr, [(e, t) for e, t in info["eventos"]], info["surpresa"], passo=int(nome[1]) - 1, treino=nome[0] == "C", humana=dados.get("humana", False))
    total = round(info["dur"] * QPS)
    with tempfile.TemporaryDirectory() as tmp:
        c = [round(i * total / n) for i in range(n + 1)]
        pool.map(trecho, [(nome, dados["tempos"], c[i], c[i + 1], f"{tmp}/{i}.mp4") for i in range(n)], chunksize=1)
        Path(tmp, "l.txt").write_text("".join(f"file '{i}.mp4'\n" for i in range(n)))
        Path(tmp, "s.f32").write_bytes(som.tobytes())
        subprocess.run([ffmpeg(), "-y", "-v", "error", "-f", "concat", "-i", f"{tmp}/l.txt", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", f"{tmp}/s.f32",
                        "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k",
                        "-t", f"{total / QPS:.3f}", "-movflags", "+faststart", str(Path(saida, f"{nome}.mp4"))], check=True)
    print(nome, f"{total / QPS:.1f} s de vídeo em {time.time() - t0:.0f} s", flush=True)


if __name__ == "__main__":
    pasta, saida, *nomes = sys.argv[1:]
    sys.path.insert(0, str(AQUI))
    n = min(4, os.cpu_count() or 1)
    Path(saida).mkdir(parents=True, exist_ok=True)
    with mp.get_context("spawn").Pool(n) as pool:
        for nome in nomes:
            renderizar(nome, pasta, saida, pool, n)
