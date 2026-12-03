import type { ReactElement } from "react";

import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";
import { CONECTOR } from "@/consultas/consulta";
import { dataDosDados } from "@/consultas/comum";

/**
 * Pílula preta com `[Texto da data dos dados]` (FR-009), como no cabeçalho do relatório.
 * O texto vem do modelo, sem formatação no app.
 */
export function PilulaData(): ReactElement {
    const { data, isLoading, error } = useSemanticModelQuery({ connection: CONECTOR, query: dataDosDados.dax });

    let texto = "Carregando a data dos dados…";
    let falhou = false;
    if (error || data?.status === "error") {
        texto = "Data dos dados indisponível";
        falhou = true;
    }
    else if (!isLoading && data?.status === "success") {
        const valor = data.table.rows[0]?.[0];
        texto = typeof valor === "string" && valor.length > 0 ? valor : "Data dos dados indisponível";
    }

    return (
        <p
            className="rounded-full bg-datapin-preto px-4 py-1 text-200 font-semibold text-datapin-ouro-claro whitespace-nowrap"
            aria-live="polite"
            aria-busy={isLoading}
            title={falhou ? (error?.message ?? (data?.status === "error" ? data.error.message : undefined)) : undefined}
        >
            {texto}
        </p>
    );
}
