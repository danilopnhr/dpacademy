// Tema DataPin do app-gastos-parlamentares (feature 007, research R6).
//
// Os mesmos tokens do tema do relatório (workspace/rpt-gastos-parlamentares.Report/StaticResources/
// RegisteredResources/tema-dpacademy.json), para que a diferença visual entre app e relatório venha
// da plataforma, não de escolhas de design (FR-005).
//
// A fonte de verdade dos visuais é `src/global.css`: os componentes de @microsoft/fabric-visuals
// leem as variáveis CSS (`--color-*`, `--color-data-*`, `--font-*`) por `useCssTheme()`. Este
// arquivo guarda os mesmos valores para o código TypeScript (componentes do cabeçalho, das abas e
// anotações), e o teste `datapin.spec.ts` confere que os dois estão iguais. As cores que dependem do
// valor (mapa de calor, variações, qualidade) vêm das medidas de cor do modelo, como no relatório.

/** Paleta DataPin. */
export const cores = {
    /** Dourado da marca (2,56:1 no branco): só em elementos de marca, nunca em texto. */
    ouro: "#C89B3C",
    /** Dourado claro: texto sobre o preto (pílula da data, aba atual), cerca de 11:1. */
    ouroClaro: "#E6C76A",
    /** Dourado médio: marca de dado em destaque. */
    ouroMedio: "#B88A2E",
    /** Dourado escuro: texto em destaque e links (5,31:1 no branco). */
    ouroEscuro: "#8A6514",
    /** Preto da pílula da data e da aba atual. */
    preto: "#0D0D0D",
    /** Texto principal. */
    tinta: "#1A1A1A",
    /** Texto secundário e rótulos. */
    cinzaEscuro: "#595959",
    cinza: "#8C8C8C",
    cinzaClaro: "#A6A6A6",
    /** Borda e fundo neutro do relatório. */
    cinzaBorda: "#E6E6E6",
    /** Fundo da página. */
    fundo: "#F5F5F5",
    /** Fundo dos visuais e do cabeçalho. */
    branco: "#FFFFFF",
    /** Variação para cima. */
    verde: "#237A3B",
    /** Variação para baixo e verificação reprovada. */
    vermelho: "#A8322A",
} as const;

/**
 * Cores das séries, na ordem dos `dataColors` do tema do relatório. Os componentes pedem dez
 * (`--color-data-1` a `--color-data-10`); as duas últimas, que o relatório não tem, são o preto e a
 * faixa mais escura do mapa de calor do modelo (`#4D380B`).
 */
export const series = [
    cores.ouroMedio,
    cores.tinta,
    cores.cinza,
    cores.ouro,
    cores.cinzaEscuro,
    cores.cinzaClaro,
    cores.ouroClaro,
    cores.ouroEscuro,
    cores.preto,
    "#4D380B",
] as const;

/** Famílias de fonte: Georgia nos títulos de página; Montserrat no resto, com Segoe UI de reserva. */
export const fontes = {
    titulo: "Georgia, 'Times New Roman', serif",
    texto: "Montserrat, 'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",
} as const;
