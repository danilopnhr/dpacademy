import type { ReactElement } from "react";

import type { EstadoDaConsulta } from "@/consultas/cliente";

/**
 * Aviso no lugar do visual enquanto a consulta carrega, quando falha ou quando a conta não tem
 * acesso ao modelo (contrato do app, "Estados por visual"). Cada visual mostra o seu: uma consulta
 * que falha não esconde as outras.
 */
export function EstadoDoVisual({ resultado }: { resultado: Exclude<EstadoDaConsulta, { estado: "sucesso" }> }): ReactElement {
    if (resultado.estado === "carregando") {
        return (
            <p role="status" aria-busy="true" className="text-300 text-muted-foreground">
                Carregando…
            </p>
        );
    }
    return (
        <p role="alert" className="text-300 text-alert-foreground" title={"detalhe" in resultado ? resultado.detalhe : undefined}>
            {resultado.mensagem}
        </p>
    );
}
