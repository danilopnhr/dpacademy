import type { Consulta } from "./consulta";

// Contrato do app, página "Emendas" (T013). Mesmas colunas e medidas dos visuais da página no
// relatório rpt-gastos-parlamentares; o filtro de Função é a lista suspensa do cabeçalho.

const FUNCAO = "'Função'[Função]";

/** Colunas empilhadas do valor pago por ano e grupo de emenda, com a variação na dica. */
export const emendasPorAnoGrupo: Consulta = {
    nome: "emendasPorAnoGrupo",
    pagina: "emendas",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    'Calendário'[Ano],
    'Tipo de emenda'[Grupo emenda],
    "Pago", [Emendas pago],
    "Variação", [Emendas pago, variação vs ano anterior]
)
ORDER BY 'Calendário'[Ano], 'Tipo de emenda'[Grupo emenda]`,
    filtros: [FUNCAO],
};

/**
 * Os três cartões de apoio. O primeiro segue o filtro de Função; o segundo e o terceiro não (no
 * relatório, o filtro não vale para esses cartões), por isso o `REMOVEFILTERS('Função')`.
 */
export const emendasApoio: Consulta = {
    nome: "emendasApoio",
    pagina: "emendas",
    dax: `EVALUATE
ROW(
    "Individuais", [Individuais 2022 para 2023],
    "Cor das individuais", [Cor da variação das individuais],
    "Por real de cota", CALCULATE([Emendas individuais por real de cota], REMOVEFILTERS('Função')),
    "Texto por real de cota", CALCULATE([Texto do recorte por real de cota], REMOVEFILTERS('Função')),
    "Saúde", CALCULATE([Participação da Saúde], REMOVEFILTERS('Função')),
    "Janela", CALCULATE([Texto da janela de três anos], REMOVEFILTERS('Função'))
)`,
    filtros: [FUNCAO],
};

/** Nota do último ano, que é parcial ("2026 parcial, dados até nov"). */
export const notaAnoParcial: Consulta = {
    nome: "notaAnoParcial",
    pagina: "emendas",
    dax: `EVALUATE ROW("Nota", [Nota do ano parcial])`,
    filtros: [],
};

/** Opções da lista suspensa de Função. */
export const opcoesDeFuncao: Consulta = {
    nome: "opcoesDeFuncao",
    pagina: "emendas",
    dax: `EVALUATE VALUES('Função'[Função])
ORDER BY 'Função'[Função]`,
    filtros: [],
};
