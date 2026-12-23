"""Efeitos e música sintetizados aqui mesmo, sem arquivos de terceiros."""
import subprocess

import numpy as np

TAXA = 48000
_rng = np.random.default_rng(7)


def _t(s):
    return np.arange(int(TAXA * s)) / TAXA


def _estalo():
    t = _t(0.09)
    return np.sin(2 * np.pi * (420 * t + 2600 * t**2)) * np.exp(-t * 45) * 0.5


def _papel():
    t = _t(0.34)
    r = _rng.normal(size=len(t))
    r = np.convolve(r, np.ones(9) / 9, "same") - np.convolve(r, np.ones(60) / 60, "same")
    return r * np.sin(np.pi * t / t[-1]) ** 2 * 0.7


def _carimbo():
    t = _t(0.3)
    return np.sin(2 * np.pi * (60 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 16) * 0.95


def _sino():
    t = _t(0.9)
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(1318, 5), (1976, 6), (2637, 9)]) * 0.16


EFEITOS = {"estalo": _estalo(), "papel": _papel(), "carimbo": _carimbo(), "sino": _sino()}


def _somar(faixa, som, seg, vol=1.0):
    i = max(0, int(seg * TAXA))
    n = min(len(som), len(faixa) - i)
    if n > 0:
        faixa[i:i + n] += som[:n] * vol


def _trilha(dur):
    """Base leve em 104 bpm: marimba, baixo e percussão."""
    faixa = np.zeros(int(TAXA * dur) + 1)
    b = 60 / 104
    acordes = [(57, 60, 64, 67), (53, 57, 60, 64), (48, 55, 60, 64), (55, 59, 62, 67)]
    hz = lambda n: 440 * 2 ** ((n - 69) / 12)
    tb, tm, tk, th = _t(b * 0.9), _t(0.35), _t(0.2), _t(0.05)
    bumbo = np.sin(2 * np.pi * (45 * tk + 90 * (1 - np.exp(-tk * 35)) / 35)) * np.exp(-tk * 18)
    chiado = np.diff(_rng.normal(size=len(th) + 1)) * np.exp(-th * 90) * 0.12
    marimba = {n: (np.sin(2 * np.pi * hz(n) * tm) + 0.3 * np.sin(8 * np.pi * hz(n) * tm) * np.exp(-tm * 30)) * np.exp(-tm * 11)
               for a in acordes for n in {x + 12 for x in a}}
    padrao = [0, 2, 1, 3, 2, 1, 3, 2]
    for tempo in range(int(dur / b) + 1):
        ac = acordes[(tempo // 4) % 4]
        ini = tempo * b
        if tempo % 2 == 0:
            _somar(faixa, bumbo, ini, 0.8)
        f = hz(ac[0] - 12)
        _somar(faixa, np.sin(2 * np.pi * f * tb) * np.exp(-tb * 4), ini, 0.45)
        for m in range(2):
            _somar(faixa, marimba[ac[padrao[(tempo * 2 + m) % 8]] + 12], ini + m * b / 2, 0.35)
            _somar(faixa, chiado, ini + b / 4 + m * b / 2, 0.8)
    return faixa


def _ler(caminho, ffmpeg):
    r = subprocess.run([ffmpeg, "-v", "error", "-i", str(caminho), "-ac", "1", "-ar", str(TAXA), "-f", "f32le", "-"],
                       capture_output=True)
    if r.returncode or not r.stdout:
        raise ValueError("Não consegui ler o arquivo de música.")
    return np.frombuffer(r.stdout, dtype=np.float32).astype(float)


def mixar(voz, taxa_voz, cenas, musica=None, volume_musica=0.16, ffmpeg="ffmpeg"):
    """Junta voz, efeitos e música. Devolve mono float32 em 48 kHz, com pico até 0,95."""
    dur = len(voz) / taxa_voz
    n = int(dur * TAXA)
    v = np.interp(np.arange(n) / TAXA, np.arange(len(voz)) / taxa_voz, voz)
    v *= 0.8 / max(1e-6, np.abs(v).max())
    fx = np.zeros(n)
    for i, c in enumerate(cenas):
        if i:
            _somar(fx, EFEITOS["papel"], c["inicio"] - 0.15, 0.45)
        for f in c["falas"]:
            if "*" in f["texto"] or "#" in f["texto"]:
                _somar(fx, EFEITOS["estalo"], f["inicio"] + 0.05, 0.4)
        if c["tipo"] == "virada":
            _somar(fx, EFEITOS["carimbo"], c["inicio"] + (c["fim"] - c["inicio"]) * 0.4 + 0.1, 0.8)
        if c["tipo"] in ("carrinho", "festa"):
            _somar(fx, EFEITOS["sino"], c["inicio"] + 0.35, 0.6)
    if musica == "sem":
        base = np.zeros(n)
    elif musica:
        base = _ler(musica, ffmpeg)
        base = np.resize(base / max(1e-6, np.abs(base).max()), n)
    else:
        base = _trilha(dur)[:n]
        base /= max(1e-6, np.abs(base).max())
    # abaixa a música enquanto há voz
    soma = np.cumsum(np.concatenate([[0], np.abs(v)]))
    pos = np.arange(n)
    env = (soma[np.minimum(pos + 2400, n)] - soma[np.maximum(pos - 2400, 0)]) / 4800
    base = base * volume_musica * (1 - 0.45 * np.clip(env / 0.08, 0, 1))
    fade = min(n, TAXA // 2)
    base[-fade:] *= np.linspace(1, 0, fade)
    mix = v + fx + base
    return (mix * min(1, 0.95 / max(1e-6, np.abs(mix).max()))).astype(np.float32)
