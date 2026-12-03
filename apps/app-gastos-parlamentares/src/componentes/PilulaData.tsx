import type { ReactElement } from "react";

import { useConsulta } from "@/consultas/cliente";
import { dataDosDados } from "@/consultas/comum";

/**
 * Pílula preta com `[Texto da data dos dados]` (FR-009), como no cabeçalho do relatório.
 * O texto vem do modelo, sem formatação no app.
 */
export function PilulaData(): ReactElement {
    const resultado = useConsulta(dataDosDados);

    let texto: string;
    let dica: string | undefined;
    switch (resultado.estado) {
        case "carregando":
            texto = "Carregando a data dos dados…";
            break;
        case "sucesso": {
            const valor = resultado.linhas[0]?.[0];
            texto = typeof valor === "string" && valor.length > 0 ? valor : "Data dos dados indisponível";
            break;
        }
        case "acessoNegado":
            texto = "Sem acesso aos dados";
            dica = resultado.mensagem;
            break;
        default:
            texto = "Data dos dados indisponível";
            dica = resultado.detalhe ?? resultado.mensagem;
    }

    return (
        <p
            className="rounded-full bg-datapin-preto px-4 py-1 text-200 font-semibold text-datapin-ouro-claro whitespace-nowrap"
            aria-live="polite"
            aria-busy={resultado.estado === "carregando"}
            title={dica}
        >
            {texto}
        </p>
    );
}
