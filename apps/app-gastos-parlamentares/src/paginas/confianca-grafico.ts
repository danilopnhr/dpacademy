// Página Confiança no dado: barras horizontais de participação com uma categoria em destaque,
// como as do relatório (destaque em Blood Red, o resto em aço). Sem React (testável à parte).

import type { VisualizationSpec } from "@microsoft/fabric-visuals";
import type { DataTable } from "@microsoft/fabric-visuals-core";

import { cores, fontes } from "@/tema/danpnhr";
import { porcentagem } from "./formato";

/** Linhas (categoria, participação) para a tabela das barras, com o rótulo e a marca de destaque. */
export function tabelaDeBarras(linhas: readonly (readonly unknown[])[], destaque: string): DataTable {
    const rows = linhas.flatMap(([categoria, valor]) => {
        if (typeof categoria !== "string" || !categoria) return [];
        if (typeof valor !== "number" || !Number.isFinite(valor)) return [];
        return [[categoria, valor, porcentagem(valor), categoria === destaque]];
    });
    return {
        columns: [
            { name: "Categoria", displayName: "Categoria" },
            { name: "Participacao", displayName: "Participação" },
            { name: "Rotulo", displayName: "Participação" },
            { name: "Destaque", displayName: "Destaque" },
        ],
        rows,
    };
}

/** Barras ordenadas da maior para a menor; `descricao` é o texto alternativo do visual. */
export function especificacaoDeBarras(descricao: string): VisualizationSpec {
    const eixoY = {
        field: "Categoria",
        type: "nominal",
        sort: "-x",
        title: null,
        axis: { labelLimit: 160, labelFontSize: 12, labelPadding: 8 },
    } as const;
    return {
        $schema: "https://vega.github.io/schema/vega-lite/v6.json",
        width: "container",
        height: "container",
        description: descricao,
        config: {
            font: fontes.texto,
            view: { stroke: null },
            axis: { labelColor: cores.gelo, domain: false, ticks: false, grid: false },
        },
        encoding: {
            y: eixoY,
            x: { field: "Participacao", type: "quantitative", title: null, axis: null, scale: { domainMin: 0 } },
        },
        layer: [
            {
                mark: { type: "bar", cornerRadius: 0 },
                encoding: {
                    color: {
                        condition: { test: "datum.Destaque", value: cores.vermelho },
                        value: cores.aco,
                    },
                    tooltip: [
                        { field: "Categoria", title: "Categoria" },
                        { field: "Rotulo", title: "Participação" },
                    ],
                },
            },
            {
                mark: { type: "text", align: "left", baseline: "middle", dx: 6, fontSize: 12, color: cores.gelo, limit: 0 },
                encoding: { text: { field: "Rotulo" } },
            },
        ],
    };
}

/** Sem o corte automático dos nomes das categorias (são poucas e curtas). */
// sem a dica em cruz injetada: ela mostra o número cru da série; a dica da spec já vem formatada
export const capacidadesDeBarras = {
    disableDynamicAxisLabelOverlap: true,
    disableCategoricalScroll: true,
    disableLineChartCrosshairTooltip: true,
} as const;
