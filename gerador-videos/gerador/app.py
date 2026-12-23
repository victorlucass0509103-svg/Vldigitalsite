"""Painel local. Só atende este computador."""
import json
import re
import threading
import time
import unicodedata
import uuid
import webbrowser
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory
from PIL import Image, UnidentifiedImageError

from . import criar, render
from .roteiro import ErroRoteiro, avisos, extrair_json, montar_pedido, separar_fala, validar
from .voz import VOZES

RAIZ = Path(__file__).parent.parent
PORTA = 5174
app = Flask(__name__, static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=60 * 2**20, PRODUTOS=RAIZ / "produtos")
trabalhos = {}
_vez = threading.Lock()  # um vídeo por vez: a geração já usa todos os núcleos


@app.before_request
def so_local():
    if request.host.split(":")[0] not in ("127.0.0.1", "localhost"):
        abort(403)
    origem = request.headers.get("Origin")
    if origem and origem != f"http://{request.host}":
        abort(403)


@app.errorhandler(ErroRoteiro)
def erro_roteiro(e):
    return jsonify(erro=str(e)), 400


def pasta(slug):
    p = app.config["PRODUTOS"] / slug
    if not re.fullmatch(r"[a-z0-9-]+", slug) or not (p / "produto.json").exists():
        abort(404)
    return p


def ler(p):
    return json.loads((p / "produto.json").read_text(encoding="utf-8"))


def gravar(p, dados):
    p.mkdir(parents=True, exist_ok=True)
    tmp = p / "produto.tmp"
    tmp.write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(p / "produto.json")


def fotos(p):
    return sorted((p / "fotos").glob("*.png"))


def resumo(slug):
    p = pasta(slug)
    return {**ler(p), "slug": slug, "fotos": [f.name for f in fotos(p)],
            "videos": [v.name for v in sorted((p / "videos").glob("*.mp4"), reverse=True)]}


@app.get("/")
def inicio():
    return send_from_directory(RAIZ / "painel", "index.html")


@app.get("/palco/<path:arq>")
def palco(arq):
    return send_from_directory(RAIZ / "palco", arq)


@app.get("/api/produtos")
def listar():
    base = app.config["PRODUTOS"]
    ps = [resumo(d.parent.name) for d in base.glob("*/produto.json")] if base.exists() else []
    return jsonify(produtos=sorted(ps, key=lambda p: p["nome"].lower()), vozes=VOZES)


@app.post("/api/produtos")
def salvar():
    f = request.form
    nome = f.get("nome", "").strip()
    if not nome or not f.get("beneficios", "").strip():
        raise ErroRoteiro("Preencha o nome e os benefícios do produto.")
    slug = f.get("slug")
    if slug:
        p = pasta(slug)
        dados = ler(p)
    else:
        base = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", nome.lower()).encode("ascii", "ignore").decode()).strip("-")[:50] or "produto"
        slug, n = base, 2
        while (app.config["PRODUTOS"] / slug).exists():
            slug, n = f"{base}-{n}", n + 1
        p, dados = app.config["PRODUTOS"] / slug, {"roteiros": []}
    # confere todas as fotos antes de gravar qualquer coisa
    novas = []
    for arq in request.files.getlist("fotos"):
        if not arq.filename:
            continue
        try:
            im = Image.open(arq.stream)
            im.load()
            novas.append(im)
        except (UnidentifiedImageError, OSError):
            raise ErroRoteiro(f"Não consegui abrir a foto \"{arq.filename}\". Use JPG, PNG ou WebP.")
    dados.update({c: f.get(c, "").strip() for c in ("nome", "publico", "beneficios", "variacoes", "objecao", "tom")})
    gravar(p, dados)
    (p / "fotos").mkdir(exist_ok=True)
    from PIL import ImageOps
    for i, im in enumerate(novas):
        im = ImageOps.exif_transpose(im).convert("RGBA")
        im.thumbnail((1400, 1400))
        im.save(p / "fotos" / f"{time.time_ns()}-{i}.png")
    return jsonify(resumo(slug))


@app.delete("/api/produtos/<slug>/fotos/<nome>")
def apagar_foto(slug, nome):
    for f in fotos(pasta(slug)):
        if f.name == nome:
            f.unlink()
    return jsonify(resumo(slug))


@app.get("/api/produtos/<slug>/pedido")
def pedido(slug):
    return jsonify(texto=montar_pedido(ler(pasta(slug))))


@app.post("/api/produtos/<slug>/roteiros")
def colar(slug):
    p = pasta(slug)
    novos = extrair_json(request.json.get("texto", ""))
    erros = [f"{r.get('nome', f'Roteiro {i}')}: {e}" for i, r in enumerate(novos, 1) for e in validar(r)]
    if erros:
        raise ErroRoteiro("A resposta precisa de ajustes. Peça ao Claude para corrigir:\n" + "\n".join(erros))
    dados = ler(p)
    dados["roteiros"] += novos
    gravar(p, dados)
    return jsonify(resumo(slug))


@app.put("/api/produtos/<slug>/roteiros/<int:i>")
def editar(slug, i):
    p = pasta(slug)
    dados = ler(p)
    if i >= len(dados["roteiros"]):
        abort(404)
    erros = validar(request.json)
    if erros:
        raise ErroRoteiro("\n".join(erros))
    dados["roteiros"][i] = request.json
    gravar(p, dados)
    return jsonify(avisos=avisos(request.json))


@app.post("/api/produtos/<slug>/previa")
def previa(slug):
    """Projeto com tempos estimados, para ver no navegador sem gerar voz."""
    p = pasta(slug)
    erros = validar(request.json)
    if erros:
        raise ErroRoteiro("\n".join(erros))
    t, cenas = 0.0, []
    for c in request.json["cenas"]:
        ini, falas = t, []
        for f in c["falas"]:
            texto, voz = separar_fala(f)
            d = 0.25 + len(voz) * 0.052
            falas.append({"texto": texto, "inicio": t, "fim": t + d})
            t += d
        cenas.append({**c, "falas": falas, "inicio": ini, "fim": t})
    fs = fotos(p)
    return jsonify(cenas=cenas, fotos=[f"/arquivos/{slug}/fotos/{f.name}" for f in fs], focos=[render.focos(f) for f in fs],
                   avisos=avisos(request.json))


@app.post("/api/produtos/<slug>/gerar")
def gerar(slug):
    p, d = pasta(slug), request.json
    rot, fs = d["roteiro"], fotos(p)
    erros = validar(rot)
    if erros:
        raise ErroRoteiro("\n".join(erros))
    if not fs:
        raise ErroRoteiro("Adicione pelo menos uma foto do produto.")
    if d.get("voz") not in VOZES:
        raise ErroRoteiro("Escolha uma voz.")
    velocidade = min(1.4, max(0.8, float(d.get("velocidade", 1.15))))
    nome = time.strftime("%Y%m%d-%H%M%S") + ".mp4"
    tid = uuid.uuid4().hex
    trab = trabalhos[tid] = {"etapa": "Na fila", "progresso": 0, "video": None, "erro": None}

    def rodar():
        with _vez:
            try:
                criar.criar(rot, fs, p / "videos" / nome, d["voz"], velocidade, d.get("musica") or None,
                            lambda e, v: trab.update(etapa=e, progresso=v))
                trab["video"] = f"/arquivos/{slug}/videos/{nome}"
            except Exception as e:  # o painel mostra o motivo
                app.logger.exception("Falha ao gerar")
                trab["erro"] = str(e) or type(e).__name__

    if d.get("musica") not in (None, "", "sem"):
        raise ErroRoteiro("Opção de música inválida.")
    threading.Thread(target=rodar, daemon=True).start()
    return jsonify(id=tid)


@app.get("/api/trabalhos/<tid>")
def trabalho(tid):
    return jsonify(trabalhos.get(tid) or abort(404))


@app.get("/arquivos/<slug>/<any(fotos,videos):tipo>/<nome>")
def arquivo(slug, tipo, nome):
    return send_from_directory(pasta(slug) / tipo, nome, as_attachment="baixar" in request.args)


def main():
    threading.Timer(1, webbrowser.open, [f"http://127.0.0.1:{PORTA}"]).start()
    print(f"Painel aberto em http://127.0.0.1:{PORTA}  (Ctrl+C encerra)")
    app.run("127.0.0.1", PORTA)


if __name__ == "__main__":
    main()
