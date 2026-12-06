import { describe, expect, it } from "vitest";

import { cores } from "@/tema/danpnhr";
import { gradeDoMapa, tabelaDaDivulgacao } from "./calendario-grafico";

describe("página Calendário", () => {
    it("monta a grade ano × mês na ordem do calendário, com as cores do modelo", () => {
        // ano, nº do mês, mês, texto, fundo, fonte, variação (fora de ordem de propósito)
        const grade = gradeDoMapa([
            [2020, 2, "fev", "17,1", "#B5121B", "#ECEEF0", 0.25],
            [2019, 1, "jan", "14,7", "#921921", "#ECEEF0", null],
            [2020, 1, "jan", "13,7", "#6F1F27", "#ECEEF0", -0.068],
            [2019, 2, "fev", null, null, null, null],
            [2020, 4, "abr", "10,7 ■", "nada", 7, null],
        ]);
        expect(grade.meses).toEqual(["jan", "fev", "abr"]);
        expect(grade.anos.map((a) => a.ano)).toEqual([2019, 2020]);
        expect(grade.anos[0].celulas[1]).toBeNull();
        expect(grade.anos[1].celulas[0]).toEqual({ texto: "13,7", fundo: "#6F1F27", fonte: "#ECEEF0", variacao: "▼ 7%" });
        expect(grade.anos[1].celulas[2]).toEqual({ texto: "10,7 ■", fundo: cores.linha, fonte: cores.gelo, variacao: "" });
    });

    it("passa a divulgação para formato longo, marca a eleição e rotula só 2022", () => {
        const tabela = tabelaDaDivulgacao([
            [5, "mai", 5.09e6, 6.25e6],
            [7, "jul", 4.1e6, 120000],
        ]);
        const i = (nome: string): number => tabela.columns.findIndex((c) => c.name === nome);
        expect(tabela.rows.map((r) => [r[i("Mes")], r[i("Ano")], r[i("Rotulo")], r[i("Eleicao")]])).toEqual([
            ["mai", "2021", "", false],
            ["mai", "2022", "R$ 6 Mi", false],
            ["jul", "2021", "", true],
            ["jul", "2022", "", true],
        ]);
        expect(tabela.rows[1][i("Valor")]).toBe("R$ 6 Mi");
    });
});
