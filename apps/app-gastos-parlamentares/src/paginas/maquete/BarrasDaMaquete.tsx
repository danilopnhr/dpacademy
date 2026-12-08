// Ranking das UFs e barras por região (feature 008, T022). Ordenar e escalar a largura da barra é
// desenho; os valores vêm das medidas. Cada item é um botão: clique, Enter ou espaço.

import type { KeyboardEvent, ReactElement } from "react";

import { corDaVariacao, moeda } from "./escala";

export interface ItemDeBarra {
    chave: string;
    nome: string;
    valor: number | null;
    variacao: number | null;
}

interface BarrasDaMaqueteProps {
    titulo: string;
    subtitulo: string;
    itens: readonly ItemDeBarra[];
    selecionado: string | null;
    aoEscolher: (chave: string) => void;
}

export function BarrasDaMaquete({ titulo, subtitulo, itens, selecionado, aoEscolher }: BarrasDaMaqueteProps): ReactElement {
    const maior = Math.max(0, ...itens.map((i) => i.valor ?? 0));
    const teclado = (e: KeyboardEvent, chave: string): void => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            aoEscolher(chave);
        }
    };
    return (
        <section aria-label={titulo} className="flex flex-col gap-2 rounded-cartao bg-card px-4 py-3">
            <div>
                <h2 className="text-400 font-semibold text-foreground">{titulo}</h2>
                <p className="text-200 text-muted-foreground">{subtitulo}</p>
            </div>
            <ul className="flex flex-col gap-1">
                {itens.map((item) => {
                    const ativo = item.chave === selecionado;
                    const largura = maior > 0 && item.valor ? (item.valor / maior) * 100 : 0;
                    return (
                        <li key={item.chave}>
                            <div
                                role="button"
                                tabIndex={0}
                                aria-pressed={ativo}
                                aria-label={`${item.nome}: ${moeda(item.valor)}`}
                                onClick={() => aoEscolher(item.chave)}
                                onKeyDown={(e) => teclado(e, item.chave)}
                                className={`grid cursor-pointer grid-cols-[8rem_1fr_5.5rem] items-center gap-2 rounded-md px-1 py-0.5 text-300 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring ${ativo ? "bg-muted" : ""}`}
                            >
                                <span className="truncate text-foreground">{item.nome}</span>
                                <span className="block h-2 overflow-hidden rounded bg-muted">
                                    <span
                                        className="block h-full rounded transition-[width] duration-300"
                                        style={{ width: `${largura}%`, background: corDaVariacao(item.variacao) }}
                                    />
                                </span>
                                <span className="whitespace-nowrap text-right tabular-nums text-muted-foreground">{moeda(item.valor)}</span>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
