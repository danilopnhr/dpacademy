import { describe, expect, it } from "vitest";

import { tabelaDeBarras } from "./confianca-grafico";
import { dataEHora, porcentagem } from "./formato";

describe("página Confiança no dado", () => {
    it("marca a categoria em destaque, formata a participação e descarta linhas sem valor", () => {
        const tabela = tabelaDeBarras(
            [["Múltiplo", 0.8509], ["Estado", 0.0837], [null, 0.01], ["Outro", null]],
            "Múltiplo",
        );
        expect(tabela.rows).toEqual([
            ["Múltiplo", 0.8509, "85,1%", true],
            ["Estado", 0.0837, "8,4%", false],
        ]);
    });

    it("formata porcentagem e data e hora como o relatório", () => {
        expect(porcentagem(0.012490326)).toBe("1,2%");
        expect(dataEHora("2026-12-02T12:35:57.750")).toBe("02/12/2026 12:35");
        expect(dataEHora("2026-12-02")).toBe("02/12/2026");
        expect(dataEHora("ontem")).toBe("ontem");
    });
});
