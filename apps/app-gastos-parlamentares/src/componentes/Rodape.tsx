import type { ReactElement, ReactNode } from "react";

interface RodapeProps {
    /** Abas das páginas, à esquerda. */
    abas: ReactNode;
    /** Origem dos dados da página (`sm-gastos` e tabelas usadas). */
    origem: string;
}

/**
 * Rodapé comum: as abas à esquerda e, à direita, a origem dos dados em fonte pequena, como no
 * relatório (que termina com "relatório rpt-gastos-parlamentares"; aqui, "app app-gastos-parlamentares").
 */
export function Rodape({ abas, origem }: RodapeProps): ReactElement {
    return (
        <footer className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <nav aria-label="Páginas do app">{abas}</nav>
            <p className="ml-auto text-200 text-muted-foreground">
                {origem} · app app-gastos-parlamentares
            </p>
        </footer>
    );
}
