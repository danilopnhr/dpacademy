import type { Consulta } from "./consulta";

// Contrato do app, página "Confiança no dado" (T022). Mesmas colunas e medidas dos visuais da página
// no relatório rpt-gastos-parlamentares. A página não tem filtros.

/** Barras da participação de cada nível de localidade no valor pago em emendas (três últimos anos). */
export const pagoPorLocalidade: Consulta = {
    nome: "pagoPorLocalidade",
    pagina: "confianca",
    dax: `EVALUATE
SUMMARIZECOLUMNS(Localidade[Nível localidade], "Participação", [% do pago por localidade])
ORDER BY [Participação] DESC`,
    filtros: [],
};

/** Barras da participação do gasto da cota por situação do fornecedor no Portal da Transparência. */
export const gastoPorSituacao: Consulta = {
    nome: "gastoPorSituacao",
    pagina: "confianca",
    dax: `EVALUATE
SUMMARIZECOLUMNS(Fornecedor[Situação portal], "Participação", [% do gasto por situação])
ORDER BY [Participação] DESC`,
    filtros: [],
};

/** Título da página e os cartões de qualidade, sanções e próximos passos. */
export const confiancaCartoes: Consulta = {
    nome: "confiancaCartoes",
    pagina: "confianca",
    dax: `EVALUATE
ROW(
    "Título", [Título da confiança],
    "Qualidade", [Texto da qualidade],
    "Data", [Data da última verificação],
    "Cor", [Cor da qualidade],
    "Sancionado", [% do gasto com fornecedor sancionado],
    "Sanções", [Texto das sanções],
    "Fila", [Texto da fila de fornecedores],
    "Janela", [Texto da janela de três anos]
)`,
    filtros: [],
};
