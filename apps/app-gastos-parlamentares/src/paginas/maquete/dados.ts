// Linhas das consultas da maquete -> séries alinhadas à lista de meses (feature 008, T010).
//
// Só escolhe e organiza linhas: nenhuma soma, divisão nem comparação produz número exibido
// (data-model, "Derivações permitidas"; FR-011). Cada número vem de uma medida do sm-gastos no grão
// em que é mostrado (UF × mês, região × mês ou Brasil × mês).

export type Metrica = "total" | "porDeputado";

export interface Mes {
    readonly ano: number;
    /** 1 a 12. */
    readonly mes: number;
    /** "out/26". */
    readonly rotulo: string;
}

/** Séries de um recorte, uma posição por mês da lista; `null` quando a medida veio vazia. */
export interface Serie {
    readonly gasto: readonly (number | null)[];
    readonly deputados: readonly (number | null)[];
    readonly porDeputado: readonly (number | null)[];
    readonly variacao: readonly (number | null)[];
}

export interface SerieDeUf extends Serie {
    readonly sigla: string;
    readonly nome: string;
    readonly regiao: string;
}

export interface SerieAgregada extends Serie {
    readonly acumulado: readonly (number | null)[];
    readonly variacaoAcumulado: readonly (number | null)[];
}

export interface SerieDoBrasil extends SerieAgregada {
    readonly semUf: readonly (number | null)[];
}

export interface DadosDaMaquete {
    readonly meses: readonly Mes[];
    readonly porUf: Readonly<Record<string, SerieDeUf>>;
    readonly porRegiao: Readonly<Record<string, SerieAgregada>>;
    readonly brasil: SerieDoBrasil;
    /** Regiões em ordem alfabética. */
    readonly regioes: readonly string[];
}

type Linha = readonly unknown[];

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const;

export function rotuloDoMes(ano: number, mes: number): string {
    return `${MESES[mes - 1]}/${String(ano).slice(-2)}`;
}

/** Nome do mês por extenso abreviado ("out"), para textos como "jan a out de 2025". */
export function nomeCurtoDoMes(mes: number): string {
    return MESES[mes - 1];
}

const numero = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const texto = (v: unknown): string => (typeof v === "string" ? v : String(v ?? ""));
const chave = (ano: number, mes: number): string => `${ano}-${mes}`;

type Valores = (number | null)[];

/** Séries em montagem (mutáveis); saem como as interfaces somente leitura acima. */
interface SerieEmMontagem {
    gasto: Valores;
    deputados: Valores;
    porDeputado: Valores;
    variacao: Valores;
}
interface AgregadaEmMontagem extends SerieEmMontagem {
    acumulado: Valores;
    variacaoAcumulado: Valores;
}

function vazia(n: number): Valores {
    return Array.from({ length: n }, () => null);
}

function serieVazia(n: number): SerieEmMontagem {
    return { gasto: vazia(n), deputados: vazia(n), porDeputado: vazia(n), variacao: vazia(n) };
}

function agregadaVazia(n: number): AgregadaEmMontagem {
    return { ...serieVazia(n), acumulado: vazia(n), variacaoAcumulado: vazia(n) };
}

/**
 * Monta as séries a partir das linhas das três consultas por mês. A ordem das colunas é a do DAX
 * de `src/consultas/maquete.ts`:
 * - `maqueteBrasilMes`: Ano, Nº do mês, Gasto, Deputados, Por deputado, Variação, Acumulado,
 *   Variação do acumulado, Sem UF;
 * - `maqueteRegiaoMes`: Região, Ano, Nº do mês, Gasto, Deputados, Por deputado, Variação,
 *   Acumulado, Variação do acumulado;
 * - `maqueteUfMes`: UF, Nome UF, Região, Ano, Nº do mês, Gasto, Deputados, Por deputado, Variação.
 *
 * A lista de meses vem do Brasil (ou das UFs, se a consulta do Brasil falhar), que já chega cortada
 * no último mês completo do modelo.
 */
export function montarDados(
    brasilMes: readonly Linha[],
    regiaoMes: readonly Linha[],
    ufMes: readonly Linha[],
): DadosDaMaquete {
    // Se a consulta do Brasil falhar, os meses vêm das linhas das UFs: uma consulta com erro não
    // derruba a maquete (FR-017).
    const anoEMes = brasilMes.length > 0
        ? brasilMes.map((l) => [Number(l[0]), Number(l[1])] as const)
        : ufMes.map((l) => [Number(l[3]), Number(l[4])] as const);
    const unicos = new Map<string, { ano: number; mes: number }>();
    for (const [ano, mes] of anoEMes) {
        if (Number.isInteger(ano) && mes >= 1 && mes <= 12) unicos.set(chave(ano, mes), { ano, mes });
    }
    const meses: Mes[] = [...unicos.values()]
        .sort((a, b) => a.ano - b.ano || a.mes - b.mes)
        .map((m) => ({ ...m, rotulo: rotuloDoMes(m.ano, m.mes) }));
    const posicao = new Map(meses.map((m, i) => [chave(m.ano, m.mes), i]));
    const n = meses.length;

    const brasil = { ...agregadaVazia(n), semUf: vazia(n) };
    for (const l of brasilMes) {
        const i = posicao.get(chave(Number(l[0]), Number(l[1])));
        if (i === undefined) continue;
        brasil.gasto[i] = numero(l[2]);
        brasil.deputados[i] = numero(l[3]);
        brasil.porDeputado[i] = numero(l[4]);
        brasil.variacao[i] = numero(l[5]);
        brasil.acumulado[i] = numero(l[6]);
        brasil.variacaoAcumulado[i] = numero(l[7]);
        brasil.semUf[i] = numero(l[8]);
    }

    const porRegiao: Record<string, AgregadaEmMontagem> = {};
    for (const l of regiaoMes) {
        const regiao = texto(l[0]);
        const i = posicao.get(chave(Number(l[1]), Number(l[2])));
        if (!regiao || i === undefined) continue;
        const r = (porRegiao[regiao] ??= agregadaVazia(n));
        r.gasto[i] = numero(l[3]);
        r.deputados[i] = numero(l[4]);
        r.porDeputado[i] = numero(l[5]);
        r.variacao[i] = numero(l[6]);
        r.acumulado[i] = numero(l[7]);
        r.variacaoAcumulado[i] = numero(l[8]);
    }

    const porUf: Record<string, SerieEmMontagem & { sigla: string; nome: string; regiao: string }> = {};
    for (const l of ufMes) {
        const sigla = texto(l[0]);
        const i = posicao.get(chave(Number(l[3]), Number(l[4])));
        if (!sigla || i === undefined) continue;
        const u = (porUf[sigla] ??= { sigla, nome: texto(l[1]), regiao: texto(l[2]), ...serieVazia(n) });
        u.gasto[i] = numero(l[5]);
        u.deputados[i] = numero(l[6]);
        u.porDeputado[i] = numero(l[7]);
        u.variacao[i] = numero(l[8]);
    }

    return { meses, porUf, porRegiao, brasil, regioes: Object.keys(porRegiao).sort((a, b) => a.localeCompare(b, "pt-BR")) };
}

/** Valor da métrica numa série, no mês `i`. */
export function valorDaMetrica(serie: Serie, metrica: Metrica, i: number): number | null {
    return (metrica === "total" ? serie.gasto : serie.porDeputado)[i] ?? null;
}

/** Recorte agregado escolhido: a região, ou o Brasil quando não há região. */
export function recorte(dados: DadosDaMaquete, regiao: string | null): SerieAgregada {
    return (regiao && dados.porRegiao[regiao]) || dados.brasil;
}

/** UFs do recorte, ordenadas pela métrica no mês (maior primeiro); UF sem valor vai para o fim. */
export function ufsOrdenadas(dados: DadosDaMaquete, metrica: Metrica, i: number, regiao: string | null): SerieDeUf[] {
    return Object.values(dados.porUf)
        .filter((u) => !regiao || u.regiao === regiao)
        .sort((a, b) => (valorDaMetrica(b, metrica, i) ?? -Infinity) - (valorDaMetrica(a, metrica, i) ?? -Infinity));
}

/** Maior valor da métrica entre todas as UFs e meses: a escala fixa da altura (FR-002). */
export function maximoDaMetrica(dados: DadosDaMaquete, metrica: Metrica): number {
    let maximo = 0;
    for (const u of Object.values(dados.porUf)) {
        for (const v of metrica === "total" ? u.gasto : u.porDeputado) if (v !== null && v > maximo) maximo = v;
    }
    return maximo;
}

/** "2026-10-31T00:00:00" -> { ano: 2026, mes: 10 }, sem fuso. */
export function mesDaData(valor: unknown): { ano: number; mes: number } | null {
    const achado = typeof valor === "string" ? /^(\d{4})-(\d{2})/.exec(valor) : null;
    return achado ? { ano: Number(achado[1]), mes: Number(achado[2]) } : null;
}
