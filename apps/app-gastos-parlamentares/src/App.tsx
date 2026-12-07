import { lazy, Suspense, useEffect, useState, type ReactElement } from "react";

import { Layout } from "@/componentes/Layout";
import { Calendario } from "@/paginas/Calendario";
import { Confianca } from "@/paginas/Confianca";
import { Emendas } from "@/paginas/Emendas";
import { paginaDoEndereco, type Pagina } from "@/paginas/paginas";

// A maquete traz o three.js: só baixa quando a aba é aberta (feature 008, research R4).
const Maquete = lazy(() => import("@/paginas/Maquete").then((m) => ({ default: m.Maquete })));

/**
 * App de quatro páginas: três equivalentes às do relatório rpt-gastos-parlamentares e a maquete 3D
 * da feature 008. A página atual fica no endereço (`#emendas`, `#calendario`, `#confianca`,
 * `#maquete`), para o link levar direto a ela e o botão Voltar do navegador funcionar.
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
            {pagina.id === "maquete" && (
                <Suspense fallback={<p role="status" aria-busy="true" className="text-300 text-muted-foreground">Carregando…</p>}>
                    <Maquete />
                </Suspense>
            )}
        </Layout>
    );
}

export default App;
