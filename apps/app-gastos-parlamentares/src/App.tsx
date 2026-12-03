import { useEffect, useState, type ReactElement } from "react";

import { Layout } from "@/componentes/Layout";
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
        document.title = `${pagina.nome} · Gastos parlamentares · DataPin`;
    }, [pagina]);

    function escolher(nova: Pagina): void {
        if (nova.id === pagina.id) return;
        window.location.hash = nova.id;
        setPagina(nova);
    }

    return (
        <Layout pagina={pagina} aoEscolher={escolher}>
            {/* As páginas entram nas tarefas T014 (Emendas), T019 (Calendário) e T023 (Confiança no dado). */}
            <section className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-datapin-cinza bg-card p-10">
                <p className="text-300 text-muted-foreground">Página {pagina.nome} em construção.</p>
            </section>
        </Layout>
    );
}

export default App;
