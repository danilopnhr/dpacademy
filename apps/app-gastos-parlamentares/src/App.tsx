import { useEffect, useState, type ReactElement } from "react";

import { Layout } from "@/componentes/Layout";
import { Calendario } from "@/paginas/Calendario";
import { Confianca } from "@/paginas/Confianca";
import { Emendas } from "@/paginas/Emendas";
import { paginaDoEndereco, type Pagina } from "@/paginas/paginas";

/**
 * App de três páginas equivalentes às do relatório rpt-gastos-parlamentares. A página atual fica no
 * endereço (`#emendas`, `#calendario`, `#confianca`), para o link levar direto a ela e o botão
 * Voltar do navegador funcionar.
 */
function App(): ReactElement {
    const [pagina, setPagina] = useState<Pagina>(() => paginaDoEndereco(window.location.hash));

    useEffect(() => {
        const aoMudarEndereco = (): void => setPagina(paginaDoEndereco(window.location.hash));
        window.addEventListener("hashchange", aoMudarEndereco);
        return () => window.removeEventListener("hashchange", aoMudarEndereco);
    }, []);

    useEffect(() => {
        document.title = `${pagina.nome} · Gastos parlamentares · DANPNHR`;
    }, [pagina]);

    function escolher(nova: Pagina): void {
        if (nova.id === pagina.id) return;
        window.location.hash = nova.id;
        setPagina(nova);
    }

    return (
        <Layout pagina={pagina} aoEscolher={escolher}>
            {pagina.id === "emendas" && <Emendas />}
            {pagina.id === "calendario" && <Calendario />}
            {pagina.id === "confianca" && <Confianca />}
        </Layout>
    );
}

export default App;
