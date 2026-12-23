import io
import json

import pytest
from PIL import Image

from gerador.app import app


@pytest.fixture
def cli(tmp_path):
    app.config["PRODUTOS"] = tmp_path
    return app.test_client()


def foto():
    b = io.BytesIO()
    Image.new("RGB", (50, 80), "red").save(b, "JPEG")
    b.seek(0)
    return b


def cria(cli, nome="Copo Térmico"):
    return cli.post("/api/produtos", data={"nome": nome, "beneficios": "não vaza", "fotos": (foto(), "a.jpg")})


def test_fluxo_produto_e_roteiro(cli):
    s = cria(cli).json
    assert s["slug"] == "copo-termico" and len(s["fotos"]) == 1
    assert cria(cli).json["slug"] == "copo-termico-2"
    r = cli.post("/api/produtos/copo-termico/roteiros", json={"texto": open("exemplos/liquidificador.json").read()})
    assert len(r.json["roteiros"]) == 1
    pv = cli.post("/api/produtos/copo-termico/previa", json=r.json["roteiros"][0]).json
    assert pv["cenas"][-1]["fim"] > 15 and len(pv["focos"][0]) == 3


def test_erros_claros(cli):
    assert cli.post("/api/produtos", data={"nome": "x"}).status_code == 400
    r = cli.post("/api/produtos", data={"nome": "x", "beneficios": "y", "fotos": (io.BytesIO(b"nada"), "a.jpg")})
    assert r.status_code == 400 and "a.jpg" in r.json["erro"] and cli.get("/api/produtos").json["produtos"] == []
    cria(cli)
    r = cli.post("/api/produtos/copo-termico/roteiros", json={"texto": json.dumps({"cenas": [{"tipo": "zzz"}]})})
    assert r.status_code == 400 and "zzz" in r.json["erro"]


def test_so_atende_local(cli):
    assert cli.get("/", headers={"Host": "mal.com"}).status_code == 403
    assert cli.post("/api/produtos", headers={"Origin": "http://mal.com"}).status_code == 403
    assert cli.get("/api/produtos/..%2f..%2fx/pedido").status_code == 404
