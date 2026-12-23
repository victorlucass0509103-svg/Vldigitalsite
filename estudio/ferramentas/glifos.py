"""Converte as fontes de fonts/ em contornos vetoriais para o texto 3D (src/dados/glifos.json).
Uso: python3 ferramentas/glifos.py   (precisa de fonttools, brotli, uharfbuzz e skia-pathops)"""
import io, json, pathlib
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.basePen import BasePen

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PESOS = {'inter-tight': 800, 'manrope': 800, 'anton': 400, 'space-grotesk': 700, 'fraunces': 700, 'orbitron': 800, 'michroma': 400,
         'unbounded': 700, 'syne': 800, 'cinzel': 700, 'playfair': 700, 'archivo-black': 400, 'jetbrains-mono': 700, 'pacifico': 400}
TEXTO = ''.join(map(chr, range(32, 127))) + 'ÀÁÂÃÄÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜàáâãäçèéêëìíîïñòóôõöùúûüºª°©®™€£¥×÷±«»·•…–—“”‘’¡¿'
PARES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,-!?'


class Caneta(BasePen):
    """Junta os contornos em números inteiros, na escala de 1000 unidades por eme."""
    def __init__(self, conj, esc):
        super().__init__(conj); self.esc = esc; self.contornos = []
    def p(self, *pts): return ' '.join(f'{round(x * self.esc)} {round(y * self.esc)}' for x, y in pts)
    def _moveTo(self, a): self.contornos.append({'d': ['M' + self.p(a)], 'pts': [a]})
    def _lineTo(self, a): self.contornos[-1]['d'].append('L' + self.p(a)); self.contornos[-1]['pts'].append(a)
    def _qCurveToOne(self, a, b): self.contornos[-1]['d'].append('Q' + self.p(a, b)); self.contornos[-1]['pts'] += [a, b]
    def _curveToOne(self, a, b, c): self.contornos[-1]['d'].append('C' + self.p(a, b, c)); self.contornos[-1]['pts'] += [a, b, c]
    def _closePath(self): pass
    def _endPath(self): pass


def area(p): return sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2
def dentro(q, p):
    r = False
    for i in range(len(p)):
        (x0, y0), (x1, y1) = p[i - 1], p[i]
        if (y0 > q[1]) != (y1 > q[1]) and q[0] < (x1 - x0) * (q[1] - y0) / (y1 - y0) + x0: r = not r
    return r


def agrupar(cs):
    """Contorno dentro de um número ímpar de outros é furo; os demais são partes cheias. Não depende do sentido do desenho,
    que em algumas fontes é invertido nos acentos."""
    cs = [c for c in cs if len(c['pts']) > 2 and abs(area(c['pts'])) > 1]
    pais = {id(c): [o for o in cs if o is not c and abs(area(o['pts'])) > abs(area(c['pts'])) and dentro(c['pts'][0], o['pts'])] for c in cs}
    grupos = [[c] for c in cs if len(pais[id(c)]) % 2 == 0]
    for c in cs:
        if len(pais[id(c)]) % 2 == 0: continue
        dono = min(pais[id(c)], key=lambda o: abs(area(o['pts'])))
        next(g for g in grupos if g[0] is dono).append(c)
    return [[''.join(c['d']) for c in g] for g in grupos]


saida = {}
for nome, peso in PESOS.items():
    f = TTFont(RAIZ / 'fonts' / f'{nome}.woff2')
    if 'fvar' in f:
        eixos = {a.axisTag: (peso if a.axisTag == 'wght' else a.defaultValue) for a in f['fvar'].axes}
        f = instancer.instantiateVariableFont(f, eixos)
    f.flavor = None
    try: removeOverlaps(f, ignoreErrors=True)
    except Exception as e: print(nome, 'sobreposicao:', e)
    b = io.BytesIO(); f.save(b)
    esc = 1000 / f['head'].unitsPerEm; mapa = f.getBestCmap(); conj = f.getGlyphSet(); g = {}; falta = ''
    for ch in TEXTO:
        n = mapa.get(ord(ch))
        if not n: falta += ch; continue
        c = Caneta(conj, esc); conj[n].draw(c)
        g[ch] = [round(conj[n].width * esc), agrupar(c.contornos)]
    fonte = hb.Font(hb.Face(b.getvalue())); k = {}
    def largura(s):
        buf = hb.Buffer(); buf.add_str(s); buf.guess_segment_properties(); hb.shape(fonte, buf, {'liga': False, 'calt': False, 'kern': True})
        return sum(p.x_advance for p in buf.glyph_positions) * esc
    for a in PARES:
        for z in PARES:
            if a in g and z in g:
                d = round(largura(a + z) - g[a][0] - g[z][0])
                if abs(d) >= 8: k[a + z] = d
    os2 = f['OS/2']
    alt = lambda ch, pad: round(max((q[1] for q in _pts(conj, mapa, ch)), default=pad / esc) * esc)
    def _pts(conj, mapa, ch):
        c = Caneta(conj, 1); conj[mapa[ord(ch)]].draw(c); return [q for x in c.contornos for q in x['pts']]
    saida[nome] = {'cap': alt('H', 700), 'x': alt('x', 500), 'g': g, 'k': k}
    print(f'{nome:15} {len(g)} glifos, {len(k)} pares, H={saida[nome]["cap"]}', f'| sem: {falta}' if falta else '')
arq = RAIZ / 'src/dados/glifos.json'
arq.write_text(json.dumps(saida, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
print(round(arq.stat().st_size / 1024), 'KB')
