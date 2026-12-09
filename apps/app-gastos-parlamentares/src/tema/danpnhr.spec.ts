import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { cores, fontes, series } from "@/tema/danpnhr";

// global.css é o que os visuais leem; danpnhr.ts é o que o código TypeScript usa. Os dois têm de
// dizer a mesma coisa, e o relatório (tools/relatorio/tema-dpacademy.json) também.
const css = readFileSync(resolve(process.cwd(), "src/global.css"), "utf8");
const temaRelatorio = JSON.parse(
    readFileSync(resolve(process.cwd(), "../../tools/relatorio/tema-dpacademy.json"), "utf8"),
) as { dataColors: string[] };

function token(nome: string): string | undefined {
    const achado = css.match(new RegExp(`--${nome}:\\s*([^;]+);`));
    return achado?.[1].replace(/\s+/g, " ").trim();
}

describe("tema DANPNHR", () => {
    it("tem as dez cores de série do danpnhr.ts, na mesma ordem", () => {
        expect(series).toHaveLength(10);
        series.forEach((cor, i) => {
            expect(token(`color-data-${i + 1}`)?.toUpperCase()).toBe(cor.toUpperCase());
        });
    });

    it("começa pelos dataColors do tema do relatório", () => {
        expect(series.slice(0, 8)).toEqual(temaRelatorio.dataColors);
    });

    it("usa só cores da paleta do guia", () => {
        const paleta = new Set<string>(Object.values(cores));
        series.forEach((cor) => expect(paleta).toContain(cor));
    });

    it("usa os tokens escuros de superfície e texto do relatório", () => {
        expect(token("color-background")).toBe(cores.obsidian);
        expect(token("color-card")).toBe(cores.grafite);
        expect(token("color-foreground")).toBe(cores.gelo);
        expect(token("color-muted-foreground")).toBe(cores.prata);
        expect(token("color-border")).toBe(cores.linha);
        expect(token("color-brand")).toBe(cores.vermelho);
        expect(token("color-destructive")).toBe(cores.ember);
        // texto pequeno em vermelho precisa de 4,5:1 no grafite (acessibilidade, T028)
        expect(token("color-brand-foreground")).toBe(cores.alerta);
        expect(token("color-alert-foreground")).toBe(cores.alerta);
        expect(token("color-danpnhr-obsidian")).toBe(cores.obsidian);
        expect(token("color-danpnhr-prata")).toBe(cores.prata);
        expect(token("color-danpnhr-gelo")).toBe(cores.gelo);
        expect(token("color-danpnhr-aco")).toBe(cores.aco);
    });

    it("põe Inter no texto e nos títulos e Cinzel só no wordmark", () => {
        expect(token("font-display")).toBe(fontes.display);
        expect(token("font-base")).toBe(fontes.texto);
        expect(token("font-heading")).toBe("var(--font-base)");
        expect(token("font-page-title")).toBe("var(--font-heading)");
        expect(token("font-visual-title")).toBe("var(--font-base)");
    });

    it("arredonda os cartões em 20 px, como o relatório", () => {
        expect(token("radius-cartao")).toBe("20px");
    });

    it("não tem bloco .dark (os tokens já são escuros)", () => {
        expect(css).not.toMatch(/\.dark\s*\{/);
    });
});
