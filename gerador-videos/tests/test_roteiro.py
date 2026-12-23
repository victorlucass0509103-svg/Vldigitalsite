import json

import pytest

from gerador.roteiro import CENAS, ErroRoteiro, avisos, extrair_json, montar_pedido, separar_fala, validar

BOM = {"nome": "a", "cenas": [{"tipo": "carrinho", "fundo": "sol", "falas": ["Toca no *carrinho*"]}]}


def test_le_json_com_texto_e_cercas():
    texto = "Claro! {aqui vai} [veja]:\n```json\n" + json.dumps({"roteiros": [BOM, BOM]}) + "\n```\nQuer mais?"
    assert len(extrair_json(texto)) == 2


@pytest.mark.parametrize("t", ["", "oi", "{\"a\": 1}", "{\"roteiros\": []}"])
def test_resposta_sem_roteiro(t):
    with pytest.raises(ErroRoteiro):
        extrair_json(t)


def test_fala_com_pronuncia_e_unidades():
    assert separar_fala("*3,5 cm* | três e meio") == ("*3,5 cm*", "três e meio")
    assert separar_fala("copo de *380 ml*")[1] == "copo de 380 mililitros"
    assert separar_fala("por R$ 49,90")[1] == "por 49 reais e 90"
    assert separar_fala("10 gatos")[1] == "10 gatos"


def test_validacao_aponta_erros():
    assert validar(BOM) == []
    assert "não existe" in validar({"cenas": [{"tipo": "xx", "falas": ["a"]}]})[0]
    assert "falta \"elenco\"" in validar({"cenas": [{"tipo": "personagens", "falas": ["a"]}]})[0]
    assert "vazia" in validar({"cenas": [{"tipo": "festa", "falas": ["**"]}]})[0]
    assert "longa" in validar({"cenas": [{"tipo": "festa", "falas": ["a" * 61]}]})[0]
    assert validar({"cenas": [{"tipo": "medidor", "de": 0, "para": 5, "rotulo": "x", "falas": ["a"]}]}) == []


def test_avisos():
    assert avisos(BOM) == []
    assert "cura" in avisos({"cenas": [{"tipo": "festa", "falas": ["cura tudo"]}]})[0]
    assert len(avisos({"cenas": [{"tipo": "carrinho", "falas": ["procura aí"]}]})) == 0


def test_pedido_cita_produto_e_todas_as_cenas():
    t = montar_pedido({"nome": "Copo X", "beneficios": "não vaza"})
    assert "Copo X" in t and "não vaza" in t and all(f"- {c}:" in t for c in CENAS)
