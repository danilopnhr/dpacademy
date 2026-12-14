import type { ReactElement, Ref } from "react";

import logoDanpnhr from "./logo-danpnhr.png";
import { PilulaData } from "./PilulaData";

interface CabecalhoProps {
    /** Nome da página atual. */
    pagina: string;
    /** Recebe o elemento onde a página põe os filtros (listas suspensas), à direita, antes da data. */
    areaDosFiltros?: Ref<HTMLDivElement>;
}

/**
 * Cabeçalho comum (contrato do relatório, "Comum a todas as páginas de conteúdo"): cartão grafite
 * com o monograma DANPNHR (o mesmo PNG do relatório, tools/relatorio/logo-danpnhr.png), filete vermelho, "RELATÓRIO GASTOS PARLAMENTARES" e o nome da
 * página; à direita, os filtros da página e a pílula com a data dos dados. O app não tem capa,
 * então não há o botão "← Capa".
 */
export function Cabecalho({ pagina, areaDosFiltros }: CabecalhoProps): ReactElement {
    return (
        <header className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-cartao border border-border bg-card px-5 py-3">
            <div className="flex items-center gap-4">
                <img src={logoDanpnhr} alt="DANPNHR" className="h-10 w-auto" />
                <span aria-hidden="true" className="h-9 w-[2px] bg-brand" />
                <div className="leading-tight">
                    <p className="text-200 font-semibold tracking-wide text-muted-foreground">
                        RELATÓRIO GASTOS PARLAMENTARES
                    </p>
                    <p className="font-heading text-500 text-emphasis-foreground">{pagina}</p>
                </div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-3">
                <div
                    ref={areaDosFiltros}
                    role="group"
                    aria-label="Filtros da página"
                    className="flex flex-wrap items-center gap-3 empty:hidden"
                />
                <PilulaData />
            </div>
        </header>
    );
}
