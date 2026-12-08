import { describe, expect, it } from "vitest";

import { cores } from "@/tema/danpnhr";
import { reaisEmBilhoes, tabelaDoGrafico, variacao } from "./emendas-grafico";

// Linhas no formato da consulta emendasPorAnoGrupo: ano, grupo, pago, variação.
const LINHAS = [
    [2022, "Relator", 7.0e9, 0.1],
    [2022, "Individual", 6.8e9, 0.08],
    [2022, "Bancada", 3.1e9, null],
    [2022, "Comissão", 0.2e9, null],
    [2023, "Individual", 17.7e9, 1.58],
    [2023, "Bancada", 4.1e9, 0.32],
    [2023, "Relator", null, null],
];

function coluna(tabela: ReturnType<typeof tabelaDoGrafico>, nome: string): unknown[] {
    const i = tabela.columns.findIndex((c) => c.name === nome);
    return tabela.rows.map((r) => r[i]);
}

describe("gráfico da página Emendas", () => {
    it("formata em bilhões e a variação com seta, como o relatório", () => {
        expect(reaisEmBilhoes(4.2e9)).toBe("R$ 4,2 Bi");
        expect(variacao(1.58)).toBe("▲ 158%");
        expect(variacao(-0.04)).toBe("▼ 4%");
        expect(variacao(0.001)).toBe("0%");
    });

    it("empilha Bancada, Comissão, Individual e Relator de baixo para cima e descarta o sem valor", () => {
        const tabela = tabelaDoGrafico(LINHAS);
        expect(coluna(tabela, "Grupo")).toEqual(["Bancada", "Comissão", "Individual", "Relator", "Bancada", "Individual"]);
        expect(coluna(tabela, "Inicio")).toEqual([0, 3.1, 3.3, expect.closeTo(10.1, 6), 0, 4.1]);
        expect(coluna(tabela, "Topo")).toEqual([false, false, false, true, false, true]);
        expect(coluna(tabela, "RotuloTotal")[0]).toBe("R$ 17,1 Bi");
    });

    it("tira o rótulo dos segmentos pequenos e põe texto escuro nos preenchimentos claros", () => {
        const tabela = tabelaDoGrafico(LINHAS);
        expect(coluna(tabela, "Rotulo").slice(0, 4)).toEqual(["R$ 3,1 Bi", "", "R$ 6,8 Bi", "R$ 7,0 Bi"]);
        expect(coluna(tabela, "CorRotulo").slice(0, 4)).toEqual([cores.gelo, cores.obsidian, cores.gelo, cores.obsidian]);
        expect(coluna(tabela, "Variacao").slice(0, 3)).toEqual(["—", "—", "▲ 8%"]);
    });
});
