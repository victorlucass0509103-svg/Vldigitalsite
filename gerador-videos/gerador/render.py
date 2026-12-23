"""Transforma um projeto (cenas com tempos + fotos) em MP4."""
import base64
import multiprocessing as mp
import os
import subprocess
import tempfile
from pathlib import Path

from .som import TAXA as TAXA_SOM

PALCO = Path(__file__).parent.parent / "palco" / "palco.html"
QPS = 30


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def foto_url(caminho):
    """Reduz a foto e devolve como data URL."""
    import io
    from PIL import Image, ImageOps
    with Image.open(caminho) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
        im.thumbnail((1400, 1400))
        buf = io.BytesIO()
        im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def focos(caminho, n=3):
    """Acha n pontos da foto que têm produto, em % de um quadro quadrado, para a lupa não mostrar fundo vazio."""
    import numpy as np
    from PIL import Image, ImageFilter, ImageOps
    with Image.open(caminho) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
        fundo = Image.new("RGBA", im.size, "white")
        fundo.alpha_composite(im)
        q = ImageOps.pad(fundo.convert("RGB"), (100, 100), color="white")
    a = np.asarray(q, dtype=float)
    dif = np.clip((255 - a).max(axis=2) * 3, 0, 255).astype("uint8")
    peso = np.asarray(Image.fromarray(dif).filter(ImageFilter.BoxBlur(9)), dtype=float)
    detalhe = np.asarray(q.convert("L").filter(ImageFilter.FIND_EDGES).filter(ImageFilter.BoxBlur(9)), dtype=float)
    nota = peso / 255 + detalhe / max(1, detalhe[15:85, 15:85].max()) * 0.6
    y, x = np.mgrid[0:100, 0:100]
    nota[(x < 20) | (x > 80) | (y < 20) | (y > 80)] = -1
    pontos = []
    for _ in range(n):
        j, i = np.unravel_index(nota.argmax(), nota.shape)
        pontos.append([int(i), int(j)])
        nota = nota - 1.2 * np.exp(-((x - i) ** 2 + (y - j) ** 2) / (2 * 14**2))
    return pontos


def navegador(p):
    alvo = os.environ.get("CHROMIUM_PATH") or "/opt/pw-browsers/chromium"
    return p.chromium.launch(**({"executable_path": alvo} if os.path.exists(alvo) else {}))


def abrir_palco(nav, projeto):
    pg = nav.new_page(viewport={"width": 1080, "height": 1920})
    pg.goto(PALCO.as_uri())
    pg.evaluate("p => montar(p)", projeto)
    return pg


def _trecho(args):
    projeto, ini, fim, destino, fila = args
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = navegador(p)
        pg = abrir_palco(nav, projeto)
        enc = subprocess.Popen(
            [ffmpeg(), "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", str(QPS), "-i", "-",
             "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast",
             "-crf", "18", "-threads", "2", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", destino],
            stdin=subprocess.PIPE)
        for q in range(ini, fim):
            pg.evaluate("t => buscar(t)", q / QPS)
            enc.stdin.write(pg.screenshot(type="jpeg", quality=93))
            if (q - ini) % 15 == 0:
                fila.put(15)
        enc.stdin.close()
        if enc.wait():
            raise RuntimeError("O ffmpeg falhou ao gravar um trecho.")
        nav.close()


def renderizar(projeto, audio, destino, progresso=lambda p: None, processos=None):
    """projeto = {cenas, fotos}; audio = mono float32 em TAXA_SOM."""
    total = round(projeto["cenas"][-1]["fim"] * QPS)
    n = processos or max(1, min(4, os.cpu_count() or 1))
    cortes = [round(i * total / n) for i in range(n + 1)]
    ctx = mp.get_context("spawn")
    with tempfile.TemporaryDirectory() as tmp, ctx.Manager() as man, ctx.Pool(n) as pool:
        fila = man.Queue()
        partes = [f"{tmp}/{i}.mp4" for i in range(n)]
        r = pool.map_async(_trecho, [(projeto, cortes[i], cortes[i + 1], partes[i], fila) for i in range(n)], chunksize=1)
        feitos = 0
        while not r.ready():
            r.wait(0.5)
            while not fila.empty():
                feitos += fila.get()
            progresso(min(0.99, feitos / total))
        r.get()
        Path(tmp, "lista.txt").write_text("".join(f"file '{i}.mp4'\n" for i in range(n)))
        Path(tmp, "som.f32").write_bytes(audio.tobytes())
        subprocess.run(
            [ffmpeg(), "-y", "-v", "error", "-f", "concat", "-i", f"{tmp}/lista.txt",
             "-f", "f32le", "-ar", str(TAXA_SOM), "-ac", "1", "-i", f"{tmp}/som.f32", "-map", "0:v", "-map", "1:a",
             "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k",
             "-t", f"{total / QPS:.3f}", "-movflags", "+faststart", str(destino)], check=True)
    progresso(1)
    return destino
