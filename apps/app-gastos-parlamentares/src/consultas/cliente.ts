// Cliente das consultas de página (feature 007, T011; data-model "Consulta de página").
//
// - Filtros: ver ./filtros.ts (sem React, também usado por tools/app/conferir_paridade.ps1).
// - Estados: carregando, sucesso, erro com mensagem legível e acesso negado (401/403 do conector).
// - Tempo: cada resultado registra nome, milissegundos, linhas e se veio do cache, para o critério
//   de desempenho da comparação (lido pelo Playwright em `window.__temposDasConsultas`).

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { QueryColumn, QueryError } from "@microsoft/rayfin-connector-fabric-semanticmodel";

import { querySemanticModel, useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { CONECTOR, type Consulta } from "./consulta";
import { aplicarFiltros, type ValoresDeFiltro } from "./filtros";

export { aplicarFiltros, filtrosDeclarados, type ValoresDeFiltro } from "./filtros";

export type EstadoDaConsulta =
    | { readonly estado: "carregando" }
    | {
        readonly estado: "sucesso";
        readonly colunas: readonly QueryColumn[];
        readonly linhas: readonly (readonly unknown[])[];
        readonly ms: number;
        readonly cache: boolean;
    }
    | { readonly estado: "erro"; readonly mensagem: string; readonly detalhe?: string }
    | { readonly estado: "acessoNegado"; readonly mensagem: string };

export interface TempoDeConsulta {
    readonly nome: string;
    readonly ms: number;
    readonly linhas: number;
    readonly cache: boolean;
    readonly erro: boolean;
    readonly quando: string;
}

// --- erros ---

type ErroDoConector = QueryError & { readonly httpStatus?: number };

/** 401 ou 403: o conector põe o status em `code` ou `httpStatus` e uma dica de permissão. */
export function ehAcessoNegado(erro: ErroDoConector): boolean {
    if (erro.httpStatus === 401 || erro.httpStatus === 403) return true;
    if (erro.code === "401" || erro.code === "403") return true;
    if (erro.code && /unauthori[sz]ed|forbidden|notauthorized|accessdenied/i.test(erro.code)) return true;
    return Boolean(erro.recoveryHint && /permission/i.test(erro.recoveryHint));
}

export const MENSAGEM_ACESSO_NEGADO =
    "Você não tem acesso a estes dados. Peça permissão de leitura e de build no modelo sm-gastos "
    + "do workspace ws-dev-dpacademy, ou entre de novo com outra conta.";

/** Mensagem em português para quem lê o app; o texto técnico vai no detalhe. */
export function mensagemDeErro(erro: ErroDoConector): string {
    switch (erro.category) {
        case "network":
            return "Não foi possível falar com o modelo. Confira a conexão e tente de novo.";
        case "query":
            return "A consulta falhou no modelo sm-gastos.";
        case "overflow":
            return "O resultado passou do limite de linhas da consulta.";
        default:
            return "O modelo sm-gastos não respondeu como esperado. Tente de novo em instantes.";
    }
}

// --- tempos ---

const tempos: TempoDeConsulta[] = [];

declare global {
    interface Window {
        __temposDasConsultas?: TempoDeConsulta[];
    }
}

export function registrarTempo(tempo: Omit<TempoDeConsulta, "quando">): void {
    tempos.push({ ...tempo, quando: new Date().toISOString() });
    if (typeof window !== "undefined") window.__temposDasConsultas = tempos;
}

/** Tempos registrados nesta sessão, do mais antigo ao mais novo. */
export function temposDasConsultas(): readonly TempoDeConsulta[] {
    return tempos;
}

// --- cronômetro por instância do hook ---
//
// A medição acontece nos efeitos (performance.now não pode rodar na renderização) e a
// renderização lê o tempo medido por useSyncExternalStore.

interface Cronometro {
    /** Recomeça a contagem (chamado quando o DAX muda). */
    recomecar(): void;
    /** Mede o resultado na primeira vez que ele chega; devolve undefined se já foi medido. */
    medir(resultado: object): number | undefined;
    /** Tempo já medido do resultado, ou 0. */
    tempoDe(resultado: object | undefined): number;
    assinar(avisar: () => void): () => void;
}

function criarCronometro(): Cronometro {
    let inicio = 0;
    const medidos = new WeakMap<object, number>();
    const ouvintes = new Set<() => void>();
    return {
        recomecar() {
            inicio = performance.now();
        },
        medir(resultado) {
            if (medidos.has(resultado)) return undefined;
            const ms = Math.round(performance.now() - inicio);
            medidos.set(resultado, ms);
            ouvintes.forEach((avisar) => avisar());
            return ms;
        },
        tempoDe(resultado) {
            return resultado ? (medidos.get(resultado) ?? 0) : 0;
        },
        assinar(avisar) {
            ouvintes.add(avisar);
            return () => {
                ouvintes.delete(avisar);
            };
        },
    };
}

// --- pré-carga ---

/**
 * Dispara as consultas sem filtro antes de a página montar, pelo mesmo cache que `useConsulta` lê.
 * O cache junta chamadas iguais em andamento, então a página, ao montar, recebe a resposta que já
 * está chegando, sem nova ida ao modelo. A maquete usa isso para consultar em paralelo com o
 * download do seu pedaço do bundle (feature 008, T027). Falhas ficam para o hook mostrar.
 */
export function precarregarConsultas(consultas: readonly Consulta[]): void {
    for (const consulta of consultas) {
        try {
            void querySemanticModel(CONECTOR, aplicarFiltros(consulta), false).catch(() => undefined);
        } catch {
            // a pré-carga é só um atalho: a página consulta de novo e mostra o erro
        }
    }
}

// --- hook ---

/**
 * Executa uma consulta de página com os filtros escolhidos e devolve o estado para o visual.
 * Usa o cache do template: a mesma consulta com os mesmos filtros não vai de novo ao modelo.
 */
export function useConsulta(consulta: Consulta, valores?: ValoresDeFiltro): EstadoDaConsulta {
    const chaveDosValores = JSON.stringify(valores ?? {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const dax = useMemo(() => aplicarFiltros(consulta, valores), [consulta, chaveDosValores]);
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONECTOR, query: dax });

    const [cronometro] = useState(criarCronometro);

    // O cronômetro recomeça quando o DAX muda (outra consulta ou outros filtros).
    useEffect(() => {
        cronometro.recomecar();
    }, [cronometro, dax]);

    useEffect(() => {
        if (!data) return;
        const medido = cronometro.medir(data);
        if (medido === undefined) return;
        registrarTempo({
            nome: consulta.nome,
            ms: medido,
            linhas: data.status === "success" ? data.table.rows.length : 0,
            cache: data.fromCache,
            erro: data.status === "error",
        });
    }, [cronometro, data, consulta.nome]);

    const ms = useSyncExternalStore(cronometro.assinar, () => cronometro.tempoDe(data ?? undefined));

    if (isLoading || (!data && !error)) return { estado: "carregando" };
    if (data?.status === "success") {
        return { estado: "sucesso", colunas: data.table.columns, linhas: data.table.rows, ms, cache: data.fromCache };
    }
    const erro: ErroDoConector = data?.status === "error"
        ? data.error
        : { category: "unknown", message: error?.message ?? "erro desconhecido" };
    if (ehAcessoNegado(erro)) return { estado: "acessoNegado", mensagem: MENSAGEM_ACESSO_NEGADO };
    return { estado: "erro", mensagem: mensagemDeErro(erro), detalhe: erro.message };
}
