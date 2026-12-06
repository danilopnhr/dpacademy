import type { ReactElement, ReactNode } from "react";

import { PilulaData } from "./PilulaData";

interface CabecalhoProps {
    /** Nome da página atual. */
    pagina: string;
    /** Filtros da página (listas suspensas), à direita, antes da data dos dados. */
    filtros?: ReactNode;
}

/**
 * Cabeçalho comum (contrato do relatório, "Comum a todas as páginas de conteúdo"): cartão branco
 * com o wordmark DANPNHR em Cinzel, filete vermelho, "RELATÓRIO GASTOS PARLAMENTARES" e o nome da
 * página; à direita, os filtros da página e a pílula com a data dos dados. O app não tem capa,
 * então não há o botão "← Capa".
 */
export function Cabecalho({ pagina, filtros }: CabecalhoProps): ReactElement {
    return (
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md border border-border bg-card px-5 py-3">
            <div className="flex items-center gap-4">
                <p className="font-display text-500 font-semibold text-danpnhr-grafite" translate="no">DANPNHR</p>
                <span aria-hidden="true" className="h-9 w-[2px] bg-brand" />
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
