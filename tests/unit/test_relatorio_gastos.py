"""Testes do relatório rpt-gastos-parlamentares (contrato: specs/006-gastos-relatorio/contracts/rpt-gastos-parlamentares.md).

O relatório é PBIR gravado pela Git integration em `workspace/04-consumo/rpt-gastos-parlamentares.Report/`.
Os testes leem os JSON da definição, sem o Fabric:

- páginas na ordem do contrato, em 1280 × 720;
- nenhum número escrito à mão em caixa de texto, título fixo ou texto alternativo, exceto anos de
  quatro dígitos, "dez/2022" e "R$ 1" (research R3, SC-002): números vêm de medidas;
- todo visual com texto alternativo e ordem de foco (FR-016, SC-005);
- modelo referenciado por caminho relativo, para o fabric-cicd religar ao modelo de prd (research R1).
"""

import json
import os
import re
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]


def item_do_workspace(nome: str) -> Path:
    """Pasta do item em workspace/, em qualquer pasta do workspace (01-bronze/, 04-consumo/...)."""
    achados = sorted((RAIZ / "workspace").rglob(nome))
    return achados[0] if achados else RAIZ / "workspace" / nome
RELATORIO = Path(
    os.environ.get("DPACADEMY_RELATORIO_DIR", item_do_workspace("rpt-gastos-parlamentares.Report"))
)
PAGINAS = ["Capa", "Emendas", "Calendário", "Variações", "Quem gasta", "Para onde vai", "Por deputado", "Confiança no dado"]
LARGURA, ALTURA = 1280, 720
# Visuais decorativos (linhas e formas) não precisam de texto alternativo.
DECORATIVOS = {"shape", "basicShape"}

_PERMITIDOS = re.compile(r"\b(?:19|20)\d{2}\b|dez/2022|R\$ 1(?![\d.,])", re.IGNORECASE)


def numeros_escritos(texto: str) -> list[str]:
    """Trechos com algarismo que não são ano de quatro dígitos, "dez/2022" nem "R$ 1"."""
    limpo = _PERMITIDOS.sub(" ", texto or "")
    return re.findall(r"\S*\d\S*", limpo)


def _literal(no) -> str | None:
    """Valor de um literal de texto PBIR ({"expr": {"Literal": {"Value": "'texto'"}}})."""
    try:
        valor = no["expr"]["Literal"]["Value"]
    except (KeyError, TypeError):
        return None
    if isinstance(valor, str) and len(valor) >= 2 and valor[0] == valor[-1] == "'":
        return valor[1:-1].replace("''", "'")
    return None


def textos_fixos(visual: dict) -> list[str]:
    """Textos escritos no visual: parágrafos de caixa de texto, título fixo e texto alternativo."""
    textos = []
    corpo = visual.get("visual", {})
    for geral in corpo.get("objects", {}).get("general", []):
        for paragrafo in geral.get("properties", {}).get("paragraphs", []):
            textos += [r.get("value", "") for r in paragrafo.get("textRuns", [])]
    container = corpo.get("visualContainerObjects", {})
    for chave, propriedade in (("title", "text"), ("subTitle", "text"), ("general", "altText")):
        for item in container.get(chave, []):
            valor = _literal(item.get("properties", {}).get(propriedade))
            if valor:
                textos.append(valor)
    return textos


def texto_alternativo(visual: dict) -> str | None:
    for item in visual.get("visual", {}).get("visualContainerObjects", {}).get("general", []):
        valor = _literal(item.get("properties", {}).get("altText"))
        if valor:
            return valor
    return None


def _ler(caminho: Path) -> dict:
    return json.loads(caminho.read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def definicao() -> Path:
    pasta = RELATORIO / "definition"
    if not pasta.exists():
        pytest.fail(
            f"{pasta} não existe. Crie o relatório no ws-dev-dpacademy, faça o commit pela Git "
            "integration e traga a branch dev para a branch da feature (T006)."
        )
    return pasta


def _paginas(definicao: Path) -> list[tuple[dict, Path]]:
    ordem = _ler(definicao / "pages" / "pages.json")["pageOrder"]
    return [(_ler(definicao / "pages" / p / "page.json"), definicao / "pages" / p) for p in ordem]


def _visuais(definicao: Path):
    for pagina, pasta in _paginas(definicao):
        for arquivo in sorted((pasta / "visuals").glob("*/visual.json")) if (pasta / "visuals").exists() else []:
            visual = _ler(arquivo)
            if "visual" in visual:  # grupos de visuais não têm o objeto "visual"
                yield pagina["displayName"], arquivo, visual


# --- Regras, com casos sintéticos (não dependem do relatório) ---


@pytest.mark.parametrize(
    "texto,esperado",
    [
        ("O dinheiro das emendas mudou de rótulo", []),
        ("INDIVIDUAIS, 2022 → 2023", []),
        ("DEZ/2022 · O STF julga as emendas de relator inconstitucionais.", []),
        ("EMENDAS PARA CADA R$ 1 DE COTA", []),
        ("Divulgação por mês, 2021 × 2022", []),
        ("85% das emendas estão sem endereço", ["85%"]),
        ("R$ 1,7 bi", ["1,7"]),
        ("R$ 12 mi", ["12"]),
        ("Dezembro gasta 48% mais", ["48%"]),
        ("em 19/11", ["19/11"]),
    ],
)
def test_numeros_escritos(texto, esperado):
    assert numeros_escritos(texto) == esperado


def test_textos_fixos_de_caixa_de_texto_titulo_e_alt():
    visual = {
        "visual": {
            "visualType": "textbox",
            "objects": {"general": [{"properties": {"paragraphs": [{"textRuns": [{"value": "Título"}]}]}}]},
            "visualContainerObjects": {
                "title": [{"properties": {"text": {"expr": {"Literal": {"Value": "'Gasto por mês'"}}}}}],
                "general": [{"properties": {"altText": {"expr": {"Literal": {"Value": "'Mapa de calor'"}}}}}],
            },
        }
    }
    assert textos_fixos(visual) == ["Título", "Gasto por mês", "Mapa de calor"]
    assert texto_alternativo(visual) == "Mapa de calor"


# --- Relatório gravado pela Git integration ---


def test_paginas_do_contrato(definicao):
    paginas = _paginas(definicao)
    assert [p["displayName"] for p, _ in paginas] == PAGINAS
    for pagina, _ in paginas:
        assert (pagina["width"], pagina["height"]) == (LARGURA, ALTURA), pagina["displayName"]


def test_nenhum_numero_escrito_a_mao(definicao):
    achados = [
        f"{pagina} · {arquivo.parent.name}: {texto!r} → {numeros}"
        for pagina, arquivo, visual in _visuais(definicao)
        for texto in textos_fixos(visual)
        if (numeros := numeros_escritos(texto))
    ]
    assert not achados, "números escritos à mão (use uma medida):\n" + "\n".join(achados)


def test_texto_alternativo_e_ordem_de_foco(definicao):
    sem_alt, sem_ordem, ordens = [], [], {}
    for pagina, arquivo, visual in _visuais(definicao):
        tipo = visual["visual"].get("visualType")
        if tipo not in DECORATIVOS and not texto_alternativo(visual):
            sem_alt.append(f"{pagina} · {arquivo.parent.name} ({tipo})")
        ordem = visual.get("position", {}).get("tabOrder")
        if not isinstance(ordem, int):
            sem_ordem.append(f"{pagina} · {arquivo.parent.name}")
        else:
            ordens.setdefault(pagina, []).append(ordem)
    assert not sem_alt, "visuais sem texto alternativo:\n" + "\n".join(sem_alt)
    assert not sem_ordem, "visuais sem ordem de foco:\n" + "\n".join(sem_ordem)
    for pagina, valores in ordens.items():
        assert len(valores) == len(set(valores)), f"ordem de foco repetida em {pagina}"


def test_modelo_por_caminho_relativo():
    pbir = RELATORIO / "definition.pbir"
    if not pbir.exists():
        pytest.fail(f"{pbir} não existe (T006)")
    referencia = _ler(pbir)["datasetReference"]
    assert referencia.get("byPath", {}).get("path") == "../sm-gastos.SemanticModel", (
        "o relatório precisa apontar o sm-gastos por caminho relativo para o fabric-cicd religar ao "
        "modelo de prd (research R1); se a Git integration gravou byConnection, aplicar o plano B (T007)"
    )
