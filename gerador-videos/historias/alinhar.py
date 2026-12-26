"""Descobre o tempo exato de cada palavra (alinhamento forçado). Uso: python alinhar.py roteiros.json pasta pasta_modelo H1 ..."""
import json
import re
import sys

import librosa
import numpy as np
import torch
import torchaudio.functional as AF
from transformers import Wav2Vec2ForCTC

FALADO = {"tiktok": "tic toc", "shop": "chopp", "usb": "u esse be", "link": "linque", "whey": "uei", "lab": "leb", "pix": "pics", "kit": "quite"}


def main():
    rot, pasta, modelo, *quais = sys.argv[1:]
    rot = json.load(open(rot))
    voc = json.load(open(f"{modelo}/vocab.json"))
    m = Wav2Vec2ForCTC.from_pretrained(modelo).eval()
    barra = voc["|"]
    for h in quais:
        ps = rot[h]["planos"]
        info = json.load(open(f"{pasta}/{h}.blocos.json"))
        audio, _ = librosa.load(f"{pasta}/{h}.wav", sr=16000)
        tempos, notas = [None] * len(ps), []
        for b in info["blocos"]:
            i0, i1 = b["planos"]
            ini = max(0, b["ini"] - 0.05)
            a = audio[int(ini * 16000):int((b["fim"] + 0.05) * 16000)]
            a = (a - a.mean()) / (a.std() + 1e-7)
            with torch.no_grad():
                lp = torch.log_softmax(m(torch.tensor(a)[None]).logits, -1)
            passo = len(a) / 16000 / lp.shape[1]
            alvo, dono, n = [], [], 0
            donos = []
            for i in range(i0, i1 + 1):
                for j, w in enumerate(ps[i].get("tokens") or ps[i]["texto"].split()):
                    k = re.sub(r"[^\w' -]", "", w.lower())
                    k = FALADO.get(k, k).replace("-", " ")
                    for ch in k:
                        c = barra if ch == " " else voc.get(ch)
                        if c is not None:
                            alvo.append(c)
                            dono.append(len(donos))
                    alvo.append(barra)
                    dono.append(-1)
                    donos.append((i, j))
            alvo, dono = alvo[:-1], dono[:-1]
            al, sc = AF.forced_align(lp, torch.tensor([alvo]), blank=0)
            sp = AF.merge_tokens(al[0], sc[0].exp())
            lim = {}
            for s, d in zip(sp, dono):
                if d >= 0:
                    x = lim.setdefault(d, [s.start, s.end, []])
                    x[1] = s.end
                    x[2].append(s.score)
            for d, (i, j) in enumerate(donos):
                s, e, nota = lim[d]
                tempos[i] = tempos[i] or []
                tempos[i].append({"ini": round(ini + s * passo, 3), "fim": round(ini + e * passo, 3)})
                notas.append((float(np.mean(nota)), (ps[i].get("tokens") or ps[i]["texto"].split())[j], round(ini + s * passo, 1)))
        planos = []
        for i, t in enumerate(tempos):
            planos.append({"ini": 0 if i == 0 else round(t[0]["ini"] - 0.06, 3), "fim": info["dur"] if i == len(ps) - 1 else 0, "palavras": t})
        for i in range(len(ps) - 1):
            planos[i]["fim"] = planos[i + 1]["ini"]
        json.dump({"tempos": planos, "dur": info["dur"], "humana": info.get("humana", False)}, open(f"{pasta}/{h}.json", "w"))
        ruins = [f"{w}@{t}({n:.2f})" for n, w, t in notas if n < 0.35]
        print(h, "alinhada, confiança média", round(np.mean([n for n, _, _ in notas]), 2), "fracas:", " ".join(ruins), flush=True)


main()
