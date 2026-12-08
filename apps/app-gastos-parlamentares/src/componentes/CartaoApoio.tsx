import type { ReactElement, ReactNode } from "react";

interface CartaoApoioProps {
    /** Rótulo em caixa alta no topo do cartão. */
    rotulo: string;
    /** Número em destaque; `null` enquanto carrega ou quando falta o dado. */
    valor: ReactNode;
    /** Cor do número, quando vem de uma medida de cor do modelo. */
    cor?: string;
    /** Texto de apoio abaixo do número. */
    texto?: ReactNode;
}

/**
 * Cartão de número de apoio, como os blocos à direita das páginas do relatório: rótulo prata em
 * caixa alta, número grande centralizado e uma frase de contexto.
 */
export function CartaoApoio({ rotulo, valor, cor, texto }: CartaoApoioProps): ReactElement {
    return (
        <section className="flex flex-col gap-2 rounded-cartao bg-card px-4 py-3" aria-label={rotulo}>
            <h3 className="text-200 font-semibold uppercase tracking-wide text-muted-foreground">{rotulo}</h3>
            <p className="text-center text-[2.5rem] font-semibold leading-tight text-foreground" style={cor ? { color: cor } : undefined}>
                {valor}
            </p>
            {texto && <p className="text-center text-300 text-foreground">{texto}</p>}
        </section>
    );
}
