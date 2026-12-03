import { useEffect, useRef, useState } from "react";
import { useSemanticModelQuery } from "@/hooks/use-semantic-model-query";

// Viabilidade (007, T002): uma consulta DAX ao sm-gastos de dev pelo conector, com o tempo medido.
const CONSULTA = 'EVALUATE ROW("d", [Texto da data dos dados], "q", [Texto da qualidade])';

function App() {
    const inicio = useRef(performance.now());
    const [ms, setMs] = useState<number>();
    const { data, isLoading, error } = useSemanticModelQuery({ connection: "smgastos", query: CONSULTA });

    useEffect(() => {
        if (!isLoading && ms === undefined) setMs(Math.round(performance.now() - inicio.current));
    }, [isLoading, ms]);

    let corpo: React.ReactNode = "Carregando…";
    if (error) corpo = `Erro: ${error.message}`;
    else if (data?.status === "error") corpo = `Erro (${data.error.category}): ${data.error.message}`;
    else if (data?.status === "success") {
        const [d, q] = data.table.rows[0] as [string, string];
        corpo = (
            <>
                <p style={{ fontSize: 20 }}>{d}</p>
                <p>Verificações de qualidade: {q}</p>
            </>
        );
    }

    return (
        <main style={{ fontFamily: "Segoe UI, sans-serif", padding: 32, color: "#1A1A1A" }}>
            <h1 style={{ fontFamily: "Georgia, serif" }}>app-gastos-parlamentares · viabilidade</h1>
            {corpo}
            {ms !== undefined && <p style={{ color: "#595959" }}>Consulta em {ms} ms</p>}
        </main>
    );
}

export default App;
