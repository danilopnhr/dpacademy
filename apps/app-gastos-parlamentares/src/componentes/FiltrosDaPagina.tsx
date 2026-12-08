import { useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { FiltrosDoCabecalho } from "./filtros-do-cabecalho";

/** Filtros da página, mostrados no cabeçalho comum (área "Filtros da página"). */
export function FiltrosDaPagina({ children }: { children: ReactNode }): ReactNode {
    const alvo = useContext(FiltrosDoCabecalho);
    return alvo ? createPortal(children, alvo) : null;
}
