// Colunas empilhadas da página Emendas: dados e spec Vega-Lite, sem React (testável à parte).
//
// Igual ao visual do relatório: um ano por coluna, os grupos empilhados de baixo para cima em ordem
// alfabética (Bancada, Comissão, Individual, Relator), Individual em Blood Red e os outros em tons
// de cinza, valor de cada segmento dentro dele e o total em cima; dica com o valor e a variação
// contra o ano anterior; linha vertical em dezembro de 2022, quando o STF derrubou as emendas de
// relator.

import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { DataTable } from "@microsoft/fabric-visuals-core";

import { cores, fontes } from "@/tema/danpnhr";
import { reaisEmBilhoes, variacao } from "./formato";

export { reaisEmBilhoes, variacao };

/** Grupos na ordem do empilhamento e da legenda, com a cor do relatório. */
export const GRUPOS = [
    { nome: "Bancada", cor: cores.aco, rotulo: cores.gelo },
    { nome: "Comissão", cor: cores.medio, rotulo: cores.obsidian },
    { nome: "Individual", cor: cores.vermelho, rotulo: cores.gelo },
    { nome: "Relator", cor: cores.prata, rotulo: cores.obsidian },
] as const;

/** Segmentos menores que isto ficam sem rótulo (não cabem), como no relatório. */
const MENOR_ROTULO = 1e9;


/**
 * Linhas da consulta `emendasPorAnoGrupo` (ano, grupo, pago, variação) para a tabela do gráfico:
 * valor em bilhões, posição do segmento na pilha, rótulos já formatados e a cor do texto.
 */
export function tabelaDoGrafico(linhas: readonly (readonly unknown[])[]): DataTable {
    const ordem = new Map<string, number>(GRUPOS.map((g, i) => [g.nome, i]));
    const validas = linhas
        .map(([ano, grupo, pago, varia]) => ({
            ano: Number(ano),
            grupo: String(grupo),
            pago: typeof pago === "number" ? pago : Number(pago),
            varia: typeof varia === "number" ? varia : null,
        }))
        .filter((l) => Number.isFinite(l.ano) && Number.isFinite(l.pago) && l.pago > 0 && ordem.has(l.grupo))
        .sort((a, b) => a.ano - b.ano || ordem.get(a.grupo)! - ordem.get(b.grupo)!);

    const base = new Map<number, number>();
    const totais = new Map<number, number>();
    for (const l of validas) totais.set(l.ano, (totais.get(l.ano) ?? 0) + l.pago);

    const ultimo = new Map<number, number>();
    validas.forEach((l, i) => ultimo.set(l.ano, i));

    const rows = validas.map((l, i) => {
        const inicio = base.get(l.ano) ?? 0;
        base.set(l.ano, inicio + l.pago);
        const grupo = GRUPOS[ordem.get(l.grupo)!];
        return [
            String(l.ano),
            l.grupo,
            inicio / 1e9,
            (inicio + l.pago) / 1e9,
            reaisEmBilhoes(l.pago),
            l.varia === null ? "—" : variacao(l.varia),
            l.pago >= MENOR_ROTULO ? reaisEmBilhoes(l.pago) : "",
            grupo.rotulo,
            totais.get(l.ano)! / 1e9,
            reaisEmBilhoes(totais.get(l.ano)!),
            ultimo.get(l.ano) === i,
        ];
    });

    return {
        columns: [
            { name: "Ano", displayName: "Ano" },
            { name: "Grupo", displayName: "Tipo de emenda" },
            { name: "Inicio", displayName: "Início do segmento" },
            { name: "Fim", displayName: "Fim do segmento" },
            { name: "Pago", displayName: "Valor pago" },
            { name: "Variacao", displayName: "Variação vs ano anterior" },
            { name: "Rotulo", displayName: "Rótulo" },
            { name: "CorRotulo", displayName: "Cor do rótulo" },
            { name: "Total", displayName: "Total do ano" },
            { name: "RotuloTotal", displayName: "Total do ano" },
            { name: "Topo", displayName: "Último segmento do ano" },
        ],
        rows,
    };
}

/**
 * Sem a dica em cruz que o VegaVisual injeta sozinho: ela lê o campo `y` de cada série, que aqui é o
 * início do segmento na pilha feita à mão, e mostrava esse número cru no lugar do valor pago. Com o
 * recurso desligado vale a dica da própria spec (valor pago e variação, já formatados).
 */
export const capacidades = { disableLineChartCrosshairTooltip: true } as const;

/** Anotação da linha de dezembro de 2022, o mesmo texto do relatório. */
export const ANOTACAO_STF = [
    "DEZ/2022  O STF julga as emendas de relator inconstitucionais.",
    "A partir de 2023 elas somem da série.",
];

/** Ano da linha de dezembro de 2022: a linha fica na borda direita da coluna dele. */
export const ANO_DO_STF = "2022";

export const especificacao: VisualizationSpec = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    width: "container",
    height: "container",
    // texto alternativo do visual (o Vega o põe no rótulo acessível do gráfico), o mesmo do relatório
    description:
        "Colunas empilhadas do valor pago em emendas por ano, do primeiro ano da série ao ano corrente, por "
        + "grupo: individual, bancada, comissão e relator. As de relator aparecem até 2022 e somem a partir "
        + "de 2023, quando as individuais crescem.",
    config: {
        font: fontes.texto,
        view: { stroke: null },
        axis: { labelColor: cores.gelo, labelFontSize: 12, domain: false, ticks: false, grid: false },
        legend: { labelColor: cores.gelo, labelFontSize: 12, symbolType: "circle", orient: "top" },
    },
    encoding: {
        x: {
            field: "Ano",
            type: "ordinal",
            sort: "ascending",
            title: null,
            axis: { labelAngle: 0 },
            scale: { paddingInner: 0.2, paddingOuter: 0.1 },
        },
    },
    layer: [
        {
            mark: { type: "bar", cornerRadius: 0 },
            encoding: {
                y: { field: "Inicio", type: "quantitative", title: null, axis: null },
                y2: { field: "Fim" },
                color: {
                    field: "Grupo",
                    type: "nominal",
                    title: null,
                    scale: { domain: GRUPOS.map((g) => g.nome), range: GRUPOS.map((g) => g.cor) },
                    legend: { orient: "top", direction: "horizontal", title: null, labelLimit: 0 },
                },
                tooltip: [
                    { field: "Ano", title: "Ano" },
                    { field: "Grupo", title: "Tipo de emenda" },
                    { field: "Pago", title: "Valor pago" },
                    { field: "Variacao", title: "Variação vs ano anterior" },
                ],
            },
        },
        {
            mark: { type: "text", baseline: "middle", fontSize: 11, limit: 0 },
            encoding: {
                y: { field: "Meio", type: "quantitative" },
                text: { field: "Rotulo" },
                color: { field: "CorRotulo", type: "nominal", scale: null, legend: null },
            },
            transform: [{ calculate: "(datum.Inicio + datum.Fim) / 2", as: "Meio" }],
        },
        {
            transform: [{ filter: "datum.Topo" }],
            mark: { type: "text", baseline: "bottom", dy: -6, fontSize: 13, color: cores.gelo, limit: 0 },
            encoding: {
                y: { field: "Total", type: "quantitative" },
                text: { field: "RotuloTotal" },
            },
        },
        {
            transform: [{ filter: `datum.Topo && datum.Ano === '${ANO_DO_STF}'` }],
            mark: { type: "rule", color: cores.prata, strokeWidth: 2 },
            encoding: { x: { field: "Ano", type: "ordinal", bandPosition: 1.1 } },
        },
        {
            transform: [{ filter: `datum.Topo && datum.Ano === '${ANO_DO_STF}'` }],
            mark: {
                type: "text", align: "right", baseline: "top", dx: -10, fontSize: 11, lineHeight: 16,
                color: cores.gelo, limit: 0,
            },
            encoding: {
                x: { field: "Ano", type: "ordinal", bandPosition: 1.1 },
                y: { value: 4 },
                text: { value: ANOTACAO_STF },
            },
        },
    ],
};
