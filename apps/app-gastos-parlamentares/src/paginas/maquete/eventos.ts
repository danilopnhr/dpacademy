// Notas de evento da linha do tempo (feature 008, FR-006; data-model "Eventos"). Texto editorial
// fixo, sem número: os números da página vêm todos do modelo.

const EVENTOS: Readonly<Record<string, string>> = {
    "2020-3": "Março de 2020: pandemia. Sessões remotas, viagens e escritórios param.",
    "2022-10": "Outubro de 2022: eleição. A divulgação da atividade parlamentar é vedada no período eleitoral.",
    "2026-10": "Outubro de 2026: eleição.",
};

const DEZEMBRO = "Dezembro: fim do ano legislativo; o saldo da cota não passa para o ano seguinte.";

/** Texto da nota do mês, ou `null` quando o mês não tem evento. */
export function eventoDoMes(ano: number, mes: number): string | null {
    return EVENTOS[`${ano}-${mes}`] ?? (mes === 12 ? DEZEMBRO : null);
}

/** Meses com evento próprio (sem os dezembros), para as marcas da série mensal. */
export function ehMesDeEvento(ano: number, mes: number): boolean {
    return `${ano}-${mes}` in EVENTOS;
}
