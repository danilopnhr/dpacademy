// Tema DANPNHR do app-gastos-parlamentares (feature 007, research R6), versão Dark Premium do guia
// `.design system/DANPNHR_Design_System_Brand_Book.md` (§8, §12), como o relatório.
//
// Os mesmos tokens do tema do relatório (tools/relatorio/tema-dpacademy.json), para que a diferença
// visual entre app e relatório venha da plataforma, não de escolhas de design (FR-005).
//
// A fonte de verdade dos visuais é `src/global.css`: os componentes de @microsoft/fabric-visuals
// leem as variáveis CSS (`--color-*`, `--color-data-*`, `--font-*`) por `useCssTheme()`. Este
// arquivo guarda os mesmos valores para o código TypeScript (componentes do cabeçalho, das abas e
// anotações), e o teste `danpnhr.spec.ts` confere que os dois estão iguais. As cores que dependem do
// valor (mapa de calor, variações, qualidade) vêm das medidas de cor do modelo, como no relatório,
// e já assumem fundo escuro.

/** Paleta DANPNHR (§4.1). */
export const cores = {
    /** Obsidian Black: fundo da página e pílula da data. */
    obsidian: "#08090B",
    /** Deep Graphite: cartões, cabeçalho e visuais. */
    grafite: "#17191D",
    /** Grafite claro: bordas, divisores e fundos sutis sobre o grafite. */
    linha: "#2A2D33",
    /** Steel Gray: contornos e série complementar (3,1:1 no grafite; nunca texto). */
    aco: "#62676E",
    /** Entre aço e prata: série complementar. */
    medio: "#8E939A",
    /** Silver Metal: texto secundário, wordmark e série principal (cerca de 10:1 no grafite). */
    prata: "#C5C9CE",
    /** Ice Silver: texto principal e aba atual. */
    gelo: "#ECEEF0",
    /** Blood Red: filete de marca do cabeçalho e fundo da aba atual. */
    vermelho: "#B5121B",
    /** Ember Red: série prioritária e variação para cima. 4,3:1 no grafite, só para texto grande ou marcas. */
    ember: "#F02A32",
    /**
     * Ember clareado, só para texto pequeno em vermelho (link "Limpar" dos filtros, erro e aviso de
     * login): 4,9:1 no grafite e 5,5:1 no obsidian. O Ember puro fica abaixo de 4,5:1 no grafite.
     */
    alerta: "#F3474F",
} as const;

/**
 * Cores das séries, na ordem dos `dataColors` do tema do relatório. Os componentes pedem dez
 * (`--color-data-1` a `--color-data-10`); as duas últimas, que o relatório não tem, repetem o aço e
 * a prata, para não trazer cor de fora da paleta (§4.4).
 */
export const series = [
    cores.vermelho,
    cores.gelo,
    cores.prata,
    cores.ember,
    cores.medio,
    cores.linha,
    cores.aco,
    cores.obsidian,
    cores.aco,
    cores.prata,
] as const;

/**
 * Famílias de fonte (§5): Inter no texto e nos títulos (H1 a H3), Cinzel só no wordmark DANPNHR.
 * As duas vão com o app (@fontsource), então ninguém depende de tê-las instaladas.
 */
export const fontes = {
    display: "Cinzel, Georgia, 'Times New Roman', serif",
    texto: "Inter, 'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",
} as const;
