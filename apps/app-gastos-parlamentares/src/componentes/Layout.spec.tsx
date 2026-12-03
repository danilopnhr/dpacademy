import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import App from "@/App";
import { dataDosDados } from "@/consultas/comum";

const consulta = vi.hoisted(() => ({
    resultado: { data: undefined, isLoading: true, error: undefined } as Record<string, unknown>,
    chamadas: [] as { connection: string; query: string }[],
}));

vi.mock("@/hooks/use-semantic-model-query", () => ({
    useSemanticModelQuery: (opcoes: { connection: string; query: string }) => {
        consulta.chamadas.push(opcoes);
        return { refetch: vi.fn(), ...consulta.resultado };
    },
}));

function sucesso(texto: string): Record<string, unknown> {
    return {
        isLoading: false,
        error: undefined,
        data: {
            status: "success",
            requestId: "",
            table: { columns: [{ name: "[Data dos dados]", dataType: "String" }], rows: [[texto]] },
        },
    };
}

describe("layout comum", () => {
    beforeEach(() => {
        consulta.resultado = { data: undefined, isLoading: true, error: undefined };
        consulta.chamadas = [];
        window.location.hash = "";
    });

    it("mostra o cabeçalho, a primeira página e a origem dos dados", () => {
        render(<App />);
        expect(screen.getByRole("img", { name: "DataPin" })).toBeInTheDocument();
        expect(screen.getByText("RELATÓRIO GASTOS PARLAMENTARES")).toBeInTheDocument();
        expect(screen.getByRole("tab", { name: "Emendas" })).toHaveAttribute("aria-selected", "true");
        expect(screen.getByRole("tabpanel")).toHaveAccessibleName("Emendas");
        expect(screen.getByText(/sm-gastos · Emendas × Tipo de emenda × Função · app app-gastos-parlamentares/))
            .toBeInTheDocument();
    });

    it("consulta a data dos dados pelo conector smgastos e mostra o texto do modelo", () => {
        consulta.resultado = sucesso("Dados de 03/12/2026");
        render(<App />);
        expect(consulta.chamadas.at(-1)).toEqual({ connection: "smgastos", query: dataDosDados.dax });
        expect(screen.getByText("Dados de 03/12/2026")).toBeInTheDocument();
    });

    it("mostra carregando e erro na pílula da data", () => {
        const { rerender } = render(<App />);
        expect(screen.getByText("Carregando a data dos dados…")).toBeInTheDocument();

        consulta.resultado = {
            isLoading: false,
            error: undefined,
            data: { status: "error", requestId: "", error: { category: "api", message: "403" } },
        };
        rerender(<App />);
        expect(screen.getByText("Data dos dados indisponível")).toBeInTheDocument();
    });

    it("troca de página pelo clique e pelas setas, e guarda a página no endereço", () => {
        render(<App />);
        fireEvent.click(screen.getByRole("tab", { name: "Calendário" }));
        expect(screen.getByRole("tab", { name: "Calendário" })).toHaveAttribute("aria-selected", "true");
        expect(window.location.hash).toBe("#calendario");
        expect(screen.getByText(/Despesas × Calendário \(competência\)/)).toBeInTheDocument();

        fireEvent.keyDown(screen.getByRole("tab", { name: "Calendário" }), { key: "ArrowRight" });
        const confianca = screen.getByRole("tab", { name: "Confiança no dado" });
        expect(confianca).toHaveAttribute("aria-selected", "true");
        expect(confianca).toHaveFocus();

        fireEvent.keyDown(confianca, { key: "ArrowRight" });
        expect(screen.getByRole("tab", { name: "Emendas" })).toHaveAttribute("aria-selected", "true");
    });

    it("só a aba atual entra na ordem do Tab", () => {
        render(<App />);
        const abas = screen.getAllByRole("tab");
        expect(abas.map((a) => a.tabIndex)).toEqual([0, -1, -1]);
    });

    it("abre a página do endereço e acompanha o botão Voltar", () => {
        window.location.hash = "#confianca";
        render(<App />);
        expect(screen.getByRole("tab", { name: "Confiança no dado" })).toHaveAttribute("aria-selected", "true");

        act(() => {
            window.location.hash = "#emendas";
            window.dispatchEvent(new HashChangeEvent("hashchange"));
        });
        expect(screen.getByRole("tab", { name: "Emendas" })).toHaveAttribute("aria-selected", "true");
    });
});
