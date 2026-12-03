import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { cores, fontes, series } from "@/tema/datapin";

// global.css é o que os visuais leem; datapin.ts é o que o código TypeScript usa. Os dois têm de
// dizer a mesma coisa.
const css = readFileSync(resolve(process.cwd(), "src/global.css"), "utf8");

function token(nome: string): string | undefined {
    const achado = css.match(new RegExp(`--${nome}:\\s*([^;]+);`));
    return achado?.[1].replace(/\s+/g, " ").trim();
}

describe("tema DataPin", () => {
    it("tem as dez cores de série do datapin.ts, na mesma ordem", () => {
        expect(series).toHaveLength(10);
        series.forEach((cor, i) => {
            expect(token(`color-data-${i + 1}`)?.toUpperCase()).toBe(cor.toUpperCase());
        });
    });

    it("começa pelos dataColors do tema do relatório", () => {
        expect(series.slice(0, 8)).toEqual([
            "#B88A2E", "#1A1A1A", "#8C8C8C", "#C89B3C", "#595959", "#A6A6A6", "#E6C76A", "#8A6514",
        ]);
    });

    it("usa os tokens de superfície e texto do relatório", () => {
        expect(token("color-background")).toBe(cores.fundo);
        expect(token("color-card")).toBe(cores.branco);
        expect(token("color-foreground")).toBe(cores.tinta);
        expect(token("color-muted-foreground")).toBe(cores.cinzaEscuro);
        expect(token("color-brand")).toBe(cores.ouro);
        expect(token("color-brand-foreground")).toBe(cores.ouroEscuro);
        expect(token("color-destructive")).toBe(cores.vermelho);
        expect(token("color-success")).toBe(cores.verde);
        expect(token("color-datapin-preto")).toBe(cores.preto);
        expect(token("color-datapin-ouro-claro")).toBe(cores.ouroClaro);
        expect(token("color-datapin-cinza")).toBe(cores.cinza);
    });

    it("põe Georgia nos títulos de página e Montserrat com Segoe UI de reserva no resto", () => {
        expect(token("font-heading")).toBe(fontes.titulo);
        expect(token("font-base")).toBe(fontes.texto);
        expect(token("font-page-title")).toBe("var(--font-heading)");
        expect(token("font-visual-title")).toBe("var(--font-base)");
    });

    it("não tem tema escuro", () => {
        expect(css).not.toMatch(/\.dark\s*\{/);
    });
});
