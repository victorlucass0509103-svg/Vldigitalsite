"""Confere todas as cenas no navegador: área livre do TikTok, texto literal e repetibilidade."""
import pytest
from playwright.sync_api import sync_playwright

from gerador.render import abrir_palco, foto_url, focos, navegador
from gerador.roteiro import CENAS, validar

FOTO = "exemplos/liquidificador-1.png"
MAU = "<b>&\"x\"</b>"
P = {"humor": "feliz", "braco": "alto", "emblema": "coracao"}
DADOS = {
    "personagens": {"elenco": [P, P, P], "etiqueta": "Etiqueta de trinta letras aqui"},
    "conversa": {"balao": "Extraordinariamente difícil né", "icone": "pata"},
    "virada": {"titulo": "Desentupimento demorado", "carimbo": "CANCELADISSI"},
    "produto": {"etiqueta": "Etiqueta de trinta letras aqui", "foto": 9},
    "mistura": {"a": {"texto": "Extraordinário", "cor": "#ffd23e"}, "b": {"texto": "Azul-petróleo"}, "resultado": {"texto": "Extraordinariamente fácil mesmo", "icone": "dente"}},
    "detalhes": {"pontos": ["Dezoito letras aqui", "Dois", "Três"]},
    "medidor": {"de": 0, "para": 12500.5, "unidade": "centímetros", "rotulo": "Rótulo", "icone": "inexistente"},
    "comparacao": {"ruim": {"titulo": "Desconfortavelmente"}, "bom": {"titulo": "Um título bom e longo aqui"}},
    "opcoes": {"titulo": "Escolha a sua combinação favorita", "itens": ["Azul-petróleo", "Extraordinário", "M", "G"]},
    "beneficios": {"itens": [{"icone": "gota", "texto": "Extraordinariamente resistente"}] * 4},
    "objecao": {"pergunta": "Extraordinariamente difícil né?", "resposta": "Extraordinariamente fácil mesmo"},
    "festa": {"etiqueta": "Etiqueta de trinta letras aqui"},
    "carrinho": {"itens": ["Azul-petróleo", "Vermelho-cereja", "Verde", "Rosa"]},
}
FALAS = ["Extraordinariamente *desproporcionalmente* inconstitucional", f"*{MAU}*", "fim."]


@pytest.fixture(scope="module")
def pg():
    cenas, t = [], 0
    for tipo in CENAS:
        c = {"tipo": tipo, "fundo": "sol", **DADOS[tipo]}
        assert validar({"cenas": [{**c, "falas": FALAS}]}) == []
        cenas.append({**c, "inicio": t, "fim": t + 3, "falas": [{"texto": f, "inicio": t + i, "fim": t + i + 1} for i, f in enumerate(FALAS)]})
        t += 3
    with sync_playwright() as p:
        nav = navegador(p)
        erros = []
        g = abrir_palco(nav, {"cenas": cenas, "fotos": [foto_url(FOTO)], "focos": [focos(FOTO)]})
        g.on("pageerror", lambda e: erros.append(str(e)))
        yield g
        nav.close()
        assert not erros


MEDE = """() => { const fora = [], cena = document.querySelectorAll('.cena.ativa');
 for (const c of cena) for (const e of c.querySelectorAll('.titulo,.pilula,.tira')) {
  if (getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).opacity === '0') continue;
  const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect();
  if (b.left >= 1080 || b.right <= 0) continue;
  if (b.width && (b.left < 60 || b.right > 1020 || b.top < 150 || b.bottom > 1500)) fora.push([e.textContent, b.left|0, b.right|0, b.top|0, b.bottom|0]);
  const cx = e.closest('.papel'); if (cx) { const q = cx.getBoundingClientRect(); if (!e.style.border && (b.left < q.left - 2 || b.right > q.right + 2 || b.top < q.top - 2 || b.bottom > q.bottom + 2)) fora.push(['vaza', e.textContent, b.left|0, b.right|0, q.left|0, q.right|0]); }
 } return fora }"""


@pytest.mark.parametrize("n,tipo", list(enumerate(CENAS)))
def test_textos_na_area_livre(pg, n, tipo):
    for t in (0.75, 1.75) + (() if tipo == "virada" else (2.6,)):
        pg.evaluate("t => buscar(t)", n * 3 + t)
        assert pg.evaluate(MEDE) == [], tipo


def test_texto_aparece_literal(pg):
    pg.evaluate("buscar(1.5)")
    assert pg.evaluate("document.querySelector('.legenda.ativa').textContent") == MAU


def test_mesmo_instante_mesma_imagem(pg):
    pg.evaluate("buscar(16.4)")
    a = pg.screenshot()
    pg.evaluate("buscar(30)")
    pg.evaluate("buscar(16.4)")
    assert pg.screenshot() == a
