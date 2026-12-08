import { useRef, type KeyboardEvent, type ReactElement } from "react";

import type { Pagina } from "@/paginas/paginas";

interface AbasProps {
    paginas: readonly Pagina[];
    atual: Pagina;
    /** Id do painel que as abas controlam. */
    painel: string;
    aoEscolher: (pagina: Pagina) => void;
}

/**
 * Abas das páginas, como as do rodapé do relatório: grafite com contorno aço; a atual invertida, em Ice Silver
 * com texto Obsidian. Segue o padrão de abas da WAI-ARIA: setas e Home/End mudam de aba, e só
 * a aba atual entra na ordem do Tab.
 */
export function Abas({ paginas, atual, painel, aoEscolher }: AbasProps): ReactElement {
    const botoes = useRef<(HTMLButtonElement | null)[]>([]);

    function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>, indice: number): void {
        const ultimo = paginas.length - 1;
        const destino = {
            ArrowRight: indice === ultimo ? 0 : indice + 1,
            ArrowLeft: indice === 0 ? ultimo : indice - 1,
            Home: 0,
            End: ultimo,
        }[evento.key];
        if (destino === undefined) return;
        evento.preventDefault();
        aoEscolher(paginas[destino]);
        botoes.current[destino]?.focus();
    }

    return (
        <div role="tablist" aria-label="Páginas" className="flex flex-wrap gap-2">
            {paginas.map((pagina, indice) => {
                const selecionada = pagina.id === atual.id;
                return (
                    <button
                        key={pagina.id}
                        ref={(el) => { botoes.current[indice] = el; }}
                        type="button"
                        role="tab"
                        id={`aba-${pagina.id}`}
                        aria-selected={selecionada}
                        aria-controls={painel}
                        tabIndex={selecionada ? 0 : -1}
                        onClick={() => aoEscolher(pagina)}
                        onKeyDown={(evento) => aoTeclar(evento, indice)}
                        className={
                            "rounded-cartao border px-4 py-1.5 text-200 font-semibold outline-none "
                            + "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 "
                            + (selecionada
                                ? "border-danpnhr-vermelho bg-danpnhr-vermelho text-danpnhr-gelo"
                                : "border-danpnhr-aco bg-card text-foreground hover:bg-hover")
                        }
                    >
                        {pagina.nome}
                    </button>
                );
            })}
        </div>
    );
}
