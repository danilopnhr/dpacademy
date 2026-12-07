// Páginas do app, na ordem das abas: as três da 007 com os nomes internos do relatório
// rpt-gastos-parlamentares e a maquete da 008, que só o app tem.

export interface Pagina {
    /** Nome interno, usado no endereço (`#emendas`) e no campo `pagina` das consultas. */
    readonly id: "emendas" | "calendario" | "confianca" | "maquete";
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
    // Página só do app (feature 008), sem equivalente no relatório.
    { id: "maquete", nome: "Brasil em maquete", origem: "sm-gastos · Despesas × UF × Calendário · malha das UFs: IBGE" },
];

/** Página do endereço (`#calendario`), ou a primeira quando o endereço não diz qual. */
export function paginaDoEndereco(hash: string): Pagina {
    const id = hash.replace(/^#/, "");
    return PAGINAS.find((p) => p.id === id) ?? PAGINAS[0];
}
