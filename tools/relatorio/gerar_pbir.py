"""Gerador do rascunho PBIR do rpt-gastos-parlamentares (feature 006; ADR-006).

Uso: python -I tools/relatorio/gerar_pbir.py <pasta de saída> <id do sm-gastos de dev>
Gera <saída>/rpt-gastos-parlamentares.Report/ com definition.pbir (byConnection para o modelo de dev,
research R1), definition/ (report, capa, páginas e visuais) e StaticResources/RegisteredResources com
o tema, copiado de tools/relatorio/tema-dpacademy.json. A pasta de saída fica fora do repositório: o
rascunho vai ao ws-dev por publicar_rpt.ps1 e volta a workspace/ só pelo commit da Git integration.
Páginas em PAGINAS, seções da navegação em SECOES; contrato em
specs/006-gastos-relatorio/contracts/rpt-gastos-parlamentares.md.
"""

import json
import shutil
import sys
from pathlib import Path

SAIDA = Path(sys.argv[1])
MODELO_ID = sys.argv[2]
WS_NOME = "ws-dev-dpacademy"
RAIZ = Path(__file__).resolve().parents[2]
if SAIDA.resolve().is_relative_to(RAIZ / "workspace"):
    sys.exit("a saída não pode ficar em workspace/: essa pasta só muda pelo commit da Git integration")
TEMA = Path(__file__).with_name("tema-dpacademy.json")  # fonte do tema (DANPNHR Light Editorial)
# Monograma DANPNHR (guia §3.2: monograma em cabeçalhos; .design system/logo.png recortado, 360 px de altura,
# fundo transparente). Vai para StaticResources/RegisteredResources como Image.
LOGO = Path(__file__).with_name("logo-danpnhr.png")
SCHEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report"
# Identidade DANPNHR (.design system/DANPNHR_Design_System_Brand_Book.md), Dark Premium em todo o
# relatório (§8, §12): página Obsidian, cartões Deep Graphite, texto Ice Silver, secundário em prata.
# Blood Red é a cor das séries: a série única dos gráficos e a série ou barra em destaque (com aço e
# cinza médio no contexto). Texto e rótulos ficam em Ice Silver (6,4:1 sobre o vermelho); o Ember fica
# para o hover dos botões escuros.
OBSIDIAN, GRAFITE, ACO, PRATA, GELO = "#08090B", "#17191D", "#62676E", "#C5C9CE", "#ECEEF0"
VERMELHO, EMBER = "#B5121B", "#F02A32"
MEDIO = "#8E939A"   # entre aço e prata
INK, MUTED, PAPER, SURFACE, LINHA = GELO, PRATA, OBSIDIAN, GRAFITE, "#2A2D33"
ACCENT = PRATA     # rótulos em caixa alta, anotações e linhas de referência (aço não dá 4,5:1 no escuro)
DESTAQUE = VERMELHO  # série ou barra prioritária (o resto em aço ou cinza médio)
SERIE = VERMELHO     # série única ou principal
CINZA, CINZA_CLARO = ACO, MEDIO
# Inter e Cinzel não são fontes do serviço do Power BI: quem não as tem instaladas vê Segoe UI e Georgia.
# Títulos de página e manchetes em Inter SemiBold (H1 do guia, §5.2); Cinzel/Georgia só no wordmark e na capa.
DISPLAY = "Georgia"  # fonte do serviço: igual para todos (a Cinzel só aparecia para quem a tinha instalada)
TEXTO = "'Inter', 'Segoe UI', helvetica, arial, sans-serif"
FORTE = "'Inter SemiBold', 'Segoe UI Semibold', helvetica, arial, sans-serif"
TITULO = FORTE


# --- expressões PBIR ---

def lit(v):
    if isinstance(v, bool):
        s = "true" if v else "false"
    elif isinstance(v, (int, float)):
        s = f"{v}D"
    else:
        s = "'" + str(v).replace("'", "''") + "'"
    return {"expr": {"Literal": {"Value": s}}}


def cor(hexa):
    return {"solid": {"color": lit(hexa)}}


def medida(tabela, nome):
    return {"Measure": {"Expression": {"SourceRef": {"Entity": tabela}}, "Property": nome}}


def coluna(tabela, nome):
    return {"Column": {"Expression": {"SourceRef": {"Entity": tabela}}, "Property": nome}}


def projecao(campo, tabela, nome):
    return {"field": campo, "queryRef": f"{tabela}.{nome}", "nativeQueryRef": nome}


# --- visuais ---

def _container(alt, titulo=None, fundo=False):
    obj = {"general": [{"properties": {"altText": lit(alt)}}],
           "background": [{"properties": {"show": lit(fundo)}}],
           # o raio do tema só vale com a borda ligada: borda da cor do fundo, cantos de RAIO px
           **({"border": [{"properties": {"show": lit(True), "color": cor(SURFACE), "radius": lit(RAIO)}}]}
              if fundo else {}),
           "title": [{"properties": {"show": lit(bool(titulo))}}]}
    if titulo:
        obj["title"][0]["properties"]["text"] = lit(titulo)
    return obj


def textbox(nome, x, y, w, h, ordem, partes, alt=None):
    """partes: lista de parágrafos; cada parágrafo é (texto, fonte, tamanho_pt, cor) ou lista desses."""
    paragrafos = []
    for p in partes:
        runs = p if isinstance(p, list) else [p]
        paragrafos.append({"textRuns": [
            {"value": t, "textStyle": {"fontFamily": f, "fontSize": f"{s}pt", "color": c}} for t, f, s, c in runs
        ]})
    texto = " ".join(r[0] for p in partes for r in (p if isinstance(p, list) else [p]))
    return {
        "name": nome,
        "position": {"x": x, "y": y, "z": ordem * 100, "width": w, "height": h, "tabOrder": ordem * 100},
        "visual": {
            "visualType": "textbox",
            "objects": {"general": [{"properties": {"paragraphs": paragrafos}}]},
            "visualContainerObjects": _container(alt or texto),
            "drillFilterOtherVisuals": True,
        },
    }


def cartao_texto(nome, x, y, w, h, ordem, tabela, nome_medida, alt, tamanho=9, cor_texto=MUTED, fonte=TEXTO):
    """Cartão clássico com uma medida (número ou texto), sem rótulo de categoria."""
    return {
        "name": nome,
        "position": {"x": x, "y": y, "z": ordem * 100, "width": w, "height": h, "tabOrder": ordem * 100},
        "visual": {
            "visualType": "card",
            "query": {"queryState": {"Values": {"projections": [
                projecao(medida(tabela, nome_medida), tabela, nome_medida)]}}},
            "objects": {
                "labels": [{"properties": {"fontSize": lit(tamanho), "color": cor(cor_texto), "fontFamily": lit(fonte)}}],
                "categoryLabels": [{"properties": {"show": lit(False)}}],
                "wordWrap": [{"properties": {"show": lit(True)}}],
            },
            "visualContainerObjects": _container(alt),
            "drillFilterOtherVisuals": True,
        },
    }


def _pos(x, y, w, h, ordem, z=None):
    return {"x": x, "y": y, "z": ordem * 100 if z is None else z, "width": w, "height": h, "tabOrder": ordem * 100}


def textbox_alinhado(nome, x, y, w, h, ordem, partes, alinhamento="right", alt=None):
    v = textbox(nome, x, y, w, h, ordem, partes, alt)
    for p in v["visual"]["objects"]["general"][0]["properties"]["paragraphs"]:
        p["horizontalTextAlignment"] = alinhamento
    return v


RAIO = 20  # cantos arredondados dos cartões e visuais (px)


def forma(nome, x, y, w, h, ordem, preenchimento, z=10):
    """Retângulo decorativo (fundo de bloco ou linha de anotação): sem texto alternativo.
    Fundo de bloco: a cor vai no fundo do contêiner, com borda da mesma cor e raio RAIO (a forma
    retangular não arredonda). Filetes (até 4 px) continuam como forma."""
    posicao = _pos(x, y, w, h, ordem, z)
    posicao["tabOrder"] = ordem * 100 + 90  # depois do conteúdo do mesmo bloco, sem repetir ordem
    bloco = w > 4 and h > 4
    return {
        "name": nome,
        "position": posicao,
        "visual": {
            "visualType": "basicShape",
            "objects": {
                "general": [{"properties": {"shapeType": lit("rectangle")}}],
                "fill": [{"properties": {"show": lit(not bloco), "fillColor": cor(preenchimento),
                                         "transparency": lit(100 if bloco else 0)}}],
                "line": [{"properties": {"show": lit(False), "transparency": lit(100), "weight": lit(0)}}],
            },
            "visualContainerObjects": {
                "background": [{"properties": {"show": lit(bloco), **({"color": cor(preenchimento),
                                                                         "transparency": lit(0)} if bloco else {})}}],
                "border": [{"properties": {"show": lit(bloco), "color": cor(preenchimento), "radius": lit(RAIO)}}],
                "title": [{"properties": {"show": lit(False)}}]},
            "drillFilterOtherVisuals": True,
        },
    }


def cartao_numero(nome, x, y, w, h, ordem, tabela, nome_medida, alt, cor_numero=INK, tamanho=30):
    return cartao_texto(nome, x, y, w, h, ordem, tabela, nome_medida, alt, tamanho=tamanho,
                        cor_texto=cor_numero, fonte=FORTE)


def _seletor_serie(tabela, col, valor):
    return {"data": [{"scopeId": {"Comparison": {"ComparisonKind": 0,
                                                 "Left": coluna(tabela, col),
                                                 "Right": {"Literal": {"Value": "'" + valor + "'"}}}}}]}


def colunas_empilhadas(nome, x, y, w, h, ordem, titulo, alt, categoria, serie, valor, cores, unidades=1e9, dica=None):
    """categoria/serie: (tabela, coluna); valor: (tabela, medida); cores: {valor da série: hex}."""
    ct, cc = categoria
    st, sc = serie
    vt, vm = valor
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "columnChart",
            "query": {
                "queryState": {
                    "Category": {"projections": [{**projecao(coluna(ct, cc), ct, cc), "active": True}]},
                    "Series": {"projections": [projecao(coluna(st, sc), st, sc)]},
                    "Y": {"projections": [projecao(medida(vt, vm), vt, vm)]},
                    **({"Tooltips": {"projections": [projecao(medida(*dica), *dica)]}} if dica else {}),
                },
                "sortDefinition": {"sort": [{"field": coluna(ct, cc), "direction": "Ascending"}], "isDefaultSort": True},
            },
            "objects": {
                "categoryAxis": [{"properties": {"axisType": lit("Categorical"), "showAxisTitle": lit(False),
                                                 "labelColor": cor(MUTED), "fontSize": lit(10)}}],
                "valueAxis": [{"properties": {"show": lit(False), "gridlineShow": lit(False)}}],
                "legend": [{"properties": {"show": lit(True), "position": lit("TopRight"), "showTitle": lit(False),
                                           "labelColor": cor(INK), "fontSize": lit(10)}}],
                "labels": [{"properties": {"show": lit(True), "labelDisplayUnits": lit(unidades), "labelPrecision": lit(1),
                                           "color": cor(OBSIDIAN), "fontSize": lit(8)}}] + [
                    {"properties": {"color": cor(GELO)}, "selector": _seletor_serie(st, sc, v)}
                    for v, c in cores.items() if c in (ACO, GRAFITE, VERMELHO)],
                "totals": [{"properties": {"show": lit(True), "labelDisplayUnits": lit(unidades),
                                           "labelPrecision": lit(1), "color": cor(INK), "fontSize": lit(10)}}],
                "dataPoint": [{"properties": {"fill": cor(c)}, "selector": _seletor_serie(st, sc, v)}
                              for v, c in cores.items()],
            },
            "visualContainerObjects": _container(alt, titulo, fundo=True),
            "drillFilterOtherVisuals": True,
        },
    }


def _com_ordem(visual, ordem_foco):
    visual["position"]["tabOrder"] = ordem_foco
    return visual


def bloco_apoio(prefixo, x, y, ordem, rotulo, tabela, nome_medida, alt_numero, texto, cor_numero=INK, cor_por_medida=None):
    """Bloco de número de apoio: fundo, rótulo em caixa alta, número e texto (medida ou fixo)."""
    w = 396
    vis = [
        forma(f"{prefixo}_fundo", x, y, w, 132, ordem, SURFACE),
        textbox(f"{prefixo}_rotulo", x + 12, y + 10, w - 24, 22, ordem, [(rotulo, FORTE, 9, MUTED)]),
        cartao_numero(f"{prefixo}_numero", x + 12, y + 32, w - 24, 50, ordem + 1, tabela, nome_medida, alt_numero,
                      cor_numero=cor_numero),
    ]
    if cor_por_medida:  # (tabela, medida que devolve a cor)
        vis[-1]["visual"]["objects"]["labels"][0]["properties"]["color"] = cor_medida(*cor_por_medida)
    if isinstance(texto, tuple):  # (tabela, medida)
        vis.append(cartao_texto(f"{prefixo}_texto", x + 12, y + 84, w - 24, 42, ordem + 2, texto[0], texto[1],
                                f"Recorte do número: {texto[1].lower()}", tamanho=10))
    else:
        vis.append(textbox(f"{prefixo}_texto", x + 12, y + 84, w - 24, 42, ordem + 2, [(texto, TEXTO, 10, MUTED)]))
    return vis


def secao(nome, x, w, ordem_foco, texto, y=164):
    """Rótulo de seção (marca aço + caixa alta) acima de um grupo de visuais (padrão y=164)."""
    return _com_ordem(textbox(nome, x, y, w, 22, 0,
                              [[("▌ ", FORTE, 10, ACO), (texto.upper(), FORTE, 9, ACCENT)]],
                              alt=f"Seção: {texto}"), ordem_foco)


def pagina_emendas():
    return faixa_e_rodape("em", "Emendas parlamentares",
                          "sm-gastos · Emendas × Tipo de emenda × Função · relatório rpt-gastos-parlamentares",
                          filtros=[("Função", "Função", "Função")]) + [
        textbox("em_titulo", 32, 72, 1216, 38, 3,
                [("O dinheiro das emendas mudou de rótulo", TITULO, 17, INK)]),
        textbox("em_subtitulo", 32, 118, 1216, 40, 4,
                [("As emendas de relator acabaram em dezembro de 2022. No ano seguinte, as individuais quase "
                  "triplicaram, e em 2024 as de comissão ocuparam o espaço que sobrava.", TEXTO, 12, MUTED)]),
        secao("em_secao_evolucao", 32, 800, 450, "Evolução do valor pago"),
        secao("em_secao_apoio", 852, 396, 750, "Números de apoio"),
        colunas_empilhadas(
            "em_colunas", 32, 190, 800, 446, 5, "Valor pago por tipo de emenda, R$ bilhões",
            "Colunas empilhadas do valor pago em emendas por ano, do primeiro ano da série ao ano corrente, "
            "por grupo: individual, bancada, comissão e relator. As de relator aparecem até 2022 e somem a "
            "partir de 2023, quando as individuais crescem.",
            ("Calendário", "Ano"), ("Tipo de emenda", "Grupo emenda"), ("Emendas", "Emendas pago"),
            {"Individual": SERIE, "Bancada": CINZA, "Comissão": CINZA_CLARO, "Relator": PRATA},
            dica=("Emendas", "Emendas pago, variação vs ano anterior")),
        forma("em_linha_2022", 430, 246, 2, 354, 6, ACCENT, z=5000),
        textbox_alinhado("em_anotacao", 84, 246, 338, 96, 6,
                         [[("DEZ/2022  ", FORTE, 9, ACCENT),
                           ("O STF julga as emendas de relator inconstitucionais. A partir de 2023 elas "
                            "somem da série.", TEXTO, 9, INK)]], alinhamento="right"),
        cartao_linha("em_nota_parcial", 32, 646, 600, 24, 7, "Despesas", "Nota do ano parcial",
                     "Nota: o ano corrente é parcial", tamanho=9),
        *bloco_apoio("em_apoio1", 852, 190, 8, "INDIVIDUAIS, 2022 → 2023", "Emendas", "Individuais 2022 para 2023",
                     "Variação do valor pago em emendas individuais de 2022 para 2023",
                     "Valor pago em emendas individuais, um ano contra o outro.",
                     cor_por_medida=("Emendas", "Cor da variação das individuais")),
        *bloco_apoio("em_apoio2", 852, 336, 11, "EMENDAS INDIVIDUAIS POR R$ 1 DE COTA", "Emendas",
                     "Emendas individuais por real de cota",
                     "Valor pago em emendas individuais para cada real de cota parlamentar",
                     ("Emendas", "Texto do recorte por real de cota")),
        *bloco_apoio("em_apoio3", 852, 482, 14, "PARTICIPAÇÃO DA SAÚDE NO VALOR PAGO", "Emendas",
                     "Participação da Saúde", "Participação da função Saúde no valor pago em emendas",
                     ("Emendas", "Texto da janela de três anos")),
    ]


def cor_medida(tabela, nome_medida):
    return {"solid": {"color": {"expr": medida(tabela, nome_medida)}}}


TODAS_AS_CELULAS = {"dataViewWildcard": {"matchingOption": 1}}


def cartao_linha(nome, x, y, w, h, ordem, tabela, nome_medida, alt, tamanho=11, cor_texto=MUTED, fonte=TEXTO,
                 fundo_titulo=PAPER):
    """Texto dinâmico alinhado à esquerda: forma transparente cujo título é a medida (o cartão clássico
    centraliza e o de várias linhas ignora fonte e cor no PBIR gerado)."""
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "basicShape",
            "objects": {
                "general": [{"properties": {"shapeType": lit("rectangle")}}],
                "fill": [{"properties": {"show": lit(False), "transparency": lit(100)}}],
                "line": [{"properties": {"show": lit(False), "transparency": lit(100), "weight": lit(0)}}],
            },
            "visualContainerObjects": {
                "general": [{"properties": {"altText": lit(alt)}}],
                "background": [{"properties": {"show": lit(False)}}],
                "title": [{"properties": {"show": lit(True), "text": {"expr": medida(tabela, nome_medida)},
                                          "fontColor": cor(cor_texto), "fontSize": lit(tamanho),
                                          "fontFamily": lit(fonte), "alignment": lit("left"),
                                          "titleWrap": lit(True), "background": cor(fundo_titulo)}}],
            },
            "drillFilterOtherVisuals": True,
        },
    }


def segmentador(nome, x, y, w, h, ordem, tabela, col, cabecalho, alt):
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [{**projecao(coluna(tabela, col), tabela, col), "active": True}]}}},
            "objects": {
                "data": [{"properties": {"mode": lit("Dropdown")}}],
                "header": [{"properties": {"show": lit(True), "text": lit(cabecalho), "fontColor": cor(MUTED), "textSize": lit(9)}}],
                "items": [{"properties": {"textSize": lit(10), "fontColor": cor(INK), "background": cor(SURFACE)}}],  # fundo da lista suspensa (sem ele abre branca)
                "selection": [{"properties": {"selectAllCheckboxEnabled": lit(True), "singleSelect": lit(False)}}],
            },
            "visualContainerObjects": {**_container(alt, fundo=True),  # sem raio: 20 px cortam a lista suspensa
                                       "border": [{"properties": {"show": lit(False)}}]},
            "drillFilterOtherVisuals": True,
        },
    }


def matriz_calor(nome, x, y, w, h, ordem, titulo, alt, linhas, colunas, valor, fundo, fonte, dica=None):
    """Matriz com o valor em texto e fundo/fonte por medida (research R4)."""
    lt, lc = linhas
    ct, cc = colunas
    vt, vm = valor
    ref_valor = f"{vt}.{vm}"
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "pivotTable",
            "query": {
                "queryState": {
                    "Rows": {"projections": [{**projecao(coluna(lt, lc), lt, lc), "active": True}]},
                    "Columns": {"projections": [{**projecao(coluna(ct, cc), ct, cc), "active": True}]},
                    "Values": {"projections": [projecao(medida(vt, vm), vt, vm)]},
                    **({"Tooltips": {"projections": [projecao(medida(*dica), *dica)]}} if dica else {}),
                },
                "sortDefinition": {"sort": [{"field": coluna(lt, lc), "direction": "Ascending"}], "isDefaultSort": True},
            },
            "objects": {
                "values": [
                    {"properties": {"fontSize": lit(11), "fontFamily": lit(TEXTO)}},
                    {"properties": {"backColor": cor_medida(*fundo), "fontColor": cor_medida(*fonte)},
                     "selector": {"data": [TODAS_AS_CELULAS], "metadata": ref_valor}},
                ],
                "columnFormatting": [{"properties": {"alignment": lit("Center")}, "selector": {"metadata": ref_valor}}],
                "subTotals": [{"properties": {"rowSubtotals": lit(False), "columnSubtotals": lit(False)}}],
                "columnHeaders": [{"properties": {"fontColor": cor(MUTED), "fontSize": lit(9), "alignment": lit("Center"),
                                                  "outlineStyle": lit(0), "backColor": cor(SURFACE)}}],
                "rowHeaders": [{"properties": {"fontColor": cor(MUTED), "fontSize": lit(10), "fontFamily": lit(TEXTO),
                                               "outlineStyle": lit(0), "backColor": cor(SURFACE)}}],
                "grid": [{"properties": {"gridVertical": lit(True), "gridVerticalColor": cor(SURFACE), "gridVerticalWeight": lit(3),
                                         "gridHorizontal": lit(True), "gridHorizontalColor": cor(SURFACE),
                                         "gridHorizontalWeight": lit(3), "rowPadding": lit(8), "outlineColor": cor(SURFACE)}}],
            },
            "visualContainerObjects": _container(alt, titulo, fundo=True),
            "drillFilterOtherVisuals": True,
        },
    }


def colunas_agrupadas(nome, x, y, w, h, ordem, titulo, alt, categoria, series):
    """series: lista de (tabela, medida, rótulo, cor fixa, medida de cor ou None)."""
    ct, cc = categoria
    pontos = []
    for t, m, _, fixa, cor_m in series:
        pontos.append({"properties": {"fill": cor(fixa)}, "selector": {"metadata": f"{t}.{m}"}})
        if cor_m:
            pontos.append({"properties": {"fill": cor_medida(t, cor_m)},
                           "selector": {"data": [TODAS_AS_CELULAS], "metadata": f"{t}.{m}"}})
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "clusteredColumnChart",
            "query": {
                "queryState": {
                    "Category": {"projections": [{**projecao(coluna(ct, cc), ct, cc), "active": True}]},
                    "Y": {"projections": [{**projecao(medida(t, m), t, m), "displayName": rot} for t, m, rot, _, _ in series]},
                },
                "sortDefinition": {"sort": [{"field": coluna(ct, cc), "direction": "Ascending"}], "isDefaultSort": True},
            },
            "objects": {
                "categoryAxis": [{"properties": {"axisType": lit("Categorical"), "showAxisTitle": lit(False),
                                                 "labelColor": cor(MUTED), "fontSize": lit(9)}}],
                "valueAxis": [{"properties": {"show": lit(False), "gridlineShow": lit(False)}}],
                "legend": [{"properties": {"show": lit(True), "position": lit("TopRight"), "showTitle": lit(False),
                                           "labelColor": cor(INK), "fontSize": lit(9)}}],
                # rótulo só na série de destaque (a última); com as duas séries os rótulos se sobrepõem
                # "show" vale para o gráfico; "showSeries" desliga as demais séries
                "labels": [{"properties": {"show": lit(True), "labelDisplayUnits": lit(1e6), "labelPrecision": lit(0),
                                           "labelPosition": lit("OutsideEnd"), "color": cor(INK), "fontSize": lit(7)}}] + [
                           {"properties": {"showSeries": lit(False)}, "selector": {"metadata": f"{t}.{m}"}}
                           for t, m, _, _, _ in series[:-1]],
                "dataPoint": pontos,
            },
            "visualContainerObjects": _container(alt, titulo, fundo=True),
            "drillFilterOtherVisuals": True,
        },
    }


def pagina_calendario():
    return faixa_e_rodape("ca", "Calendário da cota parlamentar",
                          "sm-gastos · Despesas × Calendário (competência) × Tipo de despesa · relatório rpt-gastos-parlamentares",
                          filtros=[("Partido", "Partido", "Partido"), ("UF", "Nome UF", "UF")]) + [
        textbox("ca_titulo", 32, 72, 900, 38, 3, [("O gasto tem calendário", TITULO, 17, INK)]),
        cartao_linha("ca_subtitulo", 32, 116, 920, 23, 4, "Despesas", "Subtítulo do calendário",
                     "Quanto dezembro gasta a mais que janeiro nos anos completos"),
        cartao_linha("ca_fatos", 32, 139, 920, 23, 5, "Despesas", "Fatos do calendário",
                     "Fatos que explicam os vales do mapa de calor"),
        segmentador("ca_tipo", 980, 102, 268, 56, 6, "Tipo de despesa", "Tipo despesa", "Tipo de despesa",
                    "Filtro de tipo de despesa para o mapa de calor"),
        secao("ca_secao_mapa", 32, 800, 650, "Gasto da cota mês a mês"),
        secao("ca_secao_divulgacao", 852, 396, 1050, "Divulgação na eleição de 2022"),
        matriz_calor("ca_matriz", 32, 190, 800, 426, 7, "Gasto da cota por mês, R$ milhões",
                     "Mapa de calor do gasto líquido da cota por mês e ano, do grafite (menor gasto) ao vermelho "
                     "(maior). Dezembro é o mês mais vermelho da maioria dos anos; o segundo trimestre de 2020 e os "
                     "meses de junho a setembro de 2022 ficam perto do grafite.",
                     ("Calendário", "Ano"), ("Calendário", "Mês abreviado"),
                     ("Despesas", "Valor da célula do mapa de calor"),
                     ("Despesas", "Cor de fundo do mapa de calor"), ("Despesas", "Cor da fonte do mapa de calor"),
                     dica=("Despesas", "Variação vs mesmo mês do ano anterior")),
        textbox("ca_legenda", 32, 620, 800, 22, 8,
                [[("●  ", TEXTO, 9, INK), ("Jun–set 2022: período eleitoral", TEXTO, 9, MUTED),
                  ("        ■  ", TEXTO, 9, INK), ("Abr–jun 2020: pandemia", TEXTO, 9, MUTED)]]),
        cartao_linha("ca_nota", 32, 646, 300, 24, 9, "Despesas", "Nota do ano parcial",
                     "Nota: o ano corrente é parcial", tamanho=9),
        textbox("ca_nota_tardia", 332, 644, 500, 26, 10,
                [("O último ano completo ainda recebe lançamentos de novembro e dezembro.", TEXTO, 9, MUTED)]),
        colunas_agrupadas("ca_divulgacao", 852, 190, 396, 286, 11, "Divulgação por mês, 2021 × 2022",
                          "Colunas do gasto com divulgação da atividade parlamentar por mês em 2021 e 2022. Em 2022 a "
                          "divulgação praticamente zera de junho a setembro, no período eleitoral.",
                          ("Calendário", "Mês abreviado"),
                          [("Despesas", "Divulgação 2021", "2021", CINZA, None),
                           ("Despesas", "Divulgação 2022", "2022", DESTAQUE, None)]),
        _com_ordem(textbox_alinhado("ca_eleicao", 1012, 300, 136, 22, 15,
                                    [("período eleitoral", FORTE, 9, ACCENT)], alinhamento="center",
                                    alt="Junho a setembro de 2022: período eleitoral"), 1150),
        *bloco_apoio("ca_apoio", 852, 490, 12, "DIVULGAÇÃO, PRIMEIRO → ÚLTIMO ANO COMPLETO", "Despesas",
                     "Crescimento da divulgação", "Crescimento do gasto com divulgação do primeiro ao último ano completo",
                     ("Despesas", "Texto do crescimento da divulgação"),
                     cor_por_medida=("Despesas", "Cor do crescimento da divulgação")),
    ]


def barras(nome, x, y, w, h, ordem, titulo, alt, categoria, valor, destaque, subtitulo=None, cor_base=CINZA,
           unidades=None, precisao=None, margem=40):
    """Barras horizontais por categoria, rótulo com o valor da medida, uma categoria em accent.
    subtitulo: texto fixo ou (tabela, medida) para subtítulo dinâmico."""
    ct, cc = categoria
    vt, vm = valor
    container = _container(alt, titulo, fundo=True)
    if subtitulo:
        texto = {"expr": medida(*subtitulo)} if isinstance(subtitulo, tuple) else lit(subtitulo)
        container["subTitle"] = [{"properties": {"show": lit(True), "text": texto, "fontColor": cor(MUTED),
                                                 "fontSize": lit(10)}}]
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "barChart",
            "query": {
                "queryState": {
                    "Category": {"projections": [{**projecao(coluna(ct, cc), ct, cc), "active": True}]},
                    "Y": {"projections": [projecao(medida(vt, vm), vt, vm)]},
                },
                "sortDefinition": {"sort": [{"field": medida(vt, vm), "direction": "Descending"}], "isDefaultSort": True},
            },
            "objects": {
                "categoryAxis": [{"properties": {"showAxisTitle": lit(False), "labelColor": cor(INK), "fontSize": lit(10),
                                                 "maxMarginFactor": lit(margem)}}],
                "valueAxis": [{"properties": {"show": lit(False), "gridlineShow": lit(False)}}],
                "labels": [{"properties": {"show": lit(True), "color": cor(INK), "fontSize": lit(10),
                                           **({"labelDisplayUnits": lit(unidades)} if unidades else {}),
                                           **({"labelPrecision": lit(precisao)} if precisao is not None else {})}}],
                "legend": [{"properties": {"show": lit(False)}}],
                "dataPoint": [{"properties": {"fill": cor(cor_base)}}] + (
                    [{"properties": {"fill": cor(DESTAQUE)}, "selector": _seletor_serie(ct, cc, destaque)}] if destaque else []),
            },
            "visualContainerObjects": container,
            "drillFilterOtherVisuals": True,
        },
    }


def pagina_confianca():
    return faixa_e_rodape("co", "Confiança no dado",
                          "sm-gastos · Emendas × Localidade · Despesas × Fornecedor · Verificações de qualidade · relatório rpt-gastos-parlamentares") + [
        cartao_linha("co_titulo", 32, 72, 1216, 38, 3, "Emendas", "Título da confiança",
                     "Título: parcela do valor pago em emendas sem município nem UF", tamanho=17, cor_texto=INK,
                     fonte=TITULO),
        textbox("co_subtitulo", 32, 118, 1216, 40, 4,
                [("O valor pago está lá, mas a localidade vem como Múltiplo. Esta página mostra o que o modelo "
                  "responde e o que ainda não responde.", TEXTO, 12, MUTED)]),
        secao("co_secao_lacunas", 32, 800, 450, "Lacunas do dado"),
        secao("co_secao_pipeline", 852, 396, 650, "Saúde do pipeline"),
        barras("co_localidade", 32, 190, 400, 426, 5, "Emendas pagas por localidade",
               "Barras da participação de cada nível de localidade no valor pago em emendas nos três últimos anos "
               "completos. Múltiplo, sem município nem UF, concentra a maior parte.",
               ("Localidade", "Nível localidade"), ("Emendas", "% do pago por localidade"), "Múltiplo",
               subtitulo=("Emendas", "Texto da janela de três anos")),
        barras("co_situacao", 448, 190, 384, 426, 6, "Cota por situação do fornecedor",
               "Barras da participação do gasto da cota por situação do fornecedor no Portal da Transparência: "
               "encontrado, não encontrado, não consultado e pessoa física.",
               ("Fornecedor", "Situação portal"), ("Despesas", "% do gasto por situação"), "Não encontrado",
               subtitulo="Todos os anos · situação no Portal da Transparência"),
        *bloco_apoio("co_qualidade", 852, 190, 7, "VERIFICAÇÕES DE QUALIDADE DA ÚLTIMA CARGA",
                     "Verificações de qualidade", "Texto da qualidade",
                     "Verificações de qualidade aprovadas na última carga da Gold",
                     ("Verificações de qualidade", "Data da última verificação"),
                     cor_por_medida=("Verificações de qualidade", "Cor da qualidade")),
        forma("co_sancoes_fundo", 852, 336, 396, 160, 10, SURFACE),
        textbox("co_sancoes_rotulo", 864, 346, 372, 22, 10, [("FORNECEDORES COM SANÇÃO", FORTE, 9, MUTED)]),
        cartao_numero("co_sancoes_numero", 864, 368, 372, 50, 11, "Despesas", "% do gasto com fornecedor sancionado",
                      "Participação do gasto da cota com fornecedores que têm sanção registrada"),
        cartao_linha("co_sancoes_texto", 864, 420, 372, 72, 12, "Despesas", "Texto das sanções",
                     "Quantos fornecedores têm sanção, quanto o maior concentra e a ressalva de data", tamanho=10,
                     fundo_titulo=SURFACE),
        forma("co_passos_fundo", 852, 510, 396, 106, 13, SURFACE),
        textbox("co_passos_rotulo", 864, 518, 372, 22, 13, [("PRÓXIMOS PASSOS DO PIPELINE", FORTE, 9, MUTED)]),
        cartao_linha("co_passos_fila", 864, 540, 372, 32, 14, "Despesas", "Texto da fila de fornecedores",
                     "Situação da fila de consulta de fornecedores ao Portal", tamanho=10, cor_texto=INK,
                     fundo_titulo=SURFACE),
        textbox("co_passos_localidade", 864, 574, 372, 38, 15,
                [("A localidade Múltiplo pede uma fonte complementar com os repasses por município.", TEXTO, 10, INK)]),
    ]


def _titulo_pequeno(c):
    c["title"][0]["properties"].update({"fontColor": cor(MUTED), "fontSize": lit(9), "fontFamily": lit(TEXTO)})
    c["padding"] = [{"properties": {p: lit(n) for p, n in (("top", 2), ("bottom", 8), ("left", 8), ("right", 8))}}]
    return c


def seletor_periodicidade(nome, x, y, w, h, ordem):
    """Segmentador em botões (Ano / Trimestre / Mês), seleção única, começa em Ano. Botões arredondados;
    o ativo em Blood Red com texto Ice Silver, como a aba atual do rodapé."""
    t, c = "Período", "Periodicidade"
    inteiro = lambda n: {"expr": {"Literal": {"Value": f"{n}L"}}}
    estado = lambda e: {"id": e}
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "advancedSlicerVisual",
            "query": {"queryState": {"Values": {"projections": [{**projecao(coluna(t, c), t, c), "active": True}]}}},
            "objects": {
                "shapeCustomRectangle": [{"properties": {"tileShape": lit("rectangleRounded"),
                                                         "rectangleRoundedCurve": inteiro(RAIO)},
                                          "selector": estado("default")}],
                "layout": [{"properties": {"style": lit("Cards"), "columnCount": inteiro(3), "rowCount": inteiro(1),
                                           "cellPadding": inteiro(6)}}],
                "padding": [{"properties": {"paddingLeft": inteiro(4), "paddingRight": inteiro(4)},
                             "selector": estado("default")}],
                "fillCustom": [{"properties": {"show": lit(True), "fillColor": cor(LINHA), "transparency": lit(0)},
                          "selector": estado("default")},
                         {"properties": {"fillColor": cor(ACO)}, "selector": estado("hover")},
                         *[{"properties": {"show": lit(True), "fillColor": cor(VERMELHO), "transparency": lit(0)},
                           "selector": estado(e)} for e in ("selection:selected",)]],
                "outline": [{"properties": {"show": lit(False)}, "selector": estado("default")}],
                "value": [{"properties": {"fontColor": cor(INK), "fontSize": lit(10), "fontFamily": lit(TEXTO),
                                          "horizontalAlignment": lit("center")},
                           "selector": estado("default")},
                          *[{"properties": {"fontColor": cor(GELO)}, "selector": estado(e)}
                            for e in ("selection:selected",)]],
                "general": [{"properties": {
                    # estado do segmentador (seleção inicial Ano); como filtro de visual esconderia as outras opções
                    "filter": {"filter": {"Version": 2, "From": [{"Name": "p", "Entity": t, "Type": 0}],
                        "Where": [{"Condition": {"In": {
                            "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "p"}}, "Property": c}}],
                            "Values": [[{"Literal": {"Value": "'Ano'"}}]]}}}]}}}}],
                "header": [{"properties": {"show": lit(True), "text": lit("Periodicidade"), "fontColor": cor(MUTED),
                                           "textSize": lit(9), "fontSize": lit(9)}}],
                "selection": [{"properties": {"singleSelect": lit(True),
                                              "strictSingleSelect": lit(True)}}],
            },
            # o segmentador em botões não desenha o cabeçalho: o rótulo vai no título do visual
            "visualContainerObjects": _titulo_pequeno(_container("Seletor de periodicidade: ano, trimestre ou mês",
                                                                 titulo="Periodicidade", fundo=True)),
            "drillFilterOtherVisuals": True,
        },
    }


def colunas_e_linha(nome, x, y, w, h, ordem, titulo, alt, categoria, colunas, linha, dicas):
    """Colunas (valor) com linha de variação no eixo secundário. colunas/linha: (tabela, medida, rótulo, cor)."""
    ct, cc = categoria
    serie = lambda t, m, r: {**projecao(medida(t, m), t, m), "displayName": r}
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "lineClusteredColumnComboChart",
            "query": {
                "queryState": {
                    "Category": {"projections": [{**projecao(coluna(ct, cc), ct, cc), "active": True}]},
                    "Y": {"projections": [serie(*colunas[:3])]},
                    "Y2": {"projections": [serie(*linha[:3])]},
                    "Tooltips": {"projections": [projecao(medida(t, m), t, m) for t, m in dicas]},
                },
                "sortDefinition": {"sort": [{"field": coluna(ct, cc), "direction": "Ascending"}], "isDefaultSort": True},
            },
            "objects": {
                "categoryAxis": [{"properties": {"axisType": lit("Categorical"), "showAxisTitle": lit(False),
                                                 "labelColor": cor(MUTED), "fontSize": lit(9)}}],
                "valueAxis": [{"properties": {"show": lit(False), "gridlineShow": lit(False), "secShow": lit(True),
                                              "secLabelColor": cor(MUTED), "secFontSize": lit(9),
                                              "secShowAxisTitle": lit(False)}}],
                "legend": [{"properties": {"show": lit(True), "position": lit("TopRight"), "showTitle": lit(False),
                                           "labelColor": cor(INK), "fontSize": lit(9)}}],
                "labels": [
                    {"properties": {"show": lit(True), "color": cor(INK), "fontSize": lit(8)}},
                    {"properties": {"labelDisplayUnits": lit(1e6), "labelPrecision": lit(0), "labelPosition": lit("InsideEnd"),
                                    "color": cor(INK)}, "selector": {"metadata": f"{colunas[0]}.{colunas[1]}"}},
                    {"properties": {"labelPosition": lit("Above"), "color": cor(INK), "enableBackground": lit(True),
                                    "backgroundColor": cor(SURFACE), "backgroundTransparency": lit(10)},
                     "selector": {"metadata": f"{linha[0]}.{linha[1]}"}},
                ],
                "lineStyles": [{"properties": {"strokeWidth": lit(3), "showMarker": lit(True), "markerSize": lit(4)}}],
                "dataPoint": [{"properties": {"fill": cor(colunas[3])}, "selector": {"metadata": f"{colunas[0]}.{colunas[1]}"}},
                              {"properties": {"fill": cor(linha[3])}, "selector": {"metadata": f"{linha[0]}.{linha[1]}"}}],
            },
            "visualContainerObjects": _container(alt, titulo, fundo=True),
            "drillFilterOtherVisuals": True,
        },
    }


def pagina_variacoes():
    return faixa_e_rodape("va", "Variações da cota parlamentar",
                          "sm-gastos · Despesas × Período (ano, trimestre, mês) · relatório rpt-gastos-parlamentares",
                          filtros=[("Tipo de despesa", "Tipo despesa", "Tipo de despesa"), ("Partido", "Partido", "Partido"), ("UF", "Nome UF", "UF")]) + [
        textbox("va_titulo", 32, 72, 860, 38, 3,
                [("Cada período contra o mesmo período do ano anterior", TITULO, 17, INK)]),
        textbox("va_subtitulo", 32, 118, 860, 44, 4,
                [("Escolha ano, trimestre ou mês. As colunas mostram o gasto líquido da cota; a linha, a variação "
                  "contra o mesmo período do ano anterior. O período em andamento fica sem variação.", TEXTO, 11, MUTED)]),
        seletor_periodicidade("va_periodicidade", 908, 86, 340, 80, 5),
        secao("va_secao_periodos", 32, 800, 550, "Gasto e variação por período"),
        secao("va_secao_comparacoes", 852, 396, 750, "Comparações com o ano anterior"),
        colunas_e_linha("va_colunas", 32, 190, 800, 446, 6, "Gasto da cota e variação contra o ano anterior",
                        "Colunas do gasto líquido da cota por período, na periodicidade escolhida, com uma linha da "
                        "variação percentual contra o mesmo período do ano anterior.",
                        ("Período", "Rótulo"),
                        ("Despesas", "Gasto no período", "Gasto líquido", VERMELHO),  # o combo usa dataColors[0] (Blood Red) de qualquer jeito
                        ("Despesas", "Variação vs ano anterior", "Variação vs ano anterior", INK),
                        [("Despesas", "Gasto no mesmo período do ano anterior")]),
        cartao_linha("va_nota", 32, 646, 600, 24, 7, "Despesas", "Nota do ano parcial",
                     "Nota: o ano corrente é parcial", tamanho=9),
        *bloco_apoio("va_ultimo", 852, 190, 8, "ÚLTIMO PERÍODO COMPLETO", "Despesas", "Último período completo, variação",
                     "Variação do último período completo contra o mesmo período do ano anterior",
                     ("Despesas", "Texto do último período completo"),
                     cor_por_medida=("Despesas", "Cor da variação do último período")),
        *bloco_apoio("va_acumulado", 852, 336, 11, "ACUMULADO NO ANO", "Despesas", "Acumulado no ano, variação",
                     "Variação do gasto acumulado no ano até o último mês completo contra o mesmo intervalo do ano anterior",
                     ("Despesas", "Texto do acumulado no ano"),
                     cor_por_medida=("Despesas", "Cor da variação do acumulado")),
        forma("va_aviso_fundo", 852, 482, 396, 132, 14, SURFACE),
        textbox("va_aviso_rotulo", 864, 492, 372, 22, 14, [("COMO LER", FORTE, 9, MUTED)]),
        textbox("va_aviso_texto", 864, 516, 372, 92, 15,
                [("O último mês completo ainda pode receber lançamentos atrasados da Câmara. Em ano de eleição a "
                  "divulgação some de junho a setembro, o que derruba a comparação desses meses.", TEXTO, 10, INK)]),
    ]


def seletor_ano(nome, x, y, w, h, ordem, padrao):
    """Lista suspensa de ano, seleção única, começando no último ano completo."""
    t, c = "Calendário", "Ano"
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [{**projecao(coluna(t, c), t, c), "active": True}]}}},
            "objects": {
                "data": [{"properties": {"mode": lit("Dropdown")}}],
                "general": [{"properties": {"filter": {"filter": {
                    "Version": 2, "From": [{"Name": "c", "Entity": t, "Type": 0}],
                    "Where": [{"Condition": {"In": {
                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "c"}}, "Property": c}}],
                        "Values": [[{"Literal": {"Value": f"{padrao}L"}}]]}}}]}}}}],
                "header": [{"properties": {"show": lit(True), "text": lit("Ano"), "fontColor": cor(MUTED), "textSize": lit(9)}}],
                "items": [{"properties": {"textSize": lit(10), "fontColor": cor(INK), "background": cor(SURFACE)}}],  # fundo da lista suspensa (sem ele abre branca)
                "selection": [{"properties": {"selectAllCheckboxEnabled": lit(False), "singleSelect": lit(True),
                                              "strictSingleSelect": lit(True)}}],
            },
            "visualContainerObjects": _container("Seletor de ano dos indicadores e rankings", fundo=True),
            "drillFilterOtherVisuals": True,
        },
    }


def indicador(prefixo, x, y, w, ordem, rotulo, tabela, nome_medida, alt, texto, unidades=None, precisao=None,
              cor_texto_medida=None):
    """Cartão compacto da faixa de indicadores: rótulo, número e uma linha de contexto (medida)."""
    numero = cartao_numero(f"{prefixo}_numero", x + 12, y + 26, w - 24, 36, ordem + 1, tabela, nome_medida, alt, tamanho=22)
    props = numero["visual"]["objects"]["labels"][0]["properties"]
    if unidades:
        props["labelDisplayUnits"] = lit(unidades)
    if precisao is not None:
        props["labelPrecision"] = lit(precisao)
    contexto = cartao_texto(f"{prefixo}_texto", x + 12, y + 62, w - 24, 22, ordem + 2, tabela, texto,
                            f"Contexto do indicador: {rotulo.lower()}", tamanho=9)
    if cor_texto_medida:  # formatação condicional: verde quando sobe, vermelho quando cai
        contexto["visual"]["objects"]["labels"][0]["properties"]["color"] = cor_medida(*cor_texto_medida)
    return [
        forma(f"{prefixo}_fundo", x, y, w, 88, ordem, SURFACE),
        textbox(f"{prefixo}_rotulo", x + 12, y + 6, w - 24, 20, ordem, [(rotulo, FORTE, 9, MUTED)]),
        numero,
        contexto,
    ]


def pagina_quem_gasta():
    sub_ano = ("Despesas", "Texto do ano selecionado")
    return faixa_e_rodape("qg", "Quem gasta a cota parlamentar",
                          "sm-gastos · Despesas × Partido × UF × Tipo de despesa (deputados, sem lideranças) · relatório rpt-gastos-parlamentares",
                          filtros=[("Tipo de despesa", "Tipo despesa", "Tipo de despesa"), ("UF", "Região", "Região")]) + [
        cartao_linha("qg_titulo", 32, 72, 930, 38, 3, "Despesas", "Título dos rankings",
                     "Título: partido que liderou o gasto da cota no ano escolhido", tamanho=17, cor_texto=INK, fonte=TITULO),
        cartao_linha("qg_subtitulo", 32, 118, 920, 44, 4, "Despesas", "Subtítulo dos rankings",
                     "Faixa do gasto por deputado entre partidos e entre UFs", tamanho=11),
        seletor_ano("qg_ano", 968, 98, 280, 64, 5, 2025),
        secao("qg_secao_visao", 32, 1216, 550, "Visão geral do ano"),
        *indicador("qg_gasto", 32, 190, 292, 6, "GASTO DA COTA", "Despesas", "Gasto dos deputados",
                   "Gasto líquido da cota dos deputados no ano", "Texto da variação do gasto no ano", unidades=1e6, precisao=1,
                   cor_texto_medida=("Despesas", "Cor da variação do gasto no ano")),
        *indicador("qg_deputados", 340, 190, 292, 9, "DEPUTADOS COM DESPESA", "Despesas", "Deputados com despesa",
                   "Deputados com alguma despesa na cota no ano", "Texto dos deputados com despesa"),
        *indicador("qg_medio", 648, 190, 292, 12, "GASTO MÉDIO POR DEPUTADO", "Despesas", "Gasto médio por deputado",
                   "Gasto médio da cota por deputado no ano", "Texto da variação do gasto médio", unidades=1e3, precisao=0,
                   cor_texto_medida=("Despesas", "Cor da variação do gasto médio")),
        *indicador("qg_tipo", 956, 190, 292, 15, "MAIOR TIPO DE DESPESA", "Despesas", "Participação do maior tipo de despesa",
                   "Participação do maior tipo de despesa no gasto da cota", "Maior tipo de despesa"),
        secao("qg_secao_rankings", 32, 1216, 1750, "Rankings", y=290),
        barras("qg_partidos_total", 32, 316, 392, 360, 18, "Partidos que mais gastam",
               "Barras dos dez partidos com maior gasto da cota no ano escolhido, considerando o partido da linha da despesa.",
               ("Partido", "Partido"), ("Despesas", "Gasto, top 10 partidos"), None, subtitulo=sub_ano,
               cor_base=SERIE, unidades=1e6, precisao=1),
        barras("qg_partidos_deputado", 444, 316, 392, 360, 19, "Gasto por deputado, por partido",
               "Barras dos dez partidos com maior gasto médio por deputado no ano escolhido, entre os partidos com dez "
               "deputados ou mais.",
               ("Partido", "Partido"), ("Despesas", "Gasto por deputado, top 10 partidos"), None,
               subtitulo="Partidos com dez deputados ou mais", cor_base=SERIE, unidades=1e3, precisao=0),
        barras("qg_ufs_deputado", 856, 316, 392, 360, 20, "Gasto por deputado, por UF",
               "Barras das dez UFs com maior gasto médio da cota por deputado no ano escolhido.",
               ("UF", "Nome UF"), ("Despesas", "Gasto por deputado, top 10 UFs"), None,
               subtitulo=sub_ano, cor_base=SERIE, unidades=1e3, precisao=0),
    ]


def pagina_para_onde_vai():
    return faixa_e_rodape("po", "Para onde vai o dinheiro",
                          "sm-gastos · Despesas × Tipo de despesa · Emendas × Deputado (partido atual) · relatório rpt-gastos-parlamentares",
                          filtros=[("Deputado", "Sigla partido atual", "Partido do deputado"),
                                   ("Deputado", "Sigla UF atual", "UF do deputado")]) + [
        cartao_linha("po_titulo", 32, 72, 930, 38, 3, "Despesas", "Título de para onde vai",
                     "Título: tipo de despesa com maior participação na cota no ano escolhido", tamanho=17, cor_texto=INK,
                     fonte=TITULO),
        cartao_linha("po_subtitulo", 32, 118, 920, 44, 4, "Emendas", "Subtítulo de para onde vai",
                     "Faixa do valor de emendas individuais por deputado entre partidos", tamanho=11),
        seletor_ano("po_ano", 968, 98, 280, 64, 5, 2025),
        secao("po_secao_tipos", 32, 600, 550, "Cota parlamentar por tipo de despesa"),
        secao("po_secao_emendas", 652, 596, 750, "Emendas individuais por partido do autor"),
        barras("po_tipos", 32, 190, 600, 450, 6, "Tipos de despesa que mais pesam",
               "Barras dos dez tipos de despesa com maior participação no gasto da cota dos deputados no ano escolhido.",
               ("Tipo de despesa", "Tipo despesa"), ("Despesas", "Participação no gasto, top 10 tipos"), None,
               subtitulo=("Despesas", "Texto do ano selecionado"), cor_base=SERIE, precisao=1, margem=60),
        textbox("po_nota_tipos", 32, 646, 600, 40, 7,
                [("Gasto líquido dos deputados, sem lideranças. Os nomes dos tipos são os publicados pela Câmara.",
                  TEXTO, 9, MUTED)]),
        barras("po_emendas_total", 652, 190, 290, 450, 8, "Valor pago, total",
               "Barras dos dez partidos com maior valor pago em emendas individuais no ano escolhido, pelo partido atual do autor.",
               ("Deputado", "Sigla partido atual"), ("Emendas", "Emendas individuais, top 10 partidos"), None,
               subtitulo=("Despesas", "Texto do ano selecionado"), cor_base=SERIE, unidades=1e9, precisao=1),
        barras("po_emendas_autor", 958, 190, 290, 450, 9, "Valor pago por deputado",
               "Barras do valor pago em emendas individuais por deputado autor, em todos os partidos com dez autores ou mais.",
               ("Deputado", "Sigla partido atual"), ("Emendas", "Emendas por autor, partidos com dez autores"), None,
               subtitulo="Partidos com dez autores ou mais", cor_base=SERIE, unidades=1e6, precisao=1),
        cartao_linha("po_cobertura", 652, 646, 596, 40, 10, "Emendas", "Texto da cobertura das emendas",
                     "Parcela do valor de emendas individuais ligada a um deputado", tamanho=9),
    ]


def seletor_deputado(nome, x, y, w, h, ordem, padrao):
    """Lista suspensa de deputado com busca, seleção única, só membros do tipo Deputado (sem lideranças)."""
    t, c = "Deputado", "Nome parlamentar"
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "slicer",
            "query": {"queryState": {"Values": {"projections": [{**projecao(coluna(t, c), t, c), "active": True}]}},
                      "sortDefinition": {"sort": [{"field": coluna(t, c), "direction": "Ascending"}]}},
            "objects": {
                "data": [{"properties": {"mode": lit("Dropdown")}}],
                "general": [{"properties": {"selfFilterEnabled": lit(True), "filter": {"filter": {
                    "Version": 2, "From": [{"Name": "d", "Entity": t, "Type": 0}],
                    "Where": [{"Condition": {"In": {
                        "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "d"}}, "Property": c}}],
                        "Values": [[{"Literal": {"Value": "'" + padrao.replace("'", "''") + "'"}}]]}}}]}}}}],
                "header": [{"properties": {"show": lit(True), "text": lit("Deputado"), "fontColor": cor(MUTED), "textSize": lit(9)}}],
                "items": [{"properties": {"textSize": lit(10), "fontColor": cor(INK), "background": cor(SURFACE)}}],  # fundo da lista suspensa (sem ele abre branca)
                "selection": [{"properties": {"selectAllCheckboxEnabled": lit(False), "singleSelect": lit(True),
                                              "strictSingleSelect": lit(True)}}],
            },
            "visualContainerObjects": _container("Seletor do deputado, com busca pelo nome parlamentar", fundo=True),
            "drillFilterOtherVisuals": True,
        },
        # filtro do visual: a lista mostra só deputados (as lideranças ficam fora)
        "filterConfig": {"filters": [{
            "name": "so_deputados", "type": "Categorical",
            "field": coluna(t, "Tipo membro"),
            "filter": {"Version": 2, "From": [{"Name": "d", "Entity": t, "Type": 0}],
                       "Where": [{"Condition": {"In": {
                           "Expressions": [{"Column": {"Expression": {"SourceRef": {"Source": "d"}}, "Property": "Tipo membro"}}],
                           "Values": [[{"Literal": {"Value": "'Deputado'"}}]]}}}]}}]},
    }


def pagina_por_deputado():
    cab = faixa_e_rodape("pd", "Por deputado",
                         "sm-gastos · Despesas × Deputado × Tipo de despesa · Emendas × Função × Localidade · "
                         "sem nomes de fornecedores · relatório rpt-gastos-parlamentares")
    for v in cab:
        if v["name"] == "pd_secao":
            v["position"]["width"] = 340
    ano = seletor_ano("pd_ano", 884, 12, 96, 50, 2, 2025)
    ano["visual"]["visualContainerObjects"] = _container("Seletor de ano da página por deputado", fundo=True)
    perfil = indicador("pd_perfil", 32, 190, 292, 6, "DEPUTADO", "Despesas", "Deputado selecionado",
                       "Nome parlamentar do deputado escolhido", "Perfil do deputado")
    perfil[2]["visual"]["objects"]["labels"][0]["properties"]["fontSize"] = lit(16)
    mes = colunas_agrupadas(
        "pd_mes", 32, 316, 520, 360, 18, "Gasto da cota por mês, R$ mil",
        "Colunas do gasto da cota do deputado escolhido em cada mês do ano escolhido, ao lado do mesmo mês do ano anterior.",
        ("Calendário", "Mês abreviado"),
        [("Despesas", "Gasto da cota no ano anterior", "Ano anterior", CINZA, None),
         ("Despesas", "Gasto da cota no ano", "Ano escolhido", SERIE, None)])
    mes["visual"]["objects"]["labels"][0]["properties"]["labelDisplayUnits"] = lit(1e3)
    return cab + [
        _com_ordem(seletor_deputado("pd_deputado", 676, 12, 200, 50, 2, "Acácio Favacho"), 205),
        _com_ordem(ano, 208),
        cartao_linha("pd_titulo", 32, 72, 1216, 38, 3, "Despesas", "Título do deputado",
                     "Título: gasto da cota do deputado escolhido no ano e comparação com a média", tamanho=17,
                     cor_texto=INK, fonte=TITULO),
        cartao_linha("pd_subtitulo", 32, 118, 1216, 44, 4, "Emendas", "Subtítulo do deputado",
                     "Maior tipo de despesa da cota e resumo das emendas individuais do deputado escolhido", tamanho=11),
        secao("pd_secao_visao", 32, 1216, 550, "Visão do ano"),
        *perfil,
        *indicador("pd_gasto", 340, 190, 292, 9, "GASTO DA COTA", "Despesas", "Gasto dos deputados",
                   "Gasto líquido da cota do deputado no ano", "Texto da variação do gasto no ano", unidades=1e3, precisao=1,
                   cor_texto_medida=("Despesas", "Cor da variação do gasto no ano")),
        *indicador("pd_media", 648, 190, 292, 12, "CONTRA A MÉDIA DOS DEPUTADOS", "Despesas", "Gasto contra a média",
                   "Quanto o deputado gastou acima ou abaixo da média dos deputados no ano", "Texto da média dos deputados"),
        *indicador("pd_emendas", 956, 190, 292, 15, "EMENDAS INDIVIDUAIS PAGAS", "Emendas", "Emendas individuais pago",
                   "Valor pago no ano em emendas individuais ligadas ao deputado", "Texto das emendas do deputado",
                   unidades=1e6, precisao=1, cor_texto_medida=("Emendas", "Cor da variação das emendas")),
        secao("pd_secao_mes", 32, 520, 1750, "Cota mês a mês", y=290),
        secao("pd_secao_tipos", 568, 376, 1850, "Tipos de despesa", y=290),
        secao("pd_secao_emendas", 960, 288, 1950, "Emendas individuais", y=290),
        mes,
        barras("pd_tipos", 568, 316, 376, 360, 19, "Peso no gasto do ano",
               "Barras da participação de cada tipo de despesa no gasto da cota do deputado escolhido no ano.",
               ("Tipo de despesa", "Tipo despesa"), ("Despesas", "% do gasto do deputado por tipo"), None,
               cor_base=SERIE, precisao=1, margem=70),
        barras("pd_funcao", 960, 316, 288, 172, 20, "Valor pago por função",
               "Barras da participação de cada função no valor pago em emendas individuais do deputado no ano.",
               ("Função", "Função"), ("Emendas", "% das emendas individuais"), None, cor_base=SERIE),
        barras("pd_localidade", 960, 504, 288, 172, 21, "Onde o dinheiro chega",
               "Barras da participação de cada nível de localidade no valor pago em emendas individuais do deputado. "
               "Múltiplo indica que o Portal não informa o município.",
               ("Localidade", "Nível localidade"), ("Emendas", "% das emendas individuais"), None, cor_base=SERIE,
               subtitulo="Múltiplo: o Portal não informa o município"),
    ]


def botao_pagina(nome, x, y, w, h, ordem, texto, destino, alt):
    """Botão nativo (actionButton) que navega para outra página do relatório."""
    padrao, foco = {"id": "default"}, {"id": "hover"}
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "actionButton",
            # "show" vale para todos os estados (sem seletor); cor, texto e transparência vão por estado
            "objects": {
                "icon": [{"properties": {"show": lit(False)}},
                         {"properties": {"shapeType": lit("blank")}, "selector": padrao}],
                "text": [{"properties": {"show": lit(True)}},
                         {"properties": {"text": lit(texto), "fontColor": cor(OBSIDIAN), "fontSize": lit(11),
                                         "fontFamily": lit(FORTE), "horizontalAlignment": lit("center")},
                          "selector": padrao},
                         {"properties": {"text": lit(texto), "fontColor": cor(OBSIDIAN)}, "selector": foco}],
                "fill": [{"properties": {"show": lit(True)}},
                         {"properties": {"fillColor": cor(INK), "transparency": lit(0)}, "selector": padrao},
                         {"properties": {"fillColor": cor(ACCENT), "transparency": lit(0)}, "selector": foco}],
                "outline": [{"properties": {"show": lit(False)}}],
            },
            "visualContainerObjects": {
                **_container(alt),
                "visualLink": [{"properties": {"show": lit(True), "type": lit("PageNavigation"),
                                               "navigationSection": lit(destino)}}],
            },
            "drillFilterOtherVisuals": True,
        },
    }


def cartao_data(nome, x, y, w, h, fundo=GRAFITE):
    """Data dos dados em destaque: pílula grafite com texto Ice Silver (cerca de 15:1)."""
    v = _com_ordem(cartao_texto(nome, x, y, w, h, 2, "Despesas", "Texto da data dos dados",
                                "Data dos dados que o modelo está lendo", tamanho=9, cor_texto=GELO, fonte=FORTE), 250)
    v["visual"]["visualContainerObjects"]["background"] = [
        {"properties": {"show": lit(True), "color": cor(fundo), "transparency": lit(0)}}]
    v["visual"]["visualContainerObjects"]["border"] = [
        {"properties": {"show": lit(True), "color": cor(fundo), "radius": lit(h // 2)}}]
    return v


def botao_voltar(nome, x, y, w, h):
    """Botão de contorno que volta para a capa."""
    v = _com_ordem(botao_pagina(nome, x, y, w, h, 2, "←  Capa", "capa", "Voltar para a capa"), 245)
    o = v["visual"]["objects"]
    o["text"][1]["properties"].update({"fontColor": cor(INK), "fontSize": lit(9)})
    o["text"][2]["properties"]["fontColor"] = cor(INK)
    o["fill"][1]["properties"]["fillColor"] = cor(SURFACE)
    o["fill"][2]["properties"]["fillColor"] = cor(PAPER)
    o["outline"] = [{"properties": {"show": lit(True)}},
                    {"properties": {"lineColor": cor(CINZA), "weight": lit(1), "roundEdge": lit(h // 2)},
                     "selector": {"id": "default"}}]
    return v


# Seções da capa e as páginas de cada uma: (prefixo dos visuais, nome da página, rótulo da aba, largura).
# A barra do rodapé mostra só as abas da seção da página atual.
SECOES = [
    ("Visão geral", [("em", "emendas", "Emendas", 72), ("ca", "calendario", "Calendário", 84),
                     ("va", "variacoes", "Variações", 80), ("co", "confianca", "Confiança", 80)]),
    ("Por partido", [("qg", "quem_gasta", "Quem gasta", 86), ("po", "para_onde_vai", "Para onde vai", 96)]),
    ("Por deputado", [("pd", "por_deputado", "Por deputado", 96)]),
]


def barra_navegacao(prefixo, x=32, y=688, h=26, espaco=6):
    """Abas no rodapé: botões para as outras páginas e a página atual em destaque (não clicável)."""
    secao_nome, abas = next((n, a) for n, a in SECOES if any(pref == prefixo for pref, *_ in a))
    vis = [_com_ordem(textbox(f"{prefixo}_nav_secao", x, y, 96, h, 98, [(secao_nome.upper(), FORTE, 8, ACCENT)],
                              alt=f"Seção: {secao_nome}"), 9790)]
    x += 100
    for i, (pref, pagina, rotulo, w) in enumerate(abas):
        nome = f"{prefixo}_nav_{pagina}"
        if pref == prefixo:
            # aba ativa: Blood Red com texto Ice Silver (6,4:1), como a opção ativa da periodicidade
            atual = textbox_alinhado(nome, x, y, w, h, 98, [(rotulo, FORTE, 8, GELO)], alinhamento="center",
                                     alt=f"Página atual: {rotulo}")
            atual["visual"]["visualContainerObjects"]["background"] = [
                {"properties": {"show": lit(True), "color": cor(VERMELHO), "transparency": lit(0)}}]
            atual["visual"]["visualContainerObjects"]["border"] = [
                {"properties": {"show": lit(True), "color": cor(VERMELHO), "radius": lit(RAIO)}}]
            vis.append(_com_ordem(atual, 9800 + i))
        else:
            b = _com_ordem(botao_pagina(nome, x, y, w, h, 98, rotulo, pagina, f"Ir para a página {rotulo}"), 9800 + i)
            o = b["visual"]["objects"]
            o["text"][1]["properties"].update({"fontColor": cor(INK), "fontSize": lit(8)})
            o["text"][2]["properties"]["fontColor"] = cor(INK)
            o["fill"][1]["properties"]["fillColor"] = cor(SURFACE)
            o["fill"][2]["properties"]["fillColor"] = cor(LINHA)
            o["outline"] = [{"properties": {"show": lit(True)}},
                            {"properties": {"lineColor": cor(CINZA), "weight": lit(1)}, "selector": {"id": "default"}}]
            vis.append(b)
        x += w + espaco
    return vis, x


def opcao_capa(prefixo, x, ordem, titulo, descricao, paginas, botao, destino):
    """Cartão de escolha da capa (Dark Premium): bloco grafite, título Ice Silver, texto prata e botão claro."""
    y, w = 300, 368
    b = botao_pagina(f"{prefixo}_botao", x + 24, y + 232, 220, 44, ordem + 3, botao, destino, f"Abrir {titulo.lower()}")
    o = b["visual"]["objects"]
    o["text"][1]["properties"]["fontColor"] = cor(OBSIDIAN)
    o["text"][2]["properties"]["fontColor"] = cor(OBSIDIAN)
    o["fill"][1]["properties"]["fillColor"] = cor(GELO)
    o["fill"][2]["properties"]["fillColor"] = cor(PRATA)
    return [
        forma(f"{prefixo}_fundo", x, y, w, 300, ordem, GRAFITE, z=20),
        textbox(f"{prefixo}_titulo", x + 20, y + 22, w - 40, 40, ordem, [(titulo, FORTE, 20, GELO)]),
        textbox(f"{prefixo}_descricao", x + 20, y + 70, w - 40, 110, ordem + 1, [(descricao, TEXTO, 11, PRATA)]),
        textbox(f"{prefixo}_paginas", x + 20, y + 186, w - 40, 36, ordem + 2, [(paginas.upper(), FORTE, 8, PRATA)]),
        b,
    ]


def pagina_capa():
    """Capa Dark Premium (guia §8.4): wordmark, título com filete vermelho, subtítulo, data e as três visões.
    O fundo Obsidian vem do page.json da capa (FUNDO_CAPA)."""
    return [
        # logo principal (guia §3.2): monograma e wordmark lado a lado
        logo("capa_logo", 60, 36, 80, 72, 1),
        forma("capa_logo_filete", 150, 50, 2, 44, 2, VERMELHO, z=50),
        wordmark("capa_wordmark", 162, 52, 260, 44, 1, 20, PRATA),
        cartao_data("capa_data", 1040, 58, 176, 32),
        forma("capa_filete", 52, 152, 2, 88, 2, VERMELHO, z=50),
        textbox("capa_secao", 64, 150, 900, 24, 2, [("RELATÓRIO", FORTE, 9, PRATA)]),
        textbox("capa_titulo", 64, 172, 900, 64, 3, [("Gastos parlamentares", DISPLAY, 36, GELO)]),
        textbox("capa_subtitulo", 64, 240, 900, 44, 4,
                [("Cota parlamentar da Câmara dos Deputados e emendas pagas pelo Portal da Transparência. "
                  "Escolha por onde começar.", TEXTO, 12, PRATA)]),
        *opcao_capa("capa_geral", 64, 10, "Visão geral",
                    "Como o dinheiro se move no tempo: emendas por tipo, o calendário da cota, variações contra o "
                    "ano anterior e a qualidade do dado.",
                    "Emendas · Calendário · Variações · Confiança no dado", "Abrir visão geral  →", "emendas"),
        *opcao_capa("capa_partido", 456, 20, "Por partido",
                    "Quais partidos e UFs mais gastam a cota, quanto isso dá por deputado e quanto cada partido "
                    "recebe em emendas individuais.",
                    "Quem gasta · Para onde vai", "Abrir por partido  →", "quem_gasta"),
        *opcao_capa("capa_deputado", 848, 30, "Por deputado",
                    "Escolha um deputado e veja o gasto da cota mês a mês, os tipos de despesa e as emendas "
                    "individuais ligadas a ele.",
                    "Por deputado", "Escolher deputado  →", "por_deputado"),
        textbox("capa_rodape", 64, 650, 1152, 24, 99,
                [("Fontes: Câmara dos Deputados (cota parlamentar) e Portal da Transparência (emendas). "
                  "Modelo sm-gastos, Microsoft Fabric · relatório rpt-gastos-parlamentares", TEXTO, 8, PRATA)]),
    ]


# Fundo da capa (page.json): Obsidian na página e na área em volta.
FUNDO_CAPA = {k: [{"properties": {"color": cor(OBSIDIAN), "transparency": lit(0)}}] for k in ("background", "outspace")}


# --- páginas ---

def wordmark(nome, x, y, w, h, ordem, tamanho, cor_texto, alinhamento=None):
    """Wordmark DANPNHR em texto (guia §3.2), ao lado do monograma na capa."""
    partes = [("DANPNHR", DISPLAY, tamanho, cor_texto)]
    if alinhamento:
        return textbox_alinhado(nome, x, y, w, h, ordem, partes, alinhamento=alinhamento, alt="DANPNHR")
    return textbox(nome, x, y, w, h, ordem, partes, alt="DANPNHR")


def logo(nome, x, y, w, h, ordem):
    """Monograma DANPNHR (imagem registrada em RegisteredResources), ajustado à caixa sem distorcer."""
    return {
        "name": nome,
        "position": _pos(x, y, w, h, ordem),
        "visual": {
            "visualType": "image",
            "objects": {
                "general": [{"properties": {"imageUrl": {"expr": {"ResourcePackageItem": {
                    "PackageName": "RegisteredResources", "PackageType": 1, "ItemName": LOGO.name}}}}}],
                "imageScaling": [{"properties": {"imageScalingType": lit("Fit")}}],
            },
            "visualContainerObjects": _container("Monograma DANPNHR"),
            "drillFilterOtherVisuals": True,
        },
    }


def faixa_e_rodape(prefixo, titulo_pagina, rodape, filtros=()):
    """Cabeçalho em cartão grafite nas margens do conteúdo (monograma, título da página, filtros, data) e rodapé técnico.
    filtros: (tabela, coluna, cabeçalho) de listas suspensas, alinhadas à direita antes da data."""
    largura = 180 if len(filtros) <= 2 else 132
    x0 = 980 - len(filtros) * largura - (len(filtros) - 1) * 8
    listas = [_com_ordem(segmentador(f"{prefixo}_filtro_{i}", x0 + i * (largura + 8), 12, largura, 50, 2, t, c, cab,
                                     f"Filtro de {cab.lower()}"), 210 + i * 10)
              for i, (t, c, cab) in enumerate(filtros)]
    _nav, _x_rodape = barra_navegacao(prefixo)
    return listas + [
        forma(f"{prefixo}_cabecalho", 32, 8, 1216, 64, 1, SURFACE, z=1),  # nas margens do conteúdo
        # monograma centrado na altura do cartão (y 40), com o filete logo depois
        logo(f"{prefixo}_logo", 52, 18, 48, 44, 1),
        forma(f"{prefixo}_filete", 116, 18, 2, 36, 2, VERMELHO, z=50),
        textbox(f"{prefixo}_secao", 128, 11, 420 if filtros else 820, 50, 2,
                [("RELATÓRIO GASTOS PARLAMENTARES", FORTE, 8, ACCENT), (titulo_pagina, TITULO, 17, INK)]),
        botao_voltar(f"{prefixo}_voltar", 990, 20, 74, 32),
        cartao_data(f"{prefixo}_data", 1072, 20, 164, 32, fundo=OBSIDIAN),
        *_nav,
        textbox(f"{prefixo}_rodape", _x_rodape + 8, 686, 1248 - _x_rodape - 8, 30, 99, [(rodape, TEXTO, 7, MUTED)]),
    ]


PAGINAS = [
    {"name": "capa", "displayName": "Capa", "visuals": pagina_capa()},
    {"name": "emendas", "displayName": "Emendas", "visuals": pagina_emendas(),
     "interacoes": [("em_filtro_0", alvo) for alvo in
                    ("em_apoio2_numero", "em_apoio2_texto", "em_apoio3_numero", "em_apoio3_texto")]},
    {"name": "calendario", "displayName": "Calendário", "visuals": pagina_calendario()},
    {"name": "variacoes", "displayName": "Variações", "visuals": pagina_variacoes()},
    {"name": "quem_gasta", "displayName": "Quem gasta", "visuals": pagina_quem_gasta()},
    {"name": "para_onde_vai", "displayName": "Para onde vai", "visuals": pagina_para_onde_vai()},
    {"name": "por_deputado", "displayName": "Por deputado", "visuals": pagina_por_deputado()},
    {"name": "confianca", "displayName": "Confiança no dado", "visuals": pagina_confianca()},
]


def _valor(expr):
    return expr["solid"]["color"]["expr"]["Literal"]["Value"].strip("'")


def arredondar_botao(v):
    """Botão com cantos de RAIO px: o preenchimento do actionButton é sempre quadrado (roundEdge não
    renderiza), então fundo e contorno vão para o contêiner, que aceita raio, e o preenchimento fica
    transparente. O estado de foco (hover) troca a cor do texto: Blood Red no botão claro, Ember no escuro."""
    o = v["visual"]["objects"]
    fundo = _valor(o["fill"][1]["properties"]["fillColor"])
    contorno = fundo
    if o["outline"][0]["properties"]["show"] == lit(True) and len(o["outline"]) > 1:
        contorno = _valor(o["outline"][1]["properties"]["lineColor"])
    for estado in o["fill"][1:]:
        estado["properties"]["transparency"] = lit(100)
    o["outline"] = [{"properties": {"show": lit(False)}}]
    o["text"][2]["properties"]["fontColor"] = cor(VERMELHO if fundo in (GELO, PRATA) else EMBER)
    c = v["visual"]["visualContainerObjects"]
    c["background"] = [{"properties": {"show": lit(True), "color": cor(fundo), "transparency": lit(0)}}]
    c["border"] = [{"properties": {"show": lit(True), "color": cor(contorno), "radius": lit(RAIO)}}]


for _p in PAGINAS:
    for _v in _p["visuals"]:
        if _v["visual"]["visualType"] == "actionButton":
            arredondar_botao(_v)


def escrever(caminho: Path, dados) -> None:
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    raiz = SAIDA / "rpt-gastos-parlamentares.Report"
    if raiz.exists():
        shutil.rmtree(raiz)
    escrever(raiz / "definition.pbir", {
        "$schema": f"{SCHEMA}/definitionProperties/2.0.0/schema.json",
        "version": "4.0",
        "datasetReference": {"byConnection": {"connectionString": (
            f'Data Source="powerbi://api.powerbi.com/v1.0/myorg/{WS_NOME}";initial catalog=sm-gastos;'
            f"integrated security=ClaimsToken;semanticmodelid={MODELO_ID}")}},
    })
    d = raiz / "definition"
    escrever(d / "version.json", {"$schema": f"{SCHEMA}/definition/versionMetadata/1.0.0/schema.json", "version": "2.0.0"})
    escrever(d / "report.json", {
        "$schema": f"{SCHEMA}/definition/report/3.0.0/schema.json",
        "themeCollection": {"customTheme": {
            "name": "tema-dpacademy.json",
            "reportVersionAtImport": {"visual": "2.4.0", "report": "3.0.0", "page": "2.3.0"},
            "type": "RegisteredResources"}},
        "resourcePackages": [{"name": "RegisteredResources", "type": "RegisteredResources",
                              "items": [{"name": "tema-dpacademy.json", "path": "tema-dpacademy.json", "type": "CustomTheme"},
                                        {"name": LOGO.name, "path": LOGO.name, "type": "Image"}]}],
        "settings": {"useStylableVisualContainerHeader": True, "defaultDrillFilterOtherVisuals": True,
                     "allowChangeFilterTypes": True, "useEnhancedTooltips": True,
                     # navegação nativa numa barra fina embaixo (só a capa é visível nela); o resto é pelos botões
                     "pagesPosition": "Bottom"},
    })
    escrever(d / "pages" / "pages.json", {
        "$schema": f"{SCHEMA}/definition/pagesMetadata/1.0.0/schema.json",
        "pageOrder": [p["name"] for p in PAGINAS], "activePageName": PAGINAS[0]["name"]})
    for p in PAGINAS:
        pd = d / "pages" / p["name"]
        escrever(pd / "page.json", {
            "$schema": f"{SCHEMA}/definition/page/2.0.0/schema.json",
            "name": p["name"], "displayName": p["displayName"], "displayOption": "FitToPage",
            # só a capa aparece no painel de páginas; as demais se abrem pelos botões (o schema não tem
            # configuração para esconder o painel inteiro)
            **({"objects": FUNDO_CAPA} if p["name"] == "capa" else {"visibility": "HiddenInViewMode"}),
            "height": 720, "width": 1280,
            **({"visualInteractions": [{"source": a, "target": b, "type": "NoFilter"} for a, b in p["interacoes"]]}
               if p.get("interacoes") else {})})
        for v in p["visuals"]:
            escrever(pd / "visuals" / v["name"] / "visual.json",
                     {"$schema": f"{SCHEMA}/definition/visualContainer/2.0.0/schema.json", **v})
    tema = raiz / "StaticResources" / "RegisteredResources" / "tema-dpacademy.json"
    tema.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(TEMA, tema)
    shutil.copyfile(LOGO, tema.parent / LOGO.name)
    print(f"ok: {sum(1 for _ in raiz.rglob('*') if _.is_file())} arquivos em {raiz}")


main()
