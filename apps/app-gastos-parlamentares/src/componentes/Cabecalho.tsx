import type { ReactElement, ReactNode } from "react";

import logo from "@/assets/logo-datapin.png";
import { PilulaData } from "./PilulaData";

interface CabecalhoProps {
    /** Nome da página atual. */
    pagina: string;
    /** Filtros da página (listas suspensas), à direita, antes da data dos dados. */
    filtros?: ReactNode;
}

/**
 * Cabeçalho comum (contrato do relatório, "Comum a todas as páginas de conteúdo"): cartão branco
 * com o logo DataPin, filete dourado, "RELATÓRIO GASTOS PARLAMENTARES" e o nome da página; à
 * direita, os filtros da página e a pílula com a data dos dados. O app não tem capa, então não há
 * o botão "← Capa".
 */
export function Cabecalho({ pagina, filtros }: CabecalhoProps): ReactElement {
    return (
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-card px-5 py-3 shadow-container-2">
            <div className="flex items-center gap-4">
                <img src={logo} alt="DataPin" className="h-9 w-auto" />
                <span aria-hidden="true" className="h-9 w-[3px] bg-brand" />
                <div className="leading-tight">
                    <p className="text-200 font-semibold tracking-wide text-muted-foreground">
                        RELATÓRIO GASTOS PARLAMENTARES
                    </p>
                    <p className="font-heading text-500 text-emphasis-foreground">{pagina}</p>
                </div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-3">
                {filtros && (
                    <div role="group" aria-label="Filtros da página" className="flex flex-wrap items-center gap-3">
                        {filtros}
                    </div>
                )}
                <PilulaData />
            </div>
        </header>
    );
}
