import type { ReactElement, ReactNode } from "react";
import { useCssTheme } from "@microsoft/fabric-visuals";

import { ThemeContext } from "@/hooks/theme.context";

/** Provedor de tema como o de `main.tsx`, para renderizar páginas que usam `useThemeContext()`. */
export function ComTema({ children }: { children: ReactNode }): ReactElement {
    const theme = useCssTheme();
    return <ThemeContext.Provider value={{ isDark: true, toggleTheme: () => {}, theme }}>{children}</ThemeContext.Provider>;
}
