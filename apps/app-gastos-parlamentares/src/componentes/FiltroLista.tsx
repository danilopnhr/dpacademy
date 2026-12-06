import { useMemo, type ReactElement } from "react";
import { DropdownSlicer } from "@microsoft/fabric-slicers";

import { useConsulta } from "@/consultas/cliente";
import type { Consulta } from "@/consultas/consulta";
import { useThemeContext } from "@/hooks/theme.context";
import { EstadoDoVisual } from "./EstadoDoVisual";
import { valoresDaSelecao } from "./selecao";

interface FiltroListaProps {
    /** Consulta de uma coluna com as opções (`EVALUATE VALUES(...)`). */
    opcoes: Consulta;
    titulo: string;
    /** Valores escolhidos; `null` = todos. */
    selecao: string[] | null;
    aoMudar: (valores: string[] | null) => void;
    /** Largura da lista (classe Tailwind). */
    largura?: string;
}

/** Lista suspensa de filtro, com as opções vindas do modelo (valores em branco ficam de fora). */
export function FiltroLista({ opcoes, titulo, selecao, aoMudar, largura = "w-48" }: FiltroListaProps): ReactElement {
    const { theme } = useThemeContext();
    const resultado = useConsulta(opcoes);
    const valores = useMemo(
        () => (resultado.estado === "sucesso"
            ? resultado.linhas.flatMap(([v]) => (typeof v === "string" && v ? [v] : []))
            : []),
        [resultado],
    );
    if (resultado.estado !== "sucesso") {
        return <div className={largura}><EstadoDoVisual resultado={resultado} /></div>;
    }
    return (
        <div className={largura}>
            <DropdownSlicer
                data={valores}
                column={titulo}
                title={titulo}
                theme={theme}
                selection={selecao}
                onInteraction={(eventos) => aoMudar(valoresDaSelecao(eventos))}
            />
        </div>
    );
}
