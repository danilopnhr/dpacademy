import { createContext } from "react";

/**
 * Elemento do cabeçalho onde a página atual põe os filtros dela (por portal). O layout é um só para
 * todas as páginas: trocar de página não recria o cabeçalho nem as abas, e o foco do teclado fica na
 * aba escolhida.
 */
export const FiltrosDoCabecalho = createContext<HTMLElement | null>(null);
