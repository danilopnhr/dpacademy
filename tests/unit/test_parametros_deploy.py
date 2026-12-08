"""O `ci/parameter.yml` precisa achar os arquivos que troca.

O fabric-cicd lê `file_path` em relação a `workspace/`. Um caminho que não acha arquivo não dá
erro: a troca de dev por prd simplesmente não acontece e o item vai para prd apontando para dev.
Isso quase passou quando o workspace foi organizado em pastas (feature 008).
"""

import glob
from pathlib import Path

import pytest
import yaml

RAIZ = Path(__file__).resolve().parents[2]
WORKSPACE = RAIZ / "workspace"
PARAMETROS = yaml.safe_load((RAIZ / "ci" / "parameter.yml").read_text(encoding="utf-8"))

TROCAS_COM_CAMINHO = [
    (secao, entrada)
    for secao, entradas in PARAMETROS.items()
    if isinstance(entradas, list)
    for entrada in entradas
    if isinstance(entrada, dict) and entrada.get("file_path")
]


def _arquivos(file_path: str | list[str]) -> list[Path]:
    caminhos = [file_path] if isinstance(file_path, str) else file_path
    achados: list[Path] = []
    for caminho in caminhos:
        if glob.has_magic(caminho):
            achados += [p for p in WORKSPACE.glob(caminho) if p.is_file()]
        elif (WORKSPACE / caminho).is_file():
            achados.append(WORKSPACE / caminho)
    return achados


def test_ha_trocas_com_caminho():
    assert TROCAS_COM_CAMINHO, "parameter.yml sem nenhuma troca com file_path"


@pytest.mark.parametrize(
    ("secao", "entrada"),
    TROCAS_COM_CAMINHO,
    ids=[f"{s}:{e['file_path']}:{str(e['find_value'])[:12]}" for s, e in TROCAS_COM_CAMINHO],
)
def test_file_path_acha_o_arquivo_e_o_valor(secao, entrada):
    arquivos = _arquivos(entrada["file_path"])
    assert arquivos, f"{secao}: file_path {entrada['file_path']!r} não acha arquivo em workspace/"
    assert any(str(entrada["find_value"]) in a.read_text(encoding="utf-8-sig") for a in arquivos), (
        f"{secao}: {entrada['find_value']!r} não aparece em {entrada['file_path']!r}"
    )
