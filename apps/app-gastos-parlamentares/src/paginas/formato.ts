// Formatos dos números do relatório, para o app mostrar igual (pt-BR).

const umaCasa = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const semCasa = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** "R$ 4,2 Bi", como os rótulos do relatório (unidade bilhões, uma casa). */
export function reaisEmBilhoes(valor: number): string {
    return `R$ ${umaCasa.format(valor / 1e9)} Bi`;
}

/** "R$ 5 Mi", como os rótulos da divulgação no relatório (unidade milhões, sem casa). */
export function reaisEmMilhoes(valor: number): string {
    return `R$ ${semCasa.format(valor / 1e6)} Mi`;
}

/** "▲ 131%", "▼ 4%" ou "0%", o formato das medidas de variação do modelo. */
export function variacao(valor: number): string {
    const texto = `${semCasa.format(Math.abs(valor) * 100)}%`;
    if (texto === "0%") return texto;
    return `${valor > 0 ? "▲" : "▼"} ${texto}`;
}

/** "85,1%", como os rótulos de participação do relatório (uma casa). */
export function porcentagem(valor: number): string {
    return `${umaCasa.format(valor * 100)}%`;
}

/**
 * "02/12/2026 12:35" a partir da data e hora do modelo ("2026-12-02T12:35:57.750"), sem conversão de
 * fuso: o horário é o gravado na carga, como o relatório mostra.
 */
export function dataEHora(valor: string): string {
    const achado = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(valor);
    if (!achado) return valor;
    const [, ano, mes, dia, hora, minuto] = achado;
    return hora ? `${dia}/${mes}/${ano} ${hora}:${minuto}` : `${dia}/${mes}/${ano}`;
}
