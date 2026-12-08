// Filtros das consultas de página (feature 007, T011 e T012).
//
// Cada valor escolhido entra como `TREATAS({...}, 'Tabela'[Coluna])` num `CALCULATETABLE` em volta
// da expressão do `EVALUATE`, para `SUMMARIZECOLUMNS` e `ROW` do mesmo jeito. Só as colunas
// declaradas em `consulta.filtros` são aceitas.
//
// Este arquivo não importa React nem usa o alias `@/`: o script de paridade
// (tools/app/consultas_app.mjs) o carrega direto com o Node, para montar o mesmo DAX que o app.

import type { Consulta } from "./consulta";

/** Valores escolhidos por coluna de filtro; lista vazia ou ausente = sem filtro. */
export type ValoresDeFiltro = Readonly<Record<string, readonly (string | number)[] | undefined>>;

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

/**
 * Só os filtros da página que a consulta declara. Um filtro de página não vale para toda consulta
 * (no Calendário, a divulgação ignora o tipo de despesa), e `aplicarFiltros` recusa os outros.
 */
export function filtrosDeclarados(consulta: Consulta, valores: ValoresDeFiltro = {}): ValoresDeFiltro {
    return Object.fromEntries(Object.entries(valores).filter(([coluna]) => consulta.filtros.includes(coluna)));
}
