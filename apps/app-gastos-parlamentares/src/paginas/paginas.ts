// Páginas do app, na ordem das abas, com os nomes internos do relatório rpt-gastos-parlamentares.

export interface Pagina {
    /** Nome interno, usado no endereço (`#emendas`) e no campo `pagina` das consultas. */
    readonly id: "emendas" | "calendario" | "confianca";
    readonly nome: string;
    /** Origem dos dados no rodapé: as mesmas tabelas do rodapé da página no relatório. */
    readonly origem: string;
}

export const PAGINAS: readonly Pagina[] = [
    { id: "emendas", nome: "Emendas", origem: "sm-gastos · Emendas × Tipo de emenda × Função" },
    {
        id: "calendario",
        nome: "Calendário",
        origem: "sm-gastos · Despesas × Calendário (competência) × Tipo de despesa",
    },
    {
        id: "confianca",
        nome: "Confiança no dado",
        origem: "sm-gastos · Emendas × Localidade · Despesas × Fornecedor · Verificações de qualidade",
    },
];

/** Página do endereço (`#calendario`), ou a primeira quando o endereço não diz qual. */
export function paginaDoEndereco(hash: string): Pagina {
    const id = hash.replace(/^#/, "");
    return PAGINAS.find((p) => p.id === id) ?? PAGINAS[0];
}
