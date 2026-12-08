import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    aplicarFiltros,
    ehAcessoNegado,
    MENSAGEM_ACESSO_NEGADO,
    mensagemDeErro,
    precarregarConsultas,
    temposDasConsultas,
    useConsulta,
} from "./cliente";
import type { Consulta } from "./consulta";

const hook = vi.hoisted(() => ({
    resultado: { data: undefined, isLoading: true, error: undefined } as Record<string, unknown>,
    chamadas: [] as { connection: string; query: string }[],
    preCargas: [] as { connection: string; query: string; bypassCache: boolean }[],
}));

vi.mock("@/hooks/use-semantic-model-query", () => ({
    useSemanticModelQuery: (opcoes: { connection: string; query: string }) => {
        hook.chamadas.push(opcoes);
        return { refetch: vi.fn(), ...hook.resultado };
    },
    querySemanticModel: (connection: string, query: string, bypassCache: boolean) => {
        hook.preCargas.push({ connection, query, bypassCache });
        return Promise.resolve({ status: "success" });
    },
}));

const porAno: Consulta = {
    nome: "porAno",
    pagina: "emendas",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    'Calendário'[Ano],
    "Pago", [Emendas pago]
)
ORDER BY 'Calendário'[Ano]`,
    filtros: ["'Função'[Função]", "UF[Nome UF]", "'Calendário'[Ano]"],
};

const textos: Consulta = {
    nome: "textos",
    pagina: "calendario",
    dax: `EVALUATE ROW("Subtítulo", [Subtítulo do calendário])`,
    filtros: ["Partido[Partido]"],
};

describe("aplicarFiltros", () => {
    it("devolve o DAX como está sem valores ou com listas vazias", () => {
        expect(aplicarFiltros(porAno)).toBe(porAno.dax);
        expect(aplicarFiltros(porAno, { "'Função'[Função]": [] })).toBe(porAno.dax);
    });

    it("envolve a expressão num CALCULATETABLE com TREATAS e mantém o ORDER BY no fim", () => {
        const dax = aplicarFiltros(porAno, { "'Função'[Função]": ["Saúde", "Educação"] });
        expect(dax).toBe(`EVALUATE
CALCULATETABLE(
    SUMMARIZECOLUMNS(
    'Calendário'[Ano],
    "Pago", [Emendas pago]
),
    TREATAS({"Saúde", "Educação"}, 'Função'[Função])
)
ORDER BY 'Calendário'[Ano]`);
    });

    it("funciona com ROW e com vários filtros", () => {
        const dax = aplicarFiltros(porAno, { "UF[Nome UF]": ["São Paulo"], "'Calendário'[Ano]": [2024] });
        expect(dax).toContain(`TREATAS({"São Paulo"}, UF[Nome UF]),\n    TREATAS({2024}, 'Calendário'[Ano])`);
        expect(aplicarFiltros(textos, { "Partido[Partido]": ["PT"] })).toBe(
            `EVALUATE\nCALCULATETABLE(\n    ROW("Subtítulo", [Subtítulo do calendário]),\n    TREATAS({"PT"}, Partido[Partido])\n)`,
        );
    });

    it("escapa aspas nos valores", () => {
        expect(aplicarFiltros(textos, { "Partido[Partido]": ['Nome "com" aspas'] }))
            .toContain(`TREATAS({"Nome ""com"" aspas"}, Partido[Partido])`);
    });

    it("ignora EVALUATE e ORDER BY dentro de textos, nomes e comentários e mantém o DEFINE", () => {
        const consulta: Consulta = {
            ...textos,
            dax: `DEFINE VAR _x = 1 // EVALUATE de mentira
EVALUATE ROW("ORDER BY", [Medida ORDER BY], "n", 'Tabela EVALUATE'[c])
ORDER BY [ORDER BY]`,
        };
        const dax = aplicarFiltros(consulta, { "Partido[Partido]": ["PL"] });
        expect(dax.startsWith("DEFINE VAR _x = 1 // EVALUATE de mentira\nEVALUATE\nCALCULATETABLE(")).toBe(true);
        expect(dax.endsWith(")\nORDER BY [ORDER BY]")).toBe(true);
    });

    it("recusa coluna que a consulta não declara e valor que não é número finito", () => {
        expect(() => aplicarFiltros(textos, { "Deputado[Nome deputado]": ["x"] })).toThrow(/não aceita filtro/);
        expect(() => aplicarFiltros(porAno, { "'Calendário'[Ano]": [Number.NaN] })).toThrow(/inválido/);
    });
});

describe("erros", () => {
    it("reconhece acesso negado pelo status, pelo código e pela dica do conector", () => {
        expect(ehAcessoNegado({ category: "api", message: "x", httpStatus: 403 })).toBe(true);
        expect(ehAcessoNegado({ category: "api", message: "x", code: "401" })).toBe(true);
        expect(ehAcessoNegado({ category: "api", message: "x", code: "PowerBINotAuthorizedException" })).toBe(true);
        expect(ehAcessoNegado({
            category: "api",
            message: "x",
            code: "DatasetExecuteQueriesError",
            recoveryHint: "Sign in again, and confirm you have Read and Build permissions on the semantic model.",
        })).toBe(true);
        expect(ehAcessoNegado({ category: "query", message: "erro de sintaxe", code: "DatasetExecuteQueriesError" })).toBe(false);
        expect(ehAcessoNegado({ category: "network", message: "x", httpStatus: 429 })).toBe(false);
    });

    it("dá mensagem em português por categoria", () => {
        expect(mensagemDeErro({ category: "network", message: "x" })).toMatch(/conexão/);
        expect(mensagemDeErro({ category: "query", message: "x" })).toMatch(/consulta falhou/);
        expect(mensagemDeErro({ category: "overflow", message: "x" })).toMatch(/limite de linhas/);
        expect(mensagemDeErro({ category: "unknown", message: "x" })).toMatch(/não respondeu/);
    });
});

describe("useConsulta", () => {
    beforeEach(() => {
        hook.resultado = { data: undefined, isLoading: true, error: undefined };
        hook.chamadas = [];
    });

    it("manda o DAX com filtros pelo conector smgastos e começa carregando", () => {
        const { result } = renderHook(() => useConsulta(textos, { "Partido[Partido]": ["PT"] }));
        expect(result.current).toEqual({ estado: "carregando" });
        expect(hook.chamadas.at(-1)?.connection).toBe("smgastos");
        expect(hook.chamadas.at(-1)?.query).toContain(`TREATAS({"PT"}, Partido[Partido])`);
    });

    it("devolve as linhas e registra o tempo da consulta", () => {
        const antes = temposDasConsultas().length;
        hook.resultado = {
            isLoading: false,
            error: undefined,
            data: {
                status: "success",
                requestId: "r",
                fromCache: false,
                table: { columns: [{ name: "[Subtítulo]", dataType: "String" }], rows: [["texto"]] },
            },
        };
        const { result } = renderHook(() => useConsulta(textos));
        expect(result.current).toMatchObject({ estado: "sucesso", linhas: [["texto"]], cache: false });
        const tempos = temposDasConsultas();
        expect(tempos.length).toBe(antes + 1);
        expect(tempos.at(-1)).toMatchObject({ nome: "textos", linhas: 1, cache: false, erro: false });
        expect(window.__temposDasConsultas).toBe(tempos);
    });

    it("separa acesso negado de erro comum", () => {
        hook.resultado = {
            isLoading: false,
            error: new Error("403"),
            data: { status: "error", requestId: "", fromCache: false, error: { category: "api", message: "Forbidden", code: "403" } },
        };
        expect(renderHook(() => useConsulta(textos)).result.current)
            .toEqual({ estado: "acessoNegado", mensagem: MENSAGEM_ACESSO_NEGADO });

        hook.resultado = {
            isLoading: false,
            error: new Error("sintaxe"),
            data: { status: "error", requestId: "", fromCache: false, error: { category: "query", message: "Erro de sintaxe" } },
        };
        expect(renderHook(() => useConsulta(textos)).result.current).toEqual({
            estado: "erro",
            mensagem: "A consulta falhou no modelo sm-gastos.",
            detalhe: "Erro de sintaxe",
        });
    });
});

describe("precarregarConsultas", () => {
    it("dispara cada consulta pelo cache, com o mesmo DAX que useConsulta pede, para a página reaproveitar", () => {
        hook.preCargas.length = 0;
        hook.chamadas.length = 0;
        precarregarConsultas([porAno]);
        renderHook(() => useConsulta(porAno));
        expect(hook.preCargas).toEqual([{ connection: "smgastos", query: aplicarFiltros(porAno), bypassCache: false }]);
        expect(hook.chamadas.at(-1)?.query).toBe(hook.preCargas[0].query);
        expect(hook.chamadas.at(-1)?.connection).toBe(hook.preCargas[0].connection);
    });
});
