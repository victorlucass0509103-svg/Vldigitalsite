"""Narração expressiva em português do Brasil (Chatterbox PT-BR, licença MIT).

Grava trechos inteiros da história, não frase a frase, para a entonação fluir.
Uso: python narrar_humano.py roteiros.json pasta pasta_modelo referencia.wav H1 H2 ...
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata
import zlib
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf
import torch

SR = 44100
BASE = 24000  # taxa do modelo
RITMO = 1.16  # leve aceleração, sem mudar o tom
# como escrever para sair certo na fala; a legenda não muda
ESCRITA = {"uêi": "uei", "Dárk Léb": "Dark Lab"}


def carrega(pasta):
    import chatterbox.mtl_tts as M
    from chatterbox.models.t3 import T3
    from chatterbox.models.t3.modules.t3_config import T3Config
    from safetensors.torch import load_file
    p = Path(pasta)
    ve = M.VoiceEncoder()
    ve.load_state_dict(torch.load(p / "ve.pt", map_location="cpu", weights_only=True))
    t3 = T3(T3Config.multilingual())
    t3.load_state_dict(load_file(p / "t3_pt_br.safetensors"))
    g = M.S3Gen()
    g.load_state_dict(load_file(p / "s3gen_v3.safetensors"), strict=False)
    tk = M.MTLTokenizer(str(p / "grapheme_mtl_merged_expanded_v1.json"))
    return M.ChatterboxMultilingualTTS(t3.eval(), g.eval(), ve.eval(), tk, "cpu")


def trechos(ps):
    """Junta planos em trechos de até ~210 letras, sem quebrar frase nem misturar climas."""
    out, atual = [], []
    for i, p in enumerate(ps):
        t = " ".join(ps[k]["texto"] for k in atual)
        curto = lambda k: len(ps[k]["texto"]) < 22
        if atual and p["tom"] != "surpresa" and ps[atual[-1]]["pausa"] >= 0.1:
            muda = p["tom"] == "duvida" or ps[atual[-1]]["tom"] in ("duvida", "surpresa")
            entrega = ps[atual[-1]]["texto"].startswith("Desconfiad")
            if entrega or (muda or len(t) + len(p["texto"]) > 210) and not curto(i):
                out.append(atual)
                atual = []
        atual.append(i)
    out.append(atual)
    # trecho muito longo faz a voz se perder no fim: divide perto do meio
    curtos = []
    for t in out:
        tam = [len(ps[i]["texto"]) for i in t]
        if sum(tam) > 205 and len(t) > 1:
            k = min(range(1, len(t)), key=lambda k: abs(sum(tam[:k]) - sum(tam) / 2))
            curtos += [t[:k], t[k:]]
        else:
            curtos.append(t)
    return curtos


def encurta(w, sr, maximo=0.3):
    """Limita silêncios longos demais, mantendo respiros."""
    iv = librosa.effects.split(w, top_db=38, frame_length=1024, hop_length=256)
    p, fim = [], None
    for a, b in iv:
        a, b = max(0, a - int(0.02 * sr)), min(len(w), b + int(0.05 * sr))
        if fim is not None:
            vao = w[fim:a]
            lim = int(maximo * sr)
            if len(vao) > lim:
                m = lim // 2
                vao = np.concatenate([vao[:m], vao[-m:]])
            p.append(vao)
        p.append(w[a if fim is None else max(a, fim):b])
        fim = b
    return np.concatenate(p)


def acelera(w, sr, r):
    c = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", f"rubberband=tempo={r}:formant=preserved:pitchq=quality,aresample={SR}",
                        "-f", "f32le", "-"], input=w.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(c.stdout, dtype=np.float32).copy()


limpa = lambda s: re.sub(r"[^a-z0-9 ]", "", unicodedata.normalize("NFD", s.lower().replace("-", " ")))


def acerto(asr, w, sr, texto):
    a = librosa.resample(w.astype(np.float32), orig_sr=sr, target_sr=16000)
    ouvido = " ".join(s.text for s in asr.transcribe(a, language="pt", condition_on_previous_text=False)[0])
    x, y = limpa(texto).replace(" ", ""), limpa(ouvido).replace(" ", "")
    igual = lambda p, q: difflib.SequenceMatcher(None, p, q, autojunk=False).ratio()
    nota = igual(x, y)
    if igual(x[-12:], y[-12:]) < 0.6:  # o final saiu trocado ou inventado
        nota -= 0.3
    if len(w) / sr > len(texto) / 7 + 3:  # fala esticada ou com sobra no fim
        nota -= 0.2
    return nota, ouvido


def main():
    from faster_whisper import WhisperModel
    rot, pasta, modelo, ref, *quais = sys.argv[1:]
    rot = json.load(open(rot))
    m = asr = None  # só carrega se houver trecho novo para gravar
    for h in quais:
        ps, partes, blocos, t = rot[h]["planos"], [], [], 0.0
        for n, idx in enumerate(trechos(ps)):
            texto = " ".join(ps[i]["texto"] for i in idx)
            dito = texto
            for a, b in ESCRITA.items():
                dito = dito.replace(a, b)
            tom = {ps[i]["tom"] for i in idx}
            emo = 0.95 if "surpresa" in tom else 0.8
            melhor = None
            guarda = Path(pasta, "trechos", f"{h}_{n}_{zlib.crc32(dito.encode()):x}.npz")
            feito = next(guarda.parent.glob(f"{h}_*_{zlib.crc32(dito.encode()):x}.npz"), None)
            if feito:  # trecho já aprovado: não grava de novo
                g = np.load(feito)
                melhor = (float(g["nota"]), g["w"], str(g["ouvido"]))
            for tent in range(0 if melhor else 4):
                if m is None:
                    m, asr = carrega(modelo), WhisperModel("small", compute_type="int8", cpu_threads=4)
                    original = m.t3.inference
                    m.t3.inference = lambda **k: original(**{**k, "max_new_tokens": limite})
                limite = int(25 * (len(texto) / 6.5 + 4))  # corta gravação que não termina
                torch.manual_seed(100 * n + 7 + tent)
                w = m.generate(dito, "pt", audio_prompt_path=ref, exaggeration=emo, cfg_weight=0.35, temperature=0.8)[0].numpy()
                nota, ouvido = acerto(asr, w, BASE, texto)
                if melhor is None or nota > melhor[0]:
                    melhor = (nota, w, ouvido)
                if nota >= 0.93:
                    break
            guarda.parent.mkdir(exist_ok=True)
            if melhor[0] < 0.88:
                print(h, n, "ATENCAO: nenhum take bom", flush=True)
            else:
                np.savez(guarda, nota=melhor[0], w=melhor[1], ouvido=melhor[2])
            w = acelera(encurta(melhor[1], BASE), BASE, RITMO)
            w *= 0.12 / (np.sqrt(np.mean(w[np.abs(w) > 0.02] ** 2)) + 1e-6)
            blocos.append({"planos": [idx[0], idx[-1]], "ini": t, "fim": t + len(w) / SR, "texto": texto})
            vao = np.zeros(int(SR * 0.17), np.float32)
            partes += [w, vao]
            t += (len(w) + len(vao)) / SR
            print(h, n, f"{melhor[0]:.2f}", f"{len(w) / SR:.1f}s", "|", melhor[2].strip(), flush=True)
        partes.append(np.zeros(int(SR * 0.5), np.float32))
        som = np.concatenate(partes)
        som *= 0.9 / np.abs(som).max()
        sf.write(f"{pasta}/{h}.wav", som, SR)
        json.dump({"blocos": blocos, "dur": len(som) / SR, "humana": True}, open(f"{pasta}/{h}.blocos.json", "w"), ensure_ascii=False)
        print(h, "PRONTO", round(len(som) / SR, 1), "s", flush=True)


if __name__ == "__main__":
    main()
