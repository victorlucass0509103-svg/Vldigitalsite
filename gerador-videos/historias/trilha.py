"""Trilha e efeitos sintetizados aqui, sem arquivos de terceiros."""
import numpy as np

SR = 48000
rng = np.random.default_rng(5)
t_ = lambda s: np.arange(int(SR * s)) / SR
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def corda(nota, dur=0.7, brilho=0.5, abafa=0.996):
    """Corda dedilhada (Karplus-Strong)."""
    n = int(SR / hz(nota))
    x = rng.uniform(-1, 1, n)
    k = max(1, int((1 - brilho) * 14))
    x = np.convolve(np.tile(x, 3), np.ones(k) / k, "same")[n:2 * n]
    voltas = int(dur * SR / n) + 1
    out = np.empty(voltas * n)
    for i in range(voltas):
        out[i * n:(i + 1) * n] = x
        x = abafa * 0.5 * (x + np.roll(x, 1))
    out = out[:int(dur * SR)]
    out[-400:] *= np.linspace(1, 0, 400)
    return out / (np.abs(out).max() + 1e-9)


def sininho(nota, dur=0.5):
    t = t_(dur)
    f = hz(nota)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 16)) * 0.7


def ruido(dur, a, b):
    r = rng.normal(size=int(SR * dur))
    return np.convolve(r, np.ones(a) / a, "same") - np.convolve(r, np.ones(b) / b, "same")


def _efeitos():
    e = {}
    t = t_(0.08); e["estalo"] = np.sin(2 * np.pi * (480 * t + 3000 * t**2)) * np.exp(-t * 48) * 0.6
    t = t_(0.32); e["papel"] = ruido(0.32, 7, 50) * np.sin(np.pi * t / 0.32) ** 2 * 0.9
    t = t_(0.35); e["impacto"] = (np.sin(2 * np.pi * (70 * t + 90 * (1 - np.exp(-t * 28)) / 28)) + 0.5 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30)) * np.exp(-t * 12) * 0.8
    t = t_(0.25); e["carimbo"] = np.sin(2 * np.pi * (85 * t + 60 * (1 - np.exp(-t * 40)) / 40)) * np.exp(-t * 20) + ruido(0.25, 3, 12) * np.exp(-t * 60) * 0.6
    t = t_(0.4); e["baque"] = np.sin(2 * np.pi * (55 * t + 80 * (1 - np.exp(-t * 22)) / 22)) * np.exp(-t * 11) + ruido(0.4, 12, 80) * np.exp(-t * 22)
    t = t_(1.8); e["sino"] = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) * g for f, d, g in [(1046, 2.4, 1), (1568, 3.2, 0.7), (2093, 4.2, 0.5), (3136, 6, 0.3)]) * 0.3
    x = np.zeros(int(SR * 0.16)); c1 = ruido(0.02, 2, 9) * np.exp(-t_(0.02) * 200); x[:len(c1)] += c1 * 1.4; x[int(SR * 0.09):int(SR * 0.09) + len(c1)] += c1; e["clique"] = x
    t = t_(0.7); g = np.sin(2 * np.pi * (300 * t + 500 * np.sin(2 * np.pi * 9 * t) / 60)) * np.exp(-t * 7) * 0.35; e["agua"] = ruido(0.7, 4, 40) * np.exp(-t * 6) * 0.9 + g
    t = t_(0.9); e["vento"] = ruido(0.9, 26, 120) * np.sin(np.pi * t / 0.9) ** 1.5 * 2.2
    x = np.zeros(int(SR * 1.6))
    for i in range(4):
        q = np.sin(2 * np.pi * (1900 if i % 2 else 2400) * t_(0.03)) * np.exp(-t_(0.03) * 160); a = int(i * 0.4 * SR); x[a:a + len(q)] += q * 0.5
    e["relogio"] = x
    x = np.zeros(int(SR * 1.3))
    for a, f in [(0, 784), (0.38, 622)]:
        q = sum(np.sin(2 * np.pi * f * h * t_(0.9)) * np.exp(-t_(0.9) * 4 * h) / h for h in (1, 2, 3)) * 0.35; i = int(a * SR); x[i:i + len(q)] += q
    e["campainha"] = x
    return e


EFEITOS = _efeitos()
VOL = {"estalo": 0.34, "papel": 0.3, "impacto": 0.42, "carimbo": 0.5, "baque": 0.5, "sino": 0.5, "clique": 0.4, "agua": 0.34, "vento": 0.34, "relogio": 0.4, "campainha": 0.4}


def soma(f, s, seg, v=1.0):
    i = int(seg * SR)
    if i < 0:
        s, i = s[-i:], 0
    n = min(len(s), len(f) - i)
    if n > 0:
        f[i:i + n] += s[:n] * v


def musica(dur, virada, passo=0, treino=False):
    """Pizzicato na ponta dos pés até a virada; depois ukulele, sininho e palmas."""
    f = np.zeros(int(SR * dur) + SR)
    b = 60 / (122 if treino else 112)
    cache = {}
    def cd(n, *a):
        return cache.setdefault((n, a), corda(n, *a))
    shaker = ruido(0.05, 2, 8) * np.exp(-t_(0.05) * 90) * 0.5
    bumbo = np.sin(2 * np.pi * (48 * t_(0.22) + 90 * (1 - np.exp(-t_(0.22) * 35)) / 35)) * np.exp(-t_(0.22) * 16)
    palma = ruido(0.12, 3, 20) * np.exp(-t_(0.12) * 40)
    menor = [(45, 57, 60, 64), (45, 57, 60, 64), (41, 57, 60, 65), (40, 56, 59, 64)]
    maior = [(48, 60, 64, 67), (43, 59, 62, 67), (45, 60, 64, 69), (41, 60, 65, 69)]
    melA = [[0, None, 7, None, 3, None, 2, None], [0, None, 3, 7, None, 8, 7, None], [5, None, 8, None, 5, 3, None, None], [4, None, 7, None, 11, None, None, None]]
    melB = [[12, None, 7, 9, None, 7, 4, None], [11, None, 7, None, 14, None, 11, None], [12, None, 9, 12, None, 16, 14, 12], [9, None, 12, None, 17, 16, 14, None]]
    n = int(virada / (4 * b))
    resto = virada - n * 4 * b  # o compasso alegre começa exatamente na descoberta
    comp = 0
    t = resto - 4 * b
    while t < dur:
        alegre = t >= virada - 0.05
        k = (comp + passo) % 4
        if not alegre:
            r, *ac = menor[k]
            for i, q in enumerate([r, ac[2] - 12, r + 7 if k < 3 else r + 8, ac[1] - 12]):
                soma(f, cd(q, 0.3, 0.35, 0.985), t + i * b, 0.55)
                soma(f, cd(ac[i % 3], 0.18, 0.55, 0.97), t + (i + 0.5) * b, 0.22)
            for i, q in enumerate(melA[k]):
                if q is not None and comp % 8 >= 2:
                    soma(f, cd(69 + q, 0.25, 0.6, 0.98), t + i * b / 2, 0.3)
            for i in range(4):
                soma(f, shaker, t + (i + 0.5) * b, 0.25)
        else:
            r, *ac = maior[(comp + passo) % 4]
            for i in range(4):
                soma(f, cd(r if i % 2 == 0 else r + 7, 0.4, 0.3, 0.99), t + i * b, 0.5)
                for j, q in enumerate(ac):
                    soma(f, cd(q + 0, 0.35, 0.7, 0.99), t + (i + 0.5) * b + j * 0.012, 0.2)
                    soma(f, cd(q + 0, 0.2, 0.7, 0.98), t + (i + 0.75) * b + (2 - j) * 0.01, 0.1)
                soma(f, shaker, t + i * b, 0.3)
                soma(f, shaker, t + (i + 0.5) * b, 0.45)
                soma(f, bumbo if i % 2 == 0 else palma, t + i * b, 0.5 if i % 2 == 0 else 0.35)
                if treino:  # bumbo em todos os tempos e baixo pulsante
                    soma(f, bumbo, t + i * b, 0.4)
                    soma(f, cd(r - 12, 0.22, 0.2, 0.985), t + (i + 0.5) * b, 0.5)
            for i, q in enumerate(melB[k]):
                if q is not None:
                    soma(f, sininho(72 + q), t + i * b / 2, 0.2)
        comp += 1
        t += 4 * b
    f = f[:int(SR * dur)]
    return f / (np.abs(f).max() + 1e-9)


def mixar(voz, sr_voz, eventos, virada, passo=0, vol=0.13, treino=False, humana=False):
    dur = len(voz) / sr_voz
    n = int(dur * SR)
    v = np.interp(np.arange(n) / SR, np.arange(len(voz)) / sr_voz, voz)
    # calor e compressão leve
    F = np.fft.rfft(v)
    fr = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / (1 + (70 / np.maximum(fr, 1)) ** 4) * (1 + 0.28 * np.exp(-((np.log2(np.maximum(fr, 1) / 170)) ** 2) / 0.5) + 0.2 * np.exp(-((np.log2(np.maximum(fr, 1) / 3200)) ** 2) / 0.4))
    v = np.fft.irfft(F * g, n)
    q = np.cumsum(np.concatenate([[0], v**2]))
    jan = int(SR * 0.03)
    p = np.arange(n)
    env = np.sqrt((q[np.minimum(p + jan, n)] - q[np.maximum(p - jan, 0)]) / (2 * jan) + 1e-9)
    v *= (np.maximum(env, 0.02) / 0.1) ** (-0.16 if humana else -0.3)
    if humana:  # leve ambiência de sala, para a voz não parecer colada por cima
        sala = np.zeros(int(SR * 0.16))
        for k in range(26):
            sala[int(SR * (0.006 + 0.15 * rng.random() ** 1.6))] += rng.choice([-1, 1]) * np.exp(-k / 9) * 0.05
        m2 = 1 << int(np.ceil(np.log2(n + len(sala))))
        v = v + np.fft.irfft(np.fft.rfft(v, m2) * np.fft.rfft(sala, m2), m2)[:n]
    v *= 0.8 / np.abs(v).max()
    fx = np.zeros(n)
    for nome, t in eventos:
        if 0 <= t < dur + 1:
            soma(fx, EFEITOS[nome], t, VOL[nome])
    m = musica(dur, virada, passo, treino)
    fala = np.minimum(1, env / 0.05)
    fala = np.convolve(fala[::480], np.ones(25) / 25, "same")
    m *= vol * (1.5 - 0.6 * np.interp(p, np.arange(len(fala)) * 480, fala))
    fim = int(SR * 0.5)
    m[-fim:] *= np.linspace(1, 0, fim)
    x = v + fx + m
    return (x * min(1, 0.95 / np.abs(x).max())).astype(np.float32)
