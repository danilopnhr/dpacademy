// Série mensal da métrica para o Brasil, a região ou a UF (feature 008, T023).
//
// SVG próprio, e não o visual de colunas do @microsoft/fabric-visuals: a coluna do mês atual muda
// a cada passo do play e cada coluna leva a maquete ao mês dela. Com estado externo e clique por
// coluna, o SVG é mais simples que adaptar a seleção do visual (registrado no quickstart).

import { useEffect, useRef, useState, type ReactElement } from "react";

import type { Mes } from "./dados";
import { moeda } from "./escala";
import { ehMesDeEvento } from "./eventos";

interface SerieDaMaqueteProps {
    titulo: string;
    meses: readonly Mes[];
    valores: readonly (number | null)[];
    mes: number;
    aoEscolherMes: (i: number) => void;
}

const ALTURA = 190;
const MARGEM = { esquerda: 66, direita: 10, topo: 14, base: 22 };

export function SerieDaMaquete({ titulo, meses, valores, mes, aoEscolherMes }: SerieDaMaqueteProps): ReactElement {
    const caixa = useRef<HTMLDivElement>(null);
    const [largura, setLargura] = useState(1200);
    useEffect(() => {
        const el = caixa.current;
        if (!el) return;
        const observador = new ResizeObserver(() => setLargura(Math.max(320, el.clientWidth)));
        observador.observe(el);
        return () => observador.disconnect();
    }, []);

    const maior = Math.max(0, ...valores.map((v) => v ?? 0));
    const topo = maior > 0 ? maior * 1.08 : 1;
    const passo = (largura - MARGEM.esquerda - MARGEM.direita) / Math.max(1, meses.length);
    const y = (v: number): number => MARGEM.topo + (ALTURA - MARGEM.topo - MARGEM.base) * (1 - v / topo);
    const atual = meses[mes];

    return (
        <section aria-label={titulo} className="flex flex-col gap-1 rounded-cartao bg-card px-4 py-3">
            <h2 className="text-400 font-semibold text-foreground">{titulo}</h2>
            <p className="text-200 text-muted-foreground">
                clique numa coluna para ir ao mês · vermelho = mês atual · marcas = pandemia e eleições
            </p>
            <div ref={caixa}>
                <svg
                    role="img"
                    aria-label={`${titulo}. Mês atual: ${atual?.rotulo ?? ""}, ${moeda(valores[mes])}.`}
                    viewBox={`0 0 ${largura} ${ALTURA}`}
                    width="100%"
                    height={ALTURA}
                >
                    {[0, 0.5, 1].map((f) => (
                        <g key={f}>
                            <line x1={MARGEM.esquerda} x2={largura - MARGEM.direita} y1={y(maior * f)} y2={y(maior * f)} stroke="#2A2D33" />
                            <text x={MARGEM.esquerda - 6} y={y(maior * f) + 4} fill="#C5C9CE" fontSize="10.5" textAnchor="end">
                                {moeda(maior * f)}
                            </text>
                        </g>
                    ))}
                    {meses.map((m, i) => {
                        const v = valores[i] ?? 0;
                        const x = MARGEM.esquerda + i * passo;
                        const cor = i === mes ? "#F02A32" : i < mes ? "#62676E" : "#2A2D33";
                        return (
                            <g key={`${m.ano}-${m.mes}`}>
                                <rect
                                    x={x + passo * 0.15}
                                    y={y(v)}
                                    width={Math.max(1, passo * 0.7)}
                                    height={Math.max(0, ALTURA - MARGEM.base - y(v))}
                                    rx="1.5"
                                    fill={cor}
                                    className="cursor-pointer"
                                    onClick={() => aoEscolherMes(i)}
                                >
                                    <title>{`${m.rotulo}: ${moeda(valores[i])}`}</title>
                                </rect>
                                {m.mes === 1 && (
                                    <text x={x + passo / 2} y={ALTURA - 6} fill="#C5C9CE" fontSize="10.5" textAnchor="middle">
                                        {m.ano}
                                    </text>
                                )}
                                {ehMesDeEvento(m.ano, m.mes) && <circle cx={x + passo / 2} cy={MARGEM.topo - 6} r="3" fill="#B5121B" />}
                            </g>
                        );
                    })}
                </svg>
            </div>
        </section>
    );
}
