"""Leitura, validação e pedido de roteiros."""
import json
import re

FUNDOS = ["noite", "ceu", "menta", "sol", "coral", "uva", "creme"]
HUMORES = ["feliz", "triste", "bravo", "surpreso", "apaixonado"]
BRACOS = ["baixo", "alto", "cabeca", "cintura", "apontar"]
CABELOS = ["curto", "cacheado", "longo", "coque", "careca"]
ICONES = [
    "coracao", "coracao_partido", "nuvem", "raio", "gota", "folha", "estrela", "relogio",
    "dinheiro", "escudo", "check", "xis", "fogo", "gelo", "bateria", "caminhao", "presente",
    "lupa", "polegar", "interrogacao", "ideia", "brilho", "casa", "pata", "sono", "carrinho",
    "tomada", "peso", "dente", "dente_amarelo", "escova", "cafe", "camera",
]
# tipo -> campos obrigatórios
CENAS = {
    "personagens": ["elenco"],
    "conversa": ["balao"],
    "virada": ["titulo", "carimbo"],
    "produto": [],
    "mistura": ["a", "b", "resultado"],
    "detalhes": ["pontos"],
    "medidor": ["de", "para", "rotulo"],
    "comparacao": ["ruim", "bom"],
    "opcoes": ["titulo", "itens"],
    "beneficios": ["itens"],
    "objecao": ["pergunta", "resposta"],
    "festa": [],
    "carrinho": [],
}
LISTAS = {"elenco": 3, "pontos": 3, "itens": 4}
ARRISCADAS = [
    "cura", "curar", "milagre", "milagroso", "emagrece", "emagrecer", "garantido",
    "100%", "elimina cáries", "clareia", "melhor do mundo", "sem risco", "comprovado", "tratamento",
]
UNIDADES = {
    "cm": "centímetros", "mm": "milímetros", "ml": "mililitros", "kg": "quilos",
    "g": "gramas", "km": "quilômetros", "w": "watts", "h": "horas", "min": "minutos",
}


class ErroRoteiro(ValueError):
    pass


def extrair_json(texto):
    """Lê o primeiro JSON válido do texto, mesmo com explicações ou cercas de código em volta."""
    dec = json.JSONDecoder()
    for m in re.finditer(r"[\[{]", texto):
        try:
            valor, _ = dec.raw_decode(texto[m.start():])
        except json.JSONDecodeError:
            continue
        if isinstance(valor, dict) and "roteiros" in valor:
            valor = valor["roteiros"]
        if isinstance(valor, dict) and "cenas" in valor:
            valor = [valor]
        if isinstance(valor, list) and valor and all(isinstance(r, dict) and "cenas" in r for r in valor):
            return valor
    raise ErroRoteiro("Não encontrei um roteiro na resposta. Copie a resposta inteira do Claude, incluindo o bloco de código.")


def separar_fala(fala):
    """'3,5 *cm* | três e meio' -> (texto da legenda, texto falado)."""
    texto, _, voz = fala.partition("|")
    texto = texto.strip()
    voz = voz.strip() or re.sub(r"[*#]", "", texto)
    voz = re.sub(r"R\$\s*(\d+),(\d\d)\b", lambda m: f"{m[1]} reais" + ("" if m[2] == "00" else f" e {int(m[2])}"), voz)
    voz = re.sub(r"R\$\s*(\d+)", r"\1 reais", voz)
    voz = re.sub(r"(\d)\s*(" + "|".join(UNIDADES) + r")\b", lambda m: f"{m[1]} {UNIDADES[m[2].lower()]}", voz, flags=re.I)
    return texto, voz.replace("%", " por cento")


def validar(roteiro):
    """Devolve a lista de erros; vazia quando o roteiro pode ser gerado."""
    erros = []
    cenas = roteiro.get("cenas")
    if not isinstance(cenas, list) or not cenas:
        return ["O roteiro não tem cenas."]
    for n, c in enumerate(cenas, 1):
        if not isinstance(c, dict):
            erros.append(f"Cena {n}: formato inválido.")
            continue
        tipo = c.get("tipo")
        if tipo not in CENAS:
            erros.append(f"Cena {n}: tipo \"{tipo}\" não existe. Use: {', '.join(CENAS)}.")
            continue
        for campo in CENAS[tipo]:
            if c.get(campo) in (None, "", [], {}):
                erros.append(f"Cena {n} ({tipo}): falta \"{campo}\".")
        for campo, maximo in LISTAS.items():
            v = c.get(campo)
            if v is None:
                continue
            if not isinstance(v, list):
                erros.append(f"Cena {n} ({tipo}): \"{campo}\" precisa ser uma lista.")
            elif len(v) > maximo:
                erros.append(f"Cena {n} ({tipo}): \"{campo}\" aceita até {maximo} itens.")
        if isinstance(c.get("itens"), list) and tipo == "beneficios":
            if not all(isinstance(i, dict) and i.get("texto") for i in c["itens"]):
                erros.append(f"Cena {n} (beneficios): cada item precisa de \"icone\" e \"texto\".")
        for campo in ("ruim", "bom") if tipo == "comparacao" else ():
            if c.get(campo) and not (isinstance(c[campo], dict) and c[campo].get("titulo")):
                erros.append(f"Cena {n} (comparacao): \"{campo}\" precisa de \"titulo\".")
        for campo in ("a", "b", "resultado") if tipo == "mistura" else ():
            if c.get(campo) and not (isinstance(c[campo], dict) and c[campo].get("texto")):
                erros.append(f"Cena {n} (mistura): \"{campo}\" precisa de \"texto\".")
        if tipo == "medidor":
            for campo in ("de", "para"):
                if not isinstance(c.get(campo), (int, float)):
                    erros.append(f"Cena {n} (medidor): \"{campo}\" precisa ser número.")
        falas = c.get("falas")
        if not isinstance(falas, list) or not falas or not all(isinstance(f, str) for f in falas):
            erros.append(f"Cena {n} ({tipo}): \"falas\" precisa ser uma lista de textos.")
            continue
        for f in falas:
            texto, voz = separar_fala(f)
            if not re.search(r"\w", texto) or not re.search(r"\w", voz):
                erros.append(f"Cena {n} ({tipo}): há uma fala vazia.")
            elif len(texto) > 60:
                erros.append(f"Cena {n} ({tipo}): fala longa demais ({len(texto)} letras, máximo 60): \"{texto}\".")
    return erros


def avisos(roteiro):
    """Pontos que não impedem a geração, mas merecem revisão."""
    tudo = json.dumps(roteiro.get("cenas", []), ensure_ascii=False).lower()
    achadas = [p for p in ARRISCADAS if re.search(r"(?<!\w)" + re.escape(p) + r"(?!\w)", tudo)]
    out = []
    if achadas:
        out.append("Promessa que pode reprovar no TikTok Shop, confirme se é verdadeira: " + ", ".join(achadas) + ".")
    cenas = roteiro.get("cenas", [])
    if cenas and cenas[-1].get("tipo") != "carrinho":
        out.append("O vídeo não termina com a chamada para o carrinho.")
    return out


FORMATO = """{"roteiros":[{"nome":"nome curto do gancho","legenda":"legenda do post","hashtags":["#a","#b"],"cenas":[ ... ]}]}

Toda cena tem "tipo", "fundo" e "falas". Tipos e campos próprios:
- personagens: "elenco" (1 a 3) de {"cabelo","pele"(1 a 5),"roupa"(cor hex),"humor","braco","emblema"(ícone)}; "etiqueta" opcional
- conversa: "personagem" (igual ao elenco), "balao" (até 30 letras), "icone" opcional
- virada: "titulo" (o problema, até 24 letras), "carimbo" (até 12 letras). O papel é carimbado e amassado
- produto: "etiqueta" opcional. Mostra a foto real
- mistura: "a" e "b", cada um {"texto","cor"(hex)}, e "resultado" {"texto"(até 30 letras),"icone"}. Duas cores ou ingredientes se juntam
- detalhes: "pontos" (até 3 textos de até 18 letras). Lupa sobre a foto real
- medidor: "de", "para" (números), "unidade", "rotulo", "icone". Só com números que eu informei
- comparacao: "ruim" e "bom", cada um {"titulo","icone","humor"}
- opcoes: "titulo", "itens" (até 4 textos curtos)
- beneficios: "itens" (até 4) de {"icone","texto"}
- objecao: "pergunta", "resposta" (até 30 letras cada), "humor" opcional
- festa: "etiqueta" opcional, "elenco" opcional. Momento de desejo
- carrinho: "itens" opcional (variações). Sempre a última"""


def montar_pedido(p):
    linhas = [f"- {r}: {p[c]}" for c, r in [
        ("nome", "Produto"), ("publico", "Público"), ("beneficios", "Benefícios reais"),
        ("variacoes", "Variações"), ("objecao", "Principal objeção"), ("tom", "Tom"),
    ] if p.get(c)]
    return f"""Você é roteirista de vídeos curtos de venda para o TikTok Shop Brasil. Escreva 3 roteiros para o produto abaixo, cada um com um gancho de natureza diferente: uma dor, uma curiosidade e uma situação engraçada.

{chr(10).join(linhas)}

Regras:
1. Use somente os benefícios e números que informei. Não invente desempenho, prazo, preço, desconto, estoque, avaliação ou resultado de saúde.
2. Cada vídeo dura de 25 a 38 segundos: 70 a 95 palavras faladas, em 7 a 9 cenas.
3. A primeira frase cria tensão em menos de 3 segundos e não cita o produto. Não humilhe quem assiste.
4. Ordem: gancho, virada, produto, demonstração, benefícios, objeção, desejo, carrinho. Escolha as cenas que combinam com este produto e varie entre os roteiros.
5. Português do Brasil falado. As falas juntas formam frases naturais, com pontuação.
6. Cada fala é um trecho de legenda com 2 a 5 palavras e até 28 letras. Cada cena tem 2 a 5 falas.
7. Destaque no máximo uma palavra ou expressão por fala: *positivo* ou #negativo#.
8. Quando a leitura for diferente da escrita, use a barra: "3,5 cm | três centímetros e meio".
9. Não repita o mesmo fundo em cenas seguidas.

Fundos: {", ".join(FUNDOS)}
Humores: {", ".join(HUMORES)}
Braços: {", ".join(BRACOS)}
Cabelos: {", ".join(CABELOS)}
Ícones: {", ".join(ICONES)}

Responda somente com um bloco de código JSON neste formato:
{FORMATO}
"""
