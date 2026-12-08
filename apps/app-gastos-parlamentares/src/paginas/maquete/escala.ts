// Escalas e textos da maquete (feature 008, T011). Funções puras: recebem números já vindos das
// medidas e só os convertem em cor, altura ou texto (FR-011, research R6).

import { rotuloDoMes, valorDaMetrica, type DadosDaMaquete, type Metrica, type SerieDeUf } from "./dados";

/** Paradas da escala de variação (research R6): queda em aço, zero em prata, alta em Ember. */
export const COR_QUEDA = "#5E646C";
export const COR_ZERO = "#C5C9CE";
export const COR_ALTA = "#F02A32";
/** Sem mês de comparação (2019) ou sem base no ano anterior. */
export const COR_SEM_COMPARACAO = "#33373E";
/** Variação em que a cor satura: ±40%. */
export const LIMITE_DA_ESCALA = 0.4;

const ALTURA_BASE = 0.35;
const ALTURA_MAXIMA = 16;

function rgb(hex: string): [number, number, number] {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hex([r, g, b]: [number, number, number]): string {
    return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function misturar(a: string, b: string, t: number): string {
    const [ca, cb] = [rgb(a), rgb(b)];
    return hex([0, 1, 2].map((k) => ca[k] + (cb[k] - ca[k]) * t) as [number, number, number]);
}

/** Cor contínua da variação: −40% ou menos em aço, 0% em prata, +40% ou mais em Ember. */
export function corDaVariacao(variacao: number | null | undefined): string {
    if (variacao === null || variacao === undefined || !Number.isFinite(variacao)) return COR_SEM_COMPARACAO;
    const t = Math.max(-1, Math.min(1, variacao / LIMITE_DA_ESCALA));
    return t < 0 ? misturar(COR_ZERO, COR_QUEDA, -t) : misturar(COR_ZERO, COR_ALTA, t);
}

/** Altura do bloco: base fixa mais a fração do maior valor da métrica em todos os meses. */
export function alturaDoBloco(valor: number | null, maximoDaMetrica: number): number {
    if (!valor || valor <= 0 || maximoDaMetrica <= 0) return ALTURA_BASE;
    return ALTURA_BASE + (Math.min(valor, maximoDaMetrica) / maximoDaMetrica) * ALTURA_MAXIMA;
}

// --- formatos ---

const umaCasa = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const semCasa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** "R$ 1,7 mi", "R$ 621,9 mil", "R$ 950" ou "–". */
export function moeda(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || !Number.isFinite(valor)) return "–";
    const a = Math.abs(valor);
    if (a >= 1e6) return `R$ ${umaCasa.format(valor / 1e6)} mi`;
    if (a >= 1e3) return `R$ ${umaCasa.format(valor / 1e3)} mil`;
    return `R$ ${semCasa.format(valor)}`;
}

/** "▲ 4,2%", "▼ 20,8%", "0,0%" ou "–" (variação vazia nunca vira 0%). */
export function percentual(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || !Number.isFinite(valor)) return "–";
    const texto = `${umaCasa.format(Math.abs(valor) * 100)}%`;
    if (texto === "0,0%") return texto;
    return `${valor > 0 ? "▲" : "▼"} ${texto}`;
}

/** Inteiro com separador de milhar ("1.234") ou "–". */
export function inteiro(valor: number | null | undefined): string {
    return valor === null || valor === undefined || !Number.isFinite(valor) ? "–" : semCasa.format(valor);
}

/**
 * Classe de cor do texto pequeno de uma variação: alta em gelo, queda em prata; a seta ▲/▼ é o sinal.
 * O Ember não serve a texto pequeno sobre o grafite (4,3:1, abaixo de 4,5:1): fica para o valor
 * grande do cartão e para marcas que não são texto (T026).
 */
export function classeDaVariacao(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || !Number.isFinite(valor) || valor === 0) return "text-muted-foreground";
    return valor > 0 ? "text-foreground" : "text-muted-foreground";
}

// --- texto alternativo ---

/**
 * Resumo do mês para leitor de tela (FR-016): as três UFs de maior gasto do recorte e a variação do
 * recorte. Ex.: "Em out/26, as UFs com maior gasto foram SP (R$ 1,7 mi), BA (R$ 1,6 mi) e
 * RJ (R$ 1,5 mi); o Brasil gastou 22,1% menos que em out/25."
 */
export function textoAlternativo(
    dados: DadosDaMaquete,
    i: number,
    metrica: Metrica,
    ufs: readonly SerieDeUf[],
    nomeDoRecorte: string,
    variacaoDoRecorte: number | null,
): string {
    const mes = dados.meses[i];
    if (!mes) return "";
    const tres = ufs.slice(0, 3).map((u) => `${u.sigla} (${moeda(valorDaMetrica(u, metrica, i))})`);
    const lista = tres.length > 1 ? `${tres.slice(0, -1).join(", ")} e ${tres[tres.length - 1]}` : (tres[0] ?? "");
    const oQue = metrica === "total" ? "maior gasto" : "maior gasto por deputado";
    let frase = `Em ${mes.rotulo}, as UFs com ${oQue} foram ${lista}`;
    if (variacaoDoRecorte !== null && Number.isFinite(variacaoDoRecorte)) {
        const anterior = rotuloDoMes(mes.ano - 1, mes.mes);
        const quanto = umaCasa.format(Math.abs(variacaoDoRecorte) * 100);
        frase += variacaoDoRecorte === 0
            ? `; ${nomeDoRecorte} gastou o mesmo que em ${anterior}`
            : `; ${nomeDoRecorte} gastou ${quanto}% ${variacaoDoRecorte > 0 ? "mais" : "menos"} que em ${anterior}`;
    }
    return `${frase}.`;
}
