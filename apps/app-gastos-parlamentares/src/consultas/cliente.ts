// Cliente das consultas de página (feature 007, T011; data-model "Consulta de página").
//
// - Filtros: cada valor escolhido entra como `TREATAS({...}, 'Tabela'[Coluna])` num
//   `CALCULATETABLE` em volta da expressão do `EVALUATE`, para `SUMMARIZECOLUMNS` e `ROW` do mesmo
//   jeito. Só as colunas declaradas em `consulta.filtros` são aceitas.
// - Estados: carregando, sucesso, erro com mensagem legível e acesso negado (401/403 do conector).
// - Tempo: cada resultado registra nome, milissegundos, linhas e se veio do cache, para o critério
//   de desempenho da comparação (lido pelo Playwright em `window.__temposDasConsultas`).

import { useEffect, useMemo, useRef } from "react";
import type { QueryColumn, QueryError } from "@microsoft/rayfin-connector-fabric-semanticmodel";

import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { CONECTOR, type Consulta } from "./consulta";

/** Valores escolhidos por coluna de filtro; lista vazia ou ausente = sem filtro. */
export type ValoresDeFiltro = Readonly<Record<string, readonly (string | number)[] | undefined>>;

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

// --- DAX ---

function literal(valor: string | number): string {
    if (typeof valor === "number") {
        if (!Number.isFinite(valor)) throw new Error(`valor de filtro inválido: ${valor}`);
        return String(valor);
    }
    return `"${valor.replace(/"/g, '""')}"`;
}

/**
 * Posições das palavras-chave no nível de cima do DAX (fora de parênteses, textos, nomes entre
 * aspas simples, colchetes e comentários).
 */
function palavrasNoTopo(dax: string): { palavra: string; inicio: number; fim: number }[] {
    const achadas: { palavra: string; inicio: number; fim: number }[] = [];
    const chave = /^(EVALUATE|ORDER\s+BY|DEFINE)\b/i;
    let profundidade = 0;
    let i = 0;
    while (i < dax.length) {
        const resto = dax.slice(i);
        const ch = dax[i];
        if (resto.startsWith("//") || resto.startsWith("--")) {
            const fim = dax.indexOf("\n", i);
            i = fim === -1 ? dax.length : fim;
            continue;
        }
        if (resto.startsWith("/*")) {
            const fim = dax.indexOf("*/", i + 2);
            i = fim === -1 ? dax.length : fim + 2;
            continue;
        }
        if (ch === '"' || ch === "'" || ch === "[") {
            const fecha = ch === "[" ? "]" : ch;
            let j = i + 1;
            while (j < dax.length) {
                if (dax[j] === fecha) {
                    if (fecha !== "]" && dax[j + 1] === fecha) { j += 2; continue; }
                    break;
                }
                j++;
            }
            i = j + 1;
            continue;
        }
        if (ch === "(") profundidade++;
        else if (ch === ")") profundidade--;
        else if (profundidade === 0 && /[A-Za-z]/.test(ch) && !/[\w]/.test(dax[i - 1] ?? "")) {
            const achado = chave.exec(resto);
            if (achado) {
                achadas.push({
                    palavra: achado[1].toUpperCase().replace(/\s+/, " "),
                    inicio: i,
                    fim: i + achado[0].length,
                });
                i += achado[0].length;
                continue;
            }
        }
        i++;
    }
    return achadas;
}

/**
 * DAX da consulta com os filtros escolhidos. Sem valores, devolve o DAX como está.
 * Recusa coluna que a consulta não declara, para um filtro não cair em silêncio.
 */
export function aplicarFiltros(consulta: Consulta, valores: ValoresDeFiltro = {}): string {
    const argumentos: string[] = [];
    for (const [coluna, lista] of Object.entries(valores)) {
        if (!lista || lista.length === 0) continue;
        if (!consulta.filtros.includes(coluna)) {
            throw new Error(`a consulta ${consulta.nome} não aceita filtro em ${coluna}`);
        }
        argumentos.push(`TREATAS({${lista.map(literal).join(", ")}}, ${coluna})`);
    }
    if (argumentos.length === 0) return consulta.dax;

    const palavras = palavrasNoTopo(consulta.dax);
    const evaluates = palavras.filter((p) => p.palavra === "EVALUATE");
    if (evaluates.length !== 1) {
        throw new Error(`a consulta ${consulta.nome} precisa de exatamente um EVALUATE para receber filtros`);
    }
    const evaluate = evaluates[0];
    const ordem = palavras.find((p) => p.palavra === "ORDER BY" && p.inicio > evaluate.inicio);
    const fimDaExpressao = ordem ? ordem.inicio : consulta.dax.length;
    const expressao = consulta.dax.slice(evaluate.fim, fimDaExpressao).trim();
    const depois = ordem ? `\n${consulta.dax.slice(ordem.inicio).trim()}` : "";

    return (
        `${consulta.dax.slice(0, evaluate.inicio)}EVALUATE\nCALCULATETABLE(\n    ${expressao},\n    `
        + `${argumentos.join(",\n    ")}\n)${depois}`
    );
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

    // O cronômetro recomeça quando o DAX muda (outra consulta ou outros filtros).
    const inicio = useRef({ dax, ms: performance.now() });
    if (inicio.current.dax !== dax) inicio.current = { dax, ms: performance.now() };
    const medido = useRef(new WeakMap<object, number>());

    const ms = data ? (medido.current.get(data) ?? Math.round(performance.now() - inicio.current.ms)) : 0;
    if (data && !medido.current.has(data)) medido.current.set(data, ms);

    useEffect(() => {
        if (!data) return;
        registrarTempo({
            nome: consulta.nome,
            ms: medido.current.get(data) ?? 0,
            linhas: data.status === "success" ? data.table.rows.length : 0,
            cache: data.fromCache,
            erro: data.status === "error",
        });
    }, [data, consulta.nome]);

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
