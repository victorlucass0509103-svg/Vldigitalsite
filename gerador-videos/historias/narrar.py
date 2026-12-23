"""Grava a narração de cada história. Uso: python narrar.py roteiros.json pasta H1 H2 ..."""
import copy
import json
import re
import sys

import numpy as np
import parselmouth
import soundfile as sf
from parselmouth.praat import call
from supertonic import TTS

SR = 44100
ALVO = 83.0
RET = 0.32  # pausa nas reticências


def mistura(a, b, w):
    o = copy.copy(a)
    for k in vars(a):
        setattr(o, k, (getattr(a, k) * (1 - w) + getattr(b, k) * w).astype(np.float32))
    return o


def apara(w):
    env = np.convolve(np.abs(w), np.ones(441) / 441, "same")
    f = np.flatnonzero(env > 0.006)
    w = w[max(0, f[0] - 500):min(len(w), f[-1] + 1500)].copy()
    w[:200] *= np.linspace(0, 1, 200)
    w[-800:] *= np.linspace(1, 0, 800)
    return w


def entoa(w, semitons, faixa, ganho):
    s = parselmouth.Sound(w.astype(float), SR)
    m = call(s.to_pitch(pitch_floor=60.0, pitch_ceiling=350.0), "Get quantile", 0, 0, 0.5, "Hertz")
    s = call(s, "Change gender", 60, 350, 1.0, m * 2 ** (semitons / 12), faixa, 1.0)
    return s.values[0].astype(np.float32) * ganho


def fala(tts, voz, texto, vel, semente):
    np.random.seed(semente)
    w, _ = tts.synthesize(texto, voz, total_steps=14, speed=vel, lang="pt")
    w = np.asarray(w).squeeze()
    if tts.sample_rate != SR:
        n = int(len(w) * SR / tts.sample_rate)
        w = np.interp(np.arange(n) * tts.sample_rate / SR, np.arange(len(w)), w).astype(np.float32)
    return apara(w)


def grava(tts, voz, planos, vel, semente=11):
    sai, t, marcas = [], 0.0, []
    i = 0
    while i < len(planos):
        # frase cortada em dois planos é gravada de uma vez, para manter a entonação
        j = i
        while planos[j]["pausa"] < 0.1 and j + 1 < len(planos):
            j += 1
        bloco, tom = planos[i:j + 1], planos[i]["tom"]
        texto = " ".join(p["texto"] for p in bloco)
        ini = t
        pedacos = [x.strip() for x in re.split(r"(?<=\.\.\.)\s+", texto)]
        if tom == "duvida":  # "Pensava:" sai normal; o pensamento desce o tom
            m = re.match(r"(.*?pens\w+:)\s*(.*)", texto, re.I)
            pedacos = [m[1], m[2]]
        for n, x in enumerate(pedacos):
            w = fala(tts, voz, x, vel * (0.96 if tom == "duvida" and n else 1), semente + i)
            if tom == "duvida" and n:
                w = entoa(w, -1.3, 1.12, 0.9)
            elif tom == "surpresa" and n:
                w = entoa(w, 1.6, 1.3, 1.05)
            if n:
                g = np.zeros(int(SR * (0.14 if tom == "duvida" else 0.5 if tom == "surpresa" else RET)), np.float32)
                sai.append(g)
                t += len(g) / SR
            sai.append(w)
            t += len(w) / SR
        marcas.append({"planos": [i, j], "ini": ini, "fim": t, "texto": texto})
        g = np.zeros(int(SR * bloco[-1]["pausa"]), np.float32)
        sai.append(g)
        t += len(g) / SR
        i = j + 1
    sai.append(np.zeros(int(SR * 0.55), np.float32))
    return np.concatenate(sai), marcas


if __name__ == "__main__":
    rot, pasta, *quais = sys.argv[1:]
    rot = json.load(open(rot))
    tts = TTS()
    voz = mistura(tts.get_voice_style("M5"), tts.get_voice_style("M4"), 0.35)
    for h in quais:
        ps, vel = rot[h]["planos"], 1.0
        w, m = grava(tts, voz, ps, vel)
        d = len(w) / SR
        if abs(d - ALVO) > 2.5:
            pausas = sum(p["pausa"] for p in ps) + 1.5
            vel = min(1.28, max(0.94, vel * (d - pausas) / (ALVO - pausas)))
            w, m = grava(tts, voz, ps, vel)
        sf.write(f"{pasta}/{h}.wav", w, SR)
        json.dump({"blocos": m, "vel": vel, "dur": len(w) / SR}, open(f"{pasta}/{h}.blocos.json", "w"), ensure_ascii=False)
        print(h, "velocidade", round(vel, 3), "duração", round(len(w) / SR, 1), flush=True)
