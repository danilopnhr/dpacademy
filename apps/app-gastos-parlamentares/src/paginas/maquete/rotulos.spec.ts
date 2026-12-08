import { describe, expect, it } from "vitest";

import { afastarRotulos } from "./rotulos";

function rotulo(left: number, top: number, largura = 100, altura = 20): HTMLDivElement {
    const el = document.createElement("div");
    el.getBoundingClientRect = () => ({ left, top, right: left + largura, bottom: top + altura, width: largura, height: altura, x: left, y: top, toJSON: () => ({}) });
    return el;
}

describe("afastarRotulos", () => {
    it("deixa o mais importante no lugar e sobe o que encosta nele", () => {
        const sp = rotulo(0, 100);
        const mg = rotulo(50, 110);
        afastarRotulos([sp, mg]);
        expect(sp.style.translate).toBe("");
        expect(mg.style.translate).toBe("0 -33px"); // base em 97: 3 px acima do topo de SP
    });

    it("não mexe em rótulos que não se tocam", () => {
        const a = rotulo(0, 0);
        const b = rotulo(200, 0);
        afastarRotulos([a, b]);
        expect(a.style.translate).toBe("");
        expect(b.style.translate).toBe("");
    });

    it("sobe de novo se, ao subir, encostar em outro já colocado", () => {
        const a = rotulo(0, 100);
        const b = rotulo(0, 77); // logo acima de A, livre
        const c = rotulo(0, 105); // encosta em A; subindo, encosta em B
        afastarRotulos([a, b, c]);
        expect(b.style.translate).toBe("");
        expect(c.style.translate).toBe("0 -51px"); // base em 54: 3 px acima do topo de B
    });

    it("limpa o desvio do quadro anterior antes de medir", () => {
        const a = rotulo(0, 0);
        a.style.translate = "0 -40px";
        afastarRotulos([a]);
        expect(a.style.translate).toBe("");
    });
});
