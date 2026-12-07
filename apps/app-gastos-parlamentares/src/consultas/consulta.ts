// Formato de uma consulta de página (specs/007-gastos-app/data-model.md, "Consulta de página").
// O teste de contrato tests/unit/test_app_gastos.py lê as constantes exportadas de
// src/consultas/*.ts neste formato. O cliente que executa as consultas com filtros é a T011.

export type PaginaDaConsulta = "comum" | "emendas" | "calendario" | "confianca" | "maquete";

export interface Consulta {
    /** Nome do contrato do app, igual ao da constante exportada. */
    readonly nome: string;
    readonly pagina: PaginaDaConsulta;
    /** `EVALUATE` com `SUMMARIZECOLUMNS` ou `ROW`, só com colunas e medidas do `sm-gastos`. */
    readonly dax: string;
    /** Colunas de filtro aceitas, no formato `'Tabela'[Coluna]`. */
    readonly filtros: readonly string[];
}

/** Conector do `sm-gastos` no `rayfin.yml`. */
export const CONECTOR = "smgastos";
