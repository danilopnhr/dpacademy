import type { Consulta } from "./consulta";

// Contrato do app, página "Brasil em maquete" (feature 008, T007;
// specs/008-gastos-maquete/contracts/app-maquete.md). Página só do app, sem equivalente no relatório.
//
// Nenhuma consulta aceita filtro: mês, região e UF são escolhidos entre as linhas já carregadas, sem
// nova ida ao modelo (research R7). Todas cortam o calendário no último mês completo do modelo
// (research R3); as medidas com DATEADD e DATESYTD trocam o filtro de 'Calendário'[Data] por dentro,
// então a base do ano anterior não é afetada pelo corte.

/** Gasto, deputados, gasto por deputado e variação de cada UF em cada mês (maquete, dica e ranking). */
export const maqueteUfMes: Consulta = {
    nome: "maqueteUfMes",
    pagina: "maquete",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    UF[UF], UF[Nome UF], UF[Região], 'Calendário'[Ano], 'Calendário'[Nº do mês],
    FILTER(ALL(UF[UF]), UF[UF] <> "Não informado"),
    FILTER(ALL('Calendário'[Data]), 'Calendário'[Data] <= [Último dia de mês completo]),
    "Gasto", [Gasto líquido],
    "Deputados", [Deputados com despesa],
    "Por deputado", [Gasto médio por deputado],
    "Variação", [Variação vs mesmo mês do ano anterior]
)
ORDER BY 'Calendário'[Ano], 'Calendário'[Nº do mês], UF[UF]`,
    filtros: [],
};

/** Os mesmos números por região, mais o acumulado no ano (barras por região e cartões com região). */
export const maqueteRegiaoMes: Consulta = {
    nome: "maqueteRegiaoMes",
    pagina: "maquete",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    UF[Região], 'Calendário'[Ano], 'Calendário'[Nº do mês],
    FILTER(ALL(UF[Região]), UF[Região] <> "Não informado"),
    FILTER(ALL('Calendário'[Data]), 'Calendário'[Data] <= [Último dia de mês completo]),
    "Gasto", [Gasto líquido],
    "Deputados", [Deputados com despesa],
    "Por deputado", [Gasto médio por deputado],
    "Variação", [Variação vs mesmo mês do ano anterior],
    "Acumulado", [Gasto acumulado no ano],
    "Variação do acumulado", [Acumulado no ano até o mês, variação]
)
ORDER BY 'Calendário'[Ano], 'Calendário'[Nº do mês], UF[Região]`,
    filtros: [],
};

/** Os números do Brasil por mês, com o gasto sem UF (cartões, série e nota do que fica fora do mapa). */
export const maqueteBrasilMes: Consulta = {
    nome: "maqueteBrasilMes",
    pagina: "maquete",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    'Calendário'[Ano], 'Calendário'[Nº do mês],
    FILTER(ALL('Calendário'[Data]), 'Calendário'[Data] <= [Último dia de mês completo]),
    "Gasto", [Gasto líquido],
    "Deputados", [Deputados com despesa],
    "Por deputado", [Gasto médio por deputado],
    "Variação", [Variação vs mesmo mês do ano anterior],
    "Acumulado", [Gasto acumulado no ano],
    "Variação do acumulado", [Acumulado no ano até o mês, variação],
    "Sem UF", [Gasto sem UF]
)
ORDER BY 'Calendário'[Ano], 'Calendário'[Nº do mês]`,
    filtros: [],
};

/** Último mês completo, para a nota que explica por que o mês corrente ficou fora. */
export const maqueteTextos: Consulta = {
    nome: "maqueteTextos",
    pagina: "maquete",
    dax: `EVALUATE ROW("Último mês completo", [Último dia de mês completo])`,
    filtros: [],
};
