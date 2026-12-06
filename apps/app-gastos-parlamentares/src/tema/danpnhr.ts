// Tema DANPNHR do app-gastos-parlamentares (feature 007, research R6), versão Light Editorial do
// guia `.design system/DANPNHR_Design_System_Brand_Book.md` (§9, §12).
//
// Os mesmos tokens do tema do relatório (tools/relatorio/tema-dpacademy.json), para que a diferença
// visual entre app e relatório venha da plataforma, não de escolhas de design (FR-005).
//
// A fonte de verdade dos visuais é `src/global.css`: os componentes de @microsoft/fabric-visuals
// leem as variáveis CSS (`--color-*`, `--color-data-*`, `--font-*`) por `useCssTheme()`. Este
// arquivo guarda os mesmos valores para o código TypeScript (componentes do cabeçalho, das abas e
// anotações), e o teste `danpnhr.spec.ts` confere que os dois estão iguais. As cores que dependem do
// valor (mapa de calor, variações, qualidade) vêm das medidas de cor do modelo, como no relatório.

/** Paleta DANPNHR: principal (§4.1) e auxiliar da versão clara (§4.2). */
export const cores = {
    /** Obsidian Black: o mais escuro da paleta. */
    obsidian: "#08090B",
    /** Deep Graphite: estrutura (pílula da data, aba atual, série principal). */
    grafite: "#17191D",
    /** Steel Gray: texto secundário, contornos e série complementar (5,9:1 no branco). */
    aco: "#62676E",
    /** Silver Metal: série complementar e detalhes metálicos; nunca texto sobre fundo claro. */
    prata: "#C5C9CE",
    /** Ice Silver: texto sobre o grafite (cerca de 15:1). */
    gelo: "#ECEEF0",
    /** Blood Red: série prioritária, alerta, variação para cima, filete do cabeçalho (6,9:1 no branco). */
    vermelho: "#B5121B",
    /** Charcoal: texto principal. */
    texto: "#202328",
    /** Soft Steel: bordas e divisores. */
    linha: "#D9DDE1",
    /** Mist Gray: fundo da página. */
    fundo: "#F4F5F6",
    /** Editorial White: fundo dos visuais e do cabeçalho. */
    branco: "#FFFFFF",
} as const;

/**
 * Cores das séries, na ordem dos `dataColors` do tema do relatório. Os componentes pedem dez
 * (`--color-data-1` a `--color-data-10`); as duas últimas, que o relatório não tem, repetem o aço e
 * o grafite, para não trazer cor de fora da paleta (§4.4).
 */
export const series = [
    cores.prata,
    cores.grafite,
    cores.aco,
    cores.vermelho,
    cores.texto,
    "#8E939A",
    cores.gelo,
    cores.obsidian,
    cores.aco,
    cores.grafite,
] as const;

/**
 * Famílias de fonte (§5): Inter no texto e nos títulos (H1 a H3), Cinzel só no wordmark DANPNHR.
 * As duas vão com o app (@fontsource), então ninguém depende de tê-las instaladas.
 */
export const fontes = {
    display: "Cinzel, Georgia, 'Times New Roman', serif",
    texto: "Inter, 'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",
} as const;
