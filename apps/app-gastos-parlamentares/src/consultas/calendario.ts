import type { Consulta } from "./consulta";

// Contrato do app, página "Calendário" (T018). Mesmas colunas e medidas dos visuais da página no
// relatório rpt-gastos-parlamentares. Partido e UF ficam no cabeçalho; o tipo de despesa, ao lado do
// título. A divulgação ignora o tipo (a medida já fixa o tipo "divulgação").

const TIPO = "'Tipo de despesa'[Tipo despesa]";
const PARTIDO = "Partido[Partido]";
const UF = "UF[Nome UF]";

/** Matriz ano × mês: texto da célula (com as marcas ● e ■), cores de fundo e fonte e a variação na dica. */
export const mapaDeCalor: Consulta = {
    nome: "mapaDeCalor",
    pagina: "calendario",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    'Calendário'[Ano],
    'Calendário'[Nº do mês],
    'Calendário'[Mês abreviado],
    "Valor", [Valor da célula do mapa de calor],
    "Fundo", [Cor de fundo do mapa de calor],
    "Fonte", [Cor da fonte do mapa de calor],
    "Variação", [Variação vs mesmo mês do ano anterior]
)
ORDER BY 'Calendário'[Ano], 'Calendário'[Nº do mês]`,
    filtros: [TIPO, PARTIDO, UF],
};

/** Colunas da divulgação por mês, 2021 × 2022. */
export const divulgacao2021x2022: Consulta = {
    nome: "divulgacao2021x2022",
    pagina: "calendario",
    dax: `EVALUATE
SUMMARIZECOLUMNS(
    'Calendário'[Nº do mês],
    'Calendário'[Mês abreviado],
    "2021", [Divulgação 2021],
    "2022", [Divulgação 2022]
)
ORDER BY 'Calendário'[Nº do mês]`,
    filtros: [PARTIDO, UF],
};

/** Subtítulo, fatos e o cartão do crescimento da divulgação. */
export const calendarioTextos: Consulta = {
    nome: "calendarioTextos",
    pagina: "calendario",
    dax: `EVALUATE
ROW(
    "Subtítulo", [Subtítulo do calendário],
    "Fatos", [Fatos do calendário],
    "Crescimento", [Crescimento da divulgação],
    "Texto do crescimento", [Texto do crescimento da divulgação],
    "Cor do crescimento", [Cor do crescimento da divulgação]
)`,
    filtros: [TIPO, PARTIDO, UF],
};

/** Opções da lista suspensa de tipo de despesa. */
export const opcoesDeTipoDeDespesa: Consulta = {
    nome: "opcoesDeTipoDeDespesa",
    pagina: "calendario",
    dax: `EVALUATE VALUES('Tipo de despesa'[Tipo despesa])
ORDER BY 'Tipo de despesa'[Tipo despesa]`,
    filtros: [],
};

/** Opções da lista suspensa de partido. */
export const opcoesDePartido: Consulta = {
    nome: "opcoesDePartido",
    pagina: "calendario",
    dax: `EVALUATE VALUES(Partido[Partido])
ORDER BY Partido[Partido]`,
    filtros: [],
};

/** Opções da lista suspensa de UF. */
export const opcoesDeUf: Consulta = {
    nome: "opcoesDeUf",
    pagina: "calendario",
    dax: `EVALUATE VALUES(UF[Nome UF])
ORDER BY UF[Nome UF]`,
    filtros: [],
};
