import { useState, type ReactElement, type ReactNode } from "react";

import { PAGINAS, type Pagina } from "@/paginas/paginas";
import { Abas } from "./Abas";
import { Cabecalho } from "./Cabecalho";
import { FiltrosDoCabecalho } from "./filtros-do-cabecalho";
import { Rodape } from "./Rodape";

interface LayoutProps {
    pagina: Pagina;
    aoEscolher: (pagina: Pagina) => void;
    /** Conteúdo da página: título, subtítulo, visuais e notas. */
    children: ReactNode;
}

const PAINEL = "painel-pagina";

/**
 * Estrutura comum das páginas, na ordem de foco do relatório (FR-016): cabeçalho com os filtros,
 * conteúdo da página e rodapé com as abas e a origem dos dados.
 */
export function Layout({ pagina, aoEscolher, children }: LayoutProps): ReactElement {
    // a página põe os filtros dela neste elemento do cabeçalho com <FiltrosDaPagina>
    const [areaDosFiltros, setAreaDosFiltros] = useState<HTMLDivElement | null>(null);
    return (
        <div className="mx-auto flex min-h-full max-w-[1280px] flex-col gap-4 p-5">
            <Cabecalho pagina={pagina.nome} areaDosFiltros={setAreaDosFiltros} />
            <main
                id={PAINEL}
                role="tabpanel"
                aria-labelledby={`aba-${pagina.id}`}
                className="flex flex-1 flex-col gap-4"
            >
                <FiltrosDoCabecalho.Provider value={areaDosFiltros}>{children}</FiltrosDoCabecalho.Provider>
            </main>
            <Rodape
                origem={pagina.origem}
                abas={<Abas paginas={PAGINAS} atual={pagina} painel={PAINEL} aoEscolher={aoEscolher} />}
            />
        </div>
    );
}
