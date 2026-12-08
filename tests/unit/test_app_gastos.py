"""Teste de contrato das consultas do app-gastos-parlamentares (features 007 e 008).

Contratos: specs/007-gastos-app/contracts/app-gastos-parlamentares.md (três páginas do relatório)
e specs/008-gastos-maquete/contracts/app-maquete.md (página "Brasil em maquete")
Formato da consulta: specs/007-gastos-app/data-model.md ("Consulta de página")

As consultas ficam em `apps/app-gastos-parlamentares/src/consultas/*.ts`, uma constante exportada
por consulta, com o nome igual ao do contrato:

    export const emendasPorAnoGrupo: Consulta = {
        nome: "emendasPorAnoGrupo",
        pagina: "emendas",
        dax: `EVALUATE SUMMARIZECOLUMNS(...)`,
        filtros: ["'Função'[Função]"],
    };

O teste lê esses arquivos como texto, sem Node, e confere:

- toda medida `[...]` e coluna `'Tabela'[Coluna]` citada no DAX e nos filtros existe no TMDL do
  `sm-gastos` em `workspace/`;
- nenhuma consulta cita coluna de `Deputado` nem de `Fornecedor` além de
  `Fornecedor[Situação portal]` (FR-010);
- as consultas são exatamente as do contrato, cada uma na página do contrato e com as colunas e
  medidas da linha dela;
- nenhum `.env` está versionado em `apps/`.

Enquanto uma página não tem as consultas (T013, T018, T022 da 007; T007 da 008), o teste dela falha
com o nome da tarefa. A 008 confere também a malha das UFs versionada no app.
"""

import re
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]


def item_do_workspace(nome: str) -> Path:
    """Pasta do item em workspace/, em qualquer pasta do workspace (01-bronze/, 04-consumo/...)."""
    achados = sorted((RAIZ / "workspace").rglob(nome))
    return achados[0] if achados else RAIZ / "workspace" / nome
APP = RAIZ / "apps" / "app-gastos-parlamentares"
CONSULTAS = APP / "src" / "consultas"
MODELO = item_do_workspace("sm-gastos.SemanticModel") / "definition" / "tables"
CONTRATO = RAIZ / "specs" / "007-gastos-app" / "contracts" / "app-gastos-parlamentares.md"
CONTRATO_MAQUETE = RAIZ / "specs" / "008-gastos-maquete" / "contracts" / "app-maquete.md"
CONTRATOS = [CONTRATO, CONTRATO_MAQUETE]
MALHA = APP / "src" / "paginas" / "maquete" / "malha-uf.json"

# seção do contrato -> (valor de `pagina` na consulta, tarefa que cria as consultas)
SECOES = {
    "Comum a todas as páginas": ("comum", "T010"),
    "Página \"Emendas\"": ("emendas", "T013"),
    "Página \"Calendário\"": ("calendario", "T018"),
    "Página \"Confiança no dado\"": ("confianca", "T022"),
    "Página \"Brasil em maquete\"": ("maquete", "T007"),
}

# FR-010: tabelas com dado pessoal e a única coluna delas que o app pode citar
TABELAS_PESSOAIS = {"Deputado": set(), "Fornecedor": {"Situação portal"}}


# --- TMDL ---


def _nome_tmdl(bruto: str) -> str:
    bruto = bruto.strip()
    if bruto.startswith("'"):
        return bruto[1:-1].replace("''", "'")
    return bruto


_TMDL_TABELA = re.compile(r"^table\s+('(?:[^']|'')+'|\S+)", re.MULTILINE)
_TMDL_ITEM = re.compile(r"^\t(measure|column)\s+('(?:[^']|'')+'|[^\s=]+)", re.MULTILINE)


def ler_modelo(pasta: Path) -> tuple[dict[str, set[str]], set[str]]:
    """Colunas por tabela e conjunto de medidas, lidos dos .tmdl de `pasta`."""
    colunas: dict[str, set[str]] = {}
    medidas: set[str] = set()
    for arquivo in sorted(pasta.glob("*.tmdl")):
        texto = arquivo.read_text(encoding="utf-8-sig")
        cabecalho = _TMDL_TABELA.search(texto)
        if not cabecalho:
            continue
        tabela = _nome_tmdl(cabecalho.group(1))
        colunas.setdefault(tabela, set())
        for tipo, nome in _TMDL_ITEM.findall(texto):
            (medidas.add if tipo == "measure" else colunas[tabela].add)(_nome_tmdl(nome))
    return colunas, medidas


# --- DAX ---

_COMENTARIO = re.compile(r"/\*.*?\*/|//[^\n]*|--[^\n]*", re.DOTALL)
_TEXTO = re.compile(r'"(?:[^"]|"")*"')
_INTERPOLACAO = re.compile(r"\$\{[^}]*\}")
_COLUNA = re.compile(r"(?:'((?:[^']|'')+)'|([A-Za-zÀ-ÿ_][\wÀ-ÿ]*))\[([^\]]+)\]")
_MEDIDA = re.compile(r"\[([^\]]+)\]")


def referencias(dax: str) -> tuple[set[tuple[str, str]], set[str]]:
    """Colunas (tabela, coluna) e medidas citadas no DAX.

    Comentários, interpolações `${...}` do TypeScript e textos entre aspas duplas são ignorados.
    Um `[nome]` igual a um texto da consulta (coluna criada por `"nome"` em SUMMARIZECOLUMNS ou
    ADDCOLUMNS) não conta como medida.
    """
    sem_comentario = _INTERPOLACAO.sub(" ", _COMENTARIO.sub(" ", dax))
    criadas = {t[1:-1].replace('""', '"') for t in _TEXTO.findall(sem_comentario)}
    limpo = _TEXTO.sub('""', sem_comentario)
    colunas = {
        ((citada or solta).replace("''", "'"), coluna)
        for citada, solta, coluna in _COLUNA.findall(limpo)
    }
    resto = _COLUNA.sub(" ", limpo)
    medidas = {m for m in _MEDIDA.findall(resto) if m not in criadas}
    return colunas, medidas


# --- consultas do app ---

_EXPORT = re.compile(r"^export\s+const\s+(\w+)\b", re.MULTILINE)
_CAMPO_TEXTO = r'{campo}\s*:\s*["\']([^"\']*)["\']'
_CAMPO_DAX = re.compile(r"\bdax\s*:\s*`([^`]*)`", re.DOTALL)
_CAMPO_FILTROS = re.compile(r"\bfiltros\s*:\s*\[")
_ITEM_FILTRO = re.compile(r'"((?:[^"\\]|\\.)*)"')


def _lista_filtros(bloco: str) -> list[str]:
    """Textos da lista `filtros: [...]`; o `]` de dentro das aspas não fecha a lista."""
    inicio = _CAMPO_FILTROS.search(bloco)
    if not inicio:
        return []
    em_texto, i = False, inicio.end()
    while i < len(bloco):
        ch = bloco[i]
        if ch == "\\":
            i += 2
            continue
        if ch == '"':
            em_texto = not em_texto
        elif ch == "]" and not em_texto:
            return _ITEM_FILTRO.findall(bloco[inicio.end():i])
        i += 1
    return []


def _campo(bloco: str, campo: str) -> str | None:
    achado = re.search(_CAMPO_TEXTO.format(campo=rf"\b{campo}"), bloco)
    return achado.group(1) if achado else None


def ler_consultas(pasta: Path) -> dict[str, dict]:
    """Consultas por nome da constante: arquivo, nome, página, DAX e filtros."""
    consultas: dict[str, dict] = {}
    for arquivo in sorted(pasta.glob("*.ts")):
        texto = arquivo.read_text(encoding="utf-8")
        exports = list(_EXPORT.finditer(texto))
        for i, export in enumerate(exports):
            fim = exports[i + 1].start() if i + 1 < len(exports) else len(texto)
            bloco = texto[export.start():fim]
            dax = _CAMPO_DAX.search(bloco)
            if not dax:
                continue  # não é consulta (tipo, função do cliente)
            consultas[export.group(1)] = {
                "arquivo": arquivo.name,
                "nome": _campo(bloco, "nome"),
                "pagina": _campo(bloco, "pagina"),
                "dax": dax.group(1),
                "filtros": _lista_filtros(bloco),
            }
    return consultas


# --- contrato ---

_LINHA_CONSULTA = re.compile(r"^\|\s*`(\w+)`\s*\|(.*)$")
_CONSULTA_NO_TEXTO = re.compile(r"consulta `(\w+)`")


def ler_contrato(caminho: Path) -> dict[str, dict]:
    """Consultas do contrato: página, tarefa e as colunas e medidas da linha da tabela."""
    contrato: dict[str, dict] = {}
    secao = None
    for linha in caminho.read_text(encoding="utf-8").splitlines():
        if linha.startswith("## "):
            secao = SECOES.get(linha[3:].strip())
            continue
        if not secao:
            continue
        pagina, tarefa = secao
        tabela = _LINHA_CONSULTA.match(linha)
        if tabela:
            celulas = [c.strip() for c in tabela.group(2).split("|")]
            colunas, _ = referencias(" ".join(re.findall(r"`([^`]+)`", celulas[0])))
            _, medidas = referencias(" ".join(re.findall(r"`([^`]+)`", celulas[1])))
            contrato[tabela.group(1)] = {
                "pagina": pagina, "tarefa": tarefa, "colunas": colunas, "medidas": medidas,
            }
            continue
        for nome in _CONSULTA_NO_TEXTO.findall(linha):
            _, medidas = referencias(linha.split("consulta")[0])
            contrato.setdefault(
                nome, {"pagina": pagina, "tarefa": tarefa, "colunas": set(), "medidas": medidas}
            )
    return contrato


def ler_contratos() -> dict[str, dict]:
    """Consultas de todos os contratos do app (007 e 008); um nome não pode se repetir."""
    todas: dict[str, dict] = {}
    for caminho in CONTRATOS:
        for nome, c in ler_contrato(caminho).items():
            assert nome not in todas, f"consulta {nome} repetida nos contratos"
            todas[nome] = c
    return todas


# --- regras, com casos sintéticos (não dependem do app) ---


def test_tmdl_le_tabelas_colunas_e_medidas(tmp_path):
    (tmp_path / "Tipo de emenda.tmdl").write_text(
        "table 'Tipo de emenda'\n\tlineageTag: x\n\n\tcolumn 'Grupo emenda'\n\t\tdataType: string\n"
        "\n\tcolumn sk_tipo\n\n\tmeasure 'Emendas pago' = SUM(x[y])\n\tmeasure Glosa = 1\n"
        "\n\tcolumn 'D''Ávila' = 1\n",
        encoding="utf-8",
    )
    colunas, medidas = ler_modelo(tmp_path)
    assert colunas == {"Tipo de emenda": {"Grupo emenda", "sk_tipo", "D'Ávila"}}
    assert medidas == {"Emendas pago", "Glosa"}


def test_referencias_separa_colunas_medidas_e_ignora_textos():
    dax = """
        // comentário com [Medida falsa]
        EVALUATE SUMMARIZECOLUMNS(
            'Calendário'[Ano], UF[Nome UF], ${filtros}
            "Pago", [Emendas pago],
            "Rótulo [com colchete]", [Texto da qualidade]
        )
        ORDER BY [Pago]
    """
    colunas, medidas = referencias(dax)
    assert colunas == {("Calendário", "Ano"), ("UF", "Nome UF")}
    assert medidas == {"Emendas pago", "Texto da qualidade"}


def test_ler_consultas_pega_campos_e_ignora_o_que_nao_e_consulta(tmp_path):
    (tmp_path / "emendas.ts").write_text(
        'import type { Consulta } from "./cliente";\n\n'
        "export type Pagina = 'emendas';\n\n"
        "export const emendasPorAnoGrupo: Consulta = {\n"
        '    nome: "emendasPorAnoGrupo",\n'
        '    pagina: "emendas",\n'
        "    dax: `EVALUATE SUMMARIZECOLUMNS('Calendário'[Ano], \"P\", [Emendas pago])`,\n"
        "    filtros: [\"'Função'[Função]\", \"UF[Nome UF]\"],\n"
        "};\n\n"
        "export function auxiliar() { return 1; }\n",
        encoding="utf-8",
    )
    consultas = ler_consultas(tmp_path)
    assert list(consultas) == ["emendasPorAnoGrupo"]
    c = consultas["emendasPorAnoGrupo"]
    assert (c["nome"], c["pagina"]) == ("emendasPorAnoGrupo", "emendas")
    assert c["filtros"] == ["'Função'[Função]", "UF[Nome UF]"]
    assert "[Emendas pago]" in c["dax"]


def test_contrato_tem_as_consultas_das_tres_paginas_e_a_comum():
    contrato = ler_contrato(CONTRATO)
    assert contrato["dataDosDados"]["pagina"] == "comum"
    assert contrato["dataDosDados"]["medidas"] == {"Texto da data dos dados"}
    por_pagina = {}
    for nome, c in contrato.items():
        por_pagina.setdefault(c["pagina"], set()).add(nome)
    assert por_pagina == {
        "comum": {"dataDosDados"},
        "emendas": {"emendasPorAnoGrupo", "emendasApoio", "notaAnoParcial", "opcoesDeFuncao"},
        "calendario": {
            "mapaDeCalor", "divulgacao2021x2022", "calendarioTextos",
            "opcoesDeTipoDeDespesa", "opcoesDePartido", "opcoesDeUf",
        },
        "confianca": {"pagoPorLocalidade", "gastoPorSituacao", "confiancaCartoes"},
    }
    assert contrato["gastoPorSituacao"]["colunas"] == {("Fornecedor", "Situação portal")}
    assert "Emendas pago, variação vs ano anterior" in contrato["emendasPorAnoGrupo"]["medidas"]


def test_contrato_da_maquete_tem_as_quatro_consultas():
    contrato = ler_contrato(CONTRATO_MAQUETE)
    assert set(contrato) == {"maqueteUfMes", "maqueteRegiaoMes", "maqueteBrasilMes", "maqueteTextos"}
    assert {c["pagina"] for c in contrato.values()} == {"maquete"}
    assert ("UF", "UF") in contrato["maqueteUfMes"]["colunas"]
    assert "Variação vs mesmo mês do ano anterior" in contrato["maqueteUfMes"]["medidas"]
    assert {"Gasto acumulado no ano", "Acumulado no ano até o mês, variação"} <= contrato["maqueteRegiaoMes"]["medidas"]
    assert "Gasto sem UF" in contrato["maqueteBrasilMes"]["medidas"]
    assert contrato["maqueteTextos"]["medidas"] == {"Último dia de mês completo"}


def test_malha_tem_as_27_ufs_com_poligonos_validos():
    import json

    malha = json.loads(MALHA.read_text(encoding="utf-8"))
    siglas = {
        "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
        "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
    }
    assert set(malha["ufs"]) == siglas
    assert "IBGE" in malha["fonte"]
    for sigla, poligonos in malha["ufs"].items():
        assert poligonos, sigla
        for poligono in poligonos:
            assert len(poligono[0]) >= 4, f"{sigla}: contorno com menos de quatro pontos"
            for lon, lat in poligono[0]:
                assert -75 < lon < -28 and -35 < lat < 6, f"{sigla}: ponto fora do Brasil ({lon}, {lat})"


# --- o app contra o modelo e o contrato ---


@pytest.fixture(scope="module")
def modelo():
    return ler_modelo(MODELO)


@pytest.fixture(scope="module")
def consultas():
    return ler_consultas(CONSULTAS) if CONSULTAS.exists() else {}


def test_contrato_cita_so_o_que_existe_no_modelo(modelo):
    colunas_modelo, medidas_modelo = modelo
    for nome, c in ler_contratos().items():
        for tabela, coluna in c["colunas"]:
            assert coluna in colunas_modelo.get(tabela, set()), f"{nome}: '{tabela}'[{coluna}]"
        assert c["medidas"] <= medidas_modelo, f"{nome}: {sorted(c['medidas'] - medidas_modelo)}"


@pytest.mark.parametrize("nome", sorted(ler_contratos()))
def test_consulta_do_contrato_existe_e_bate_com_a_linha(nome, consultas):
    esperado = ler_contratos()[nome]
    if nome not in consultas:
        pytest.fail(
            f"consulta {nome} ainda não existe em {CONSULTAS.relative_to(RAIZ).as_posix()} "
            f"(página {esperado['pagina']}, {esperado['tarefa']})"
        )
    c = consultas[nome]
    assert c["nome"] == nome, f"{c['arquivo']}: nome {c['nome']!r} diferente da constante {nome}"
    assert c["pagina"] == esperado["pagina"], f"{nome}: página {c['pagina']!r}"
    colunas, medidas = referencias(c["dax"])
    assert esperado["colunas"] <= colunas, f"{nome}: faltam colunas {sorted(esperado['colunas'] - colunas)}"
    assert esperado["medidas"] <= medidas, f"{nome}: faltam medidas {sorted(esperado['medidas'] - medidas)}"


def test_nenhuma_consulta_fora_do_contrato(consultas):
    extras = sorted(set(consultas) - set(ler_contratos()))
    assert not extras, f"consultas fora do contrato: {extras}; acrescente-as ao contrato antes"


def test_consultas_citam_so_o_que_existe_no_modelo(consultas, modelo):
    colunas_modelo, medidas_modelo = modelo
    problemas = []
    for nome, c in consultas.items():
        colunas, medidas = referencias(c["dax"] + " " + " ".join(c["filtros"]))
        problemas += [
            f"{nome}: coluna '{t}'[{col}] não existe"
            for t, col in sorted(colunas)
            if col not in colunas_modelo.get(t, set())
        ]
        problemas += [f"{nome}: medida [{m}] não existe" for m in sorted(medidas - medidas_modelo)]
    assert not problemas, "\n".join(problemas)


def test_consultas_nao_citam_dado_pessoal(consultas):
    problemas = []
    for nome, c in consultas.items():
        colunas, _ = referencias(c["dax"] + " " + " ".join(c["filtros"]))
        problemas += [
            f"{nome}: '{t}'[{col}] (FR-010)"
            for t, col in sorted(colunas)
            if t in TABELAS_PESSOAIS and col not in TABELAS_PESSOAIS[t]
        ]
    assert not problemas, "\n".join(problemas)


def test_regra_de_dado_pessoal_pega_nome_de_deputado(tmp_path):
    (tmp_path / "x.ts").write_text(
        "export const x: Consulta = {\n    nome: \"x\",\n    pagina: \"emendas\",\n"
        "    dax: `EVALUATE SUMMARIZECOLUMNS(Deputado[Nome deputado], Fornecedor[Situação portal])`,\n"
        "    filtros: [],\n};\n",
        encoding="utf-8",
    )
    colunas, _ = referencias(ler_consultas(tmp_path)["x"]["dax"])
    pessoais = {(t, c) for t, c in colunas if t in TABELAS_PESSOAIS and c not in TABELAS_PESSOAIS[t]}
    assert pessoais == {("Deputado", "Nome deputado")}


def test_nenhum_env_versionado_em_apps():
    try:
        saida = subprocess.run(
            ["git", "ls-files", "--", "apps"], cwd=RAIZ, capture_output=True, text=True, check=True
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        pytest.skip("git indisponível")
    versionados = [
        p for p in saida.splitlines()
        if any(parte.startswith(".env") for parte in Path(p).parts)
        or Path(p).name == ".deployments.json"
    ]
    assert not versionados, f"arquivos de ambiente versionados: {versionados}"
