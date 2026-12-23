"""Acrescenta um respiro depois de certos planos. Uso: python esticar.py roteiros.json pasta H1 ..."""
import json
import sys

import numpy as np
import soundfile as sf

rot, pasta, *quais = sys.argv[1:]
rot = json.load(open(rot))
for h in quais:
    b = json.load(open(f"{pasta}/{h}.blocos.json"))
    if b.get("esticado"):
        continue
    w, sr = sf.read(f"{pasta}/{h}.wav")
    ps = rot[h]["planos"]
    vit = next(i for i in range(len(ps) - 1, 0, -1) if ps[i].get("vitrine"))
    sobra = max(0.35, min(1.1, 83.4 - len(w) / sr))
    for i, x in enumerate(b["blocos"]):
        if x["planos"][1] == vit:
            corte = int((x["fim"] + 0.05) * sr)
            w = np.concatenate([w[:corte], np.zeros(int(sobra * sr)), w[corte:]])
            for y in b["blocos"][i + 1:]:
                y["ini"] += sobra
                y["fim"] += sobra
    b.update(dur=len(w) / sr, esticado=round(sobra, 2))
    sf.write(f"{pasta}/{h}.wav", w, sr)
    json.dump(b, open(f"{pasta}/{h}.blocos.json", "w"), ensure_ascii=False)
    print(h, "respiro de", round(sobra, 2), "s, total", round(len(w) / sr, 1))
