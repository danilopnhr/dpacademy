// Cinco cartões de apoio do mês e do recorte (feature 008, T021; contrato "Elementos da página").
// Os números vêm das medidas no grão Brasil × mês ou região × mês; "–" quando a medida é vazia.

import type { ReactElement, ReactNode } from "react";

import { nomeCurtoDoMes, type DadosDaMaquete, type SerieAgregada } from "./dados";
import { classeDaVariacao, inteiro, moeda, percentual } from "./escala";

interface CartaoProps {
    rotulo: string;
    valor: ReactNode;
    classeDoValor?: string;
    texto?: ReactNode;
}

function Cartao({ rotulo, valor, classeDoValor = "text-foreground", texto }: CartaoProps): ReactElement {
    return (
        <section aria-label={rotulo} className="flex flex-col gap-1 rounded-cartao bg-card px-4 py-3">
            <h3 className="text-200 font-semibold uppercase tracking-wide text-muted-foreground">{rotulo}</h3>
            <p className={`text-[1.5rem] font-bold leading-tight tabular-nums ${classeDoValor}`}>{valor}</p>
            {texto && <p className="text-200 text-muted-foreground">{texto}</p>}
        </section>
    );
}

interface CartoesDaMaqueteProps {
    dados: DadosDaMaquete;
    mes: number;
    serie: SerieAgregada;
    nomeDoRecorte: string;
}

export function CartoesDaMaquete({ dados, mes, serie, nomeDoRecorte }: CartoesDaMaqueteProps): ReactElement {
    const atual = dados.meses[mes];
    // a linha de 12 meses antes já está carregada: só é escolhida, nada é calculado
    const anterior = mes >= 12 ? mes - 12 : null;
    const rotuloAnterior = anterior !== null ? dados.meses[anterior]?.rotulo : undefined;
    const variacao = serie.variacao[mes] ?? null;
    const variacaoAcumulado = serie.variacaoAcumulado[mes] ?? null;
    const periodo = atual ? `jan a ${nomeCurtoDoMes(atual.mes)}` : "";
    return (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Cartao rotulo="Gasto no mês" valor={moeda(serie.gasto[mes])} texto={`${atual?.rotulo ?? ""} · ${nomeDoRecorte}`} />
            <Cartao
                rotulo="Vs mesmo mês do ano anterior"
                valor={percentual(variacao)}
                classeDoValor={variacao !== null && variacao > 0 ? "text-destructive" : "text-foreground"}
                texto={anterior !== null ? `${moeda(serie.gasto[anterior])} em ${rotuloAnterior}` : "sem o mesmo mês no ano anterior"}
            />
            <Cartao
                rotulo="Deputados com despesa"
                valor={inteiro(serie.deputados[mes])}
                texto={anterior !== null ? `${inteiro(serie.deputados[anterior])} em ${rotuloAnterior}` : undefined}
            />
            <Cartao rotulo="Gasto por deputado" valor={moeda(serie.porDeputado[mes])} texto={atual?.rotulo} />
            <Cartao
                rotulo="Acumulado no ano"
                valor={moeda(serie.acumulado[mes])}
                texto={
                    variacaoAcumulado !== null && atual ? (
                        <>
                            <span className={classeDaVariacao(variacaoAcumulado)}>{percentual(variacaoAcumulado)}</span>
                            {` vs ${periodo} de ${atual.ano - 1}`}
                        </>
                    ) : `${periodo} de ${atual?.ano ?? ""}`
                }
            />
        </div>
    );
}
