"""Baixa a malha das UFs do IBGE e grava a versão do app (feature 008, T003; research R5).

Uso: python tools/app/baixar_malha_uf.py

Fonte: API de malhas v3 do IBGE (domínio público), país inteiro com divisão por UF, qualidade mínima.
O script troca o código IBGE da UF pela sigla, normaliza Polygon e MultiPolygon numa lista de
polígonos (primeiro anel = contorno, demais = furos), arredonda as coordenadas a três casas (cerca
de 100 m, suficiente para a maquete) e grava
apps/app-gastos-parlamentares/src/paginas/maquete/malha-uf.json. Não roda no build: a malha fica
versionada, e o app não depende do IBGE em tempo de execução (FR-014).
"""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import date
from pathlib import Path

URL = (
    "https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR"
    "?formato=application/vnd.geo%2Bjson&qualidade=minima&intrarregiao=UF"
)
RAIZ = Path(__file__).resolve().parents[2]
DESTINO = RAIZ / "apps" / "app-gastos-parlamentares" / "src" / "paginas" / "maquete" / "malha-uf.json"

SIGLAS = {
    "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
    "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL", "28": "SE", "29": "BA",
    "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR", "42": "SC", "43": "RS",
    "50": "MS", "51": "MT", "52": "GO", "53": "DF",
}


def poligonos(geometria: dict) -> list:
    """Lista de polígonos (cada um, lista de anéis) com coordenadas de três casas."""
    def anel(pontos: list) -> list:
        return [[round(lon, 3), round(lat, 3)] for lon, lat in pontos]

    if geometria["type"] == "Polygon":
        return [[anel(a) for a in geometria["coordinates"]]]
    if geometria["type"] == "MultiPolygon":
        return [[anel(a) for a in p] for p in geometria["coordinates"]]
    raise ValueError(f"geometria inesperada: {geometria['type']}")


def converter(malha: dict) -> dict:
    ufs: dict[str, list] = {}
    for feature in malha["features"]:
        codigo = str(feature["properties"]["codarea"])
        if codigo not in SIGLAS:
            raise ValueError(f"código de UF desconhecido: {codigo}")
        ufs[SIGLAS[codigo]] = poligonos(feature["geometry"])
    if sorted(ufs) != sorted(SIGLAS.values()):
        faltam = sorted(set(SIGLAS.values()) - set(ufs))
        raise ValueError(f"a malha precisa das 27 UFs; faltam {faltam}")
    return {
        "fonte": "IBGE, API de malhas v3, qualidade mínima",
        "baixadaEm": date.today().isoformat(),
        "ufs": dict(sorted(ufs.items())),
    }


def main() -> int:
    with urllib.request.urlopen(URL, timeout=60) as resposta:
        malha = json.load(resposta)
    saida = converter(malha)
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    DESTINO.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{DESTINO.relative_to(RAIZ)}: {len(saida['ufs'])} UFs, {DESTINO.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
