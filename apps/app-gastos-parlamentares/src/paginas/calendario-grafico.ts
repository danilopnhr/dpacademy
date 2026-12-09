// Página Calendário: dados do mapa de calor e spec Vega-Lite da divulgação 2021 × 2022, sem React.

import type { VegaVisualProps, VisualizationSpec } from "@microsoft/fabric-visuals";
import type { DataTable } from "@microsoft/fabric-visuals-core";

import { cores, fontes } from "@/tema/danpnhr";
import { reaisEmMilhoes, variacao } from "./formato";

// --- mapa de calor ---

export interface CelulaDoMapa {
    readonly texto: string;
    readonly fundo: string;
    readonly fonte: string;
    /** Variação contra o mesmo mês do ano anterior, já formatada; vazia quando não há. */
    readonly variacao: string;
}

export interface MapaDeCalor {
    /** Meses na ordem do calendário (abreviados, como no modelo). */
    readonly meses: readonly string[];
    /** Anos em ordem crescente, cada um com uma célula por mês (ou `null` sem dado). */
    readonly anos: readonly { readonly ano: number; readonly celulas: readonly (CelulaDoMapa | null)[] }[];
}

const COR = /^#[0-9A-Fa-f]{6}$/;

/** Linhas da consulta `mapaDeCalor` (ano, nº do mês, mês, valor, fundo, fonte, variação) em grade ano × mês. */
export function gradeDoMapa(linhas: readonly (readonly unknown[])[]): MapaDeCalor {
    const meses = new Map<number, string>();
    const porAno = new Map<number, Map<number, CelulaDoMapa>>();
    for (const [ano, numero, mes, valor, fundo, fonte, varia] of linhas) {
        const a = Number(ano);
        const n = Number(numero);
        if (!Number.isInteger(a) || !Number.isInteger(n)) continue;
        meses.set(n, String(mes));
        if (typeof valor !== "string" || valor === "") continue;
        if (!porAno.has(a)) porAno.set(a, new Map());
        porAno.get(a)!.set(n, {
            texto: valor,
            fundo: typeof fundo === "string" && COR.test(fundo) ? fundo : cores.linha,
            fonte: typeof fonte === "string" && COR.test(fonte) ? fonte : cores.gelo,
            variacao: typeof varia === "number" && Number.isFinite(varia) ? variacao(varia) : "",
        });
    }
    const numeros = [...meses.keys()].sort((x, y) => x - y);
    return {
        meses: numeros.map((n) => meses.get(n)!),
        anos: [...porAno.keys()].sort((x, y) => x - y).map((ano) => ({
            ano,
            celulas: numeros.map((n) => porAno.get(ano)!.get(n) ?? null),
        })),
    };
}

// --- divulgação 2021 × 2022 ---

/** Colunas de 2022 abaixo disto ficam sem rótulo: "R$ 0 Mi" lado a lado se sobrepõem. */
const MENOR_ROTULO = 5e5;

/** Meses do período eleitoral de 2022 (junho a setembro). */
const ELEICAO = new Set([6, 7, 8, 9]);

/** Linhas da consulta `divulgacao2021x2022` (nº do mês, mês, 2021, 2022) em formato longo para o gráfico. */
export function tabelaDaDivulgacao(linhas: readonly (readonly unknown[])[]): DataTable {
    const rows: unknown[][] = [];
    for (const [numero, mes, v2021, v2022] of linhas) {
        const n = Number(numero);
        if (!Number.isInteger(n)) continue;
        for (const [ano, valor] of [["2021", v2021], ["2022", v2022]] as const) {
            const v = typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
            rows.push([n, String(mes), ano, v / 1e6, reaisEmMilhoes(v), ano === "2022" && v >= MENOR_ROTULO ? reaisEmMilhoes(v) : "", ELEICAO.has(n)]);
        }
    }
    return {
        columns: [
            { name: "NumMes", displayName: "Nº do mês" },
            { name: "Mes", displayName: "Mês" },
            { name: "Ano", displayName: "Ano" },
            { name: "Milhoes", displayName: "Divulgação, R$ milhões" },
            { name: "Valor", displayName: "Divulgação" },
            { name: "Rotulo", displayName: "Rótulo" },
            { name: "Eleicao", displayName: "Período eleitoral" },
        ],
        rows: rows as DataTable["rows"],
    };
}

/** Meses na ordem do calendário, com as abreviações da coluna `'Calendário'[Mês abreviado]`. */
export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// ordem explícita: com camadas, o Vega-Lite não ordena o eixo por outro campo
const eixoX = {
    field: "Mes",
    type: "ordinal",
    sort: MESES,
    title: null,
    axis: { labelAngle: 0, labelLimit: 60, labelOverlap: false },
} as const;

/** Sem o corte automático dos meses no eixo (doze rótulos curtos cabem). */
// sem a dica em cruz injetada: ela mostra o número cru da série; a dica da spec já vem formatada
export const capacidadesDivulgacao: VegaVisualProps["capabilities"] = {
    disableDynamicAxisLabelOverlap: true,
    disableLineChartCrosshairTooltip: true,
};

export const especificacaoDivulgacao: VisualizationSpec = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    width: "container",
    height: "container",
    // texto alternativo do visual, o mesmo do relatório
    description:
        "Colunas do gasto com divulgação da atividade parlamentar por mês em 2021 e 2022. Em 2022 a "
        + "divulgação praticamente zera de junho a setembro, no período eleitoral.",
    config: {
        font: fontes.texto,
        view: { stroke: null },
        axis: { labelColor: cores.gelo, labelFontSize: 11, domain: false, ticks: false, grid: false },
        legend: { labelColor: cores.gelo, labelFontSize: 12, symbolType: "circle" },
    },
    layer: [
        {
            // faixa do período eleitoral, atrás das colunas
            transform: [{ filter: "datum.Eleicao && datum.Ano === '2022'" }],
            mark: { type: "bar", color: cores.linha },
            encoding: { x: { ...eixoX, scale: { paddingInner: 0.15 } } },
        },
        {
            transform: [{ filter: "datum.NumMes === 7 && datum.Ano === '2022'" }],
            mark: { type: "text", align: "center", baseline: "top", fontSize: 11, color: cores.prata, limit: 0, fontWeight: 600 },
            encoding: {
                x: { ...eixoX, bandPosition: 1 },
                y: { value: 4 },
                text: { value: "período eleitoral" },
            },
        },
        {
            mark: { type: "bar" },
            encoding: {
                x: eixoX,
                xOffset: { field: "Ano", type: "nominal" },
                y: { field: "Milhoes", type: "quantitative", title: null, axis: null, scale: { domainMin: 0 } },
                color: {
                    field: "Ano",
                    type: "nominal",
                    title: null,
                    scale: { domain: ["2021", "2022"], range: [cores.aco, cores.vermelho] },
                    legend: { orient: "top", direction: "horizontal", title: null },
                },
                tooltip: [
                    { field: "Mes", title: "Mês" },
                    { field: "Ano", title: "Ano" },
                    { field: "Valor", title: "Divulgação" },
                ],
            },
        },
        {
            transform: [{ filter: "datum.Rotulo !== ''" }],
            mark: { type: "text", baseline: "bottom", dy: -3, fontSize: 9, color: cores.gelo, limit: 0 },
            encoding: {
                x: eixoX,
                xOffset: { field: "Ano", type: "nominal", scale: { domain: ["2021", "2022"] } },
                y: { field: "Milhoes", type: "quantitative" },
                text: { field: "Rotulo" },
            },
        },
    ],
};
