import type { ReactElement } from "react";

/** Rótulo de seção, como no relatório: marca aço e caixa alta. */
export function Secao({ id, children }: { id: string; children: string }): ReactElement {
    return (
        <h2 id={id} className="flex items-center gap-2 text-200 font-semibold uppercase tracking-wide text-muted-foreground">
            <span aria-hidden="true" className="h-4 w-1 bg-danpnhr-aco" />
            {children}
        </h2>
    );
}
