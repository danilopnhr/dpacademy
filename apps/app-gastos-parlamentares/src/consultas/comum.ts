import type { Consulta } from "./consulta";

// Contrato do app, "Comum a todas as páginas".

/** Data dos dados na pílula preta do cabeçalho (FR-009). */
export const dataDosDados: Consulta = {
    nome: "dataDosDados",
    pagina: "comum",
    dax: `EVALUATE ROW("Data dos dados", [Texto da data dos dados])`,
    filtros: [],
};
