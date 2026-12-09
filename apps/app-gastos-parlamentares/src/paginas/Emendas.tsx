import { useMemo, useState, type ReactElement } from "react";
import { VegaVisual } from "@microsoft/fabric-visuals";

import { CartaoApoio } from "@/componentes/CartaoApoio";
import { EstadoDoVisual } from "@/componentes/EstadoDoVisual";
import { FiltroLista } from "@/componentes/FiltroLista";
import { FiltrosDaPagina } from "@/componentes/FiltrosDaPagina";
import { Secao } from "@/componentes/Secao";
import { useConsulta, type ValoresDeFiltro } from "@/consultas/cliente";
import { emendasApoio, emendasPorAnoGrupo, notaAnoParcial, opcoesDeFuncao } from "@/consultas/emendas";
import { useThemeContext } from "@/hooks/theme.context";
import { capacidades, especificacao, tabelaDoGrafico, variacao } from "./emendas-grafico";

const FUNCAO = "'Função'[Função]";

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const porcento = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** Colunas empilhadas do valor pago por tipo de emenda, com a nota do ano parcial embaixo. */
function GraficoPorTipo({ filtros }: { filtros: ValoresDeFiltro }): ReactElement {
    const { theme } = useThemeContext();
    const resultado = useConsulta(emendasPorAnoGrupo, filtros);
    const nota = useConsulta(notaAnoParcial);
    const tabela = useMemo(
        () => (resultado.estado === "sucesso" ? tabelaDoGrafico(resultado.linhas) : null),
        [resultado],
    );

    return (
        <div className="flex flex-col gap-2">
            {tabela ? (
                <VegaVisual
                    spec={especificacao}
                    capabilities={capacidades}
                    data={tabela}
                    theme={theme}
                    header={{ title: "Valor pago por tipo de emenda, R$ bilhões" }}
                    containerRootClassName="h-[460px]"
                    containerClassName="rounded-cartao bg-card p-4"
                    style={{ height: "100%" }}
                />
            ) : (
                <div className="flex h-[460px] items-center justify-center rounded-cartao bg-card p-4">
                    {resultado.estado !== "sucesso" && <EstadoDoVisual resultado={resultado} />}
                </div>
            )}
            {nota.estado === "sucesso" && typeof nota.linhas[0]?.[0] === "string" && (
                <p className="text-200 text-foreground">{nota.linhas[0][0]}</p>
            )}
        </div>
    );
}

/** Os três cartões de apoio, da consulta `emendasApoio`. */
function CartoesDeApoio({ filtros }: { filtros: ValoresDeFiltro }): ReactElement {
    const resultado = useConsulta(emendasApoio, filtros);
    if (resultado.estado !== "sucesso") {
        return <div className="rounded-cartao bg-card p-4"><EstadoDoVisual resultado={resultado} /></div>;
    }
    const [individuais, cor, porReal, textoPorReal, saude, janela] = resultado.linhas[0] ?? [];
    const numero = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
    const texto = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);
    const vInd = numero(individuais);
    const vReal = numero(porReal);
    const vSaude = numero(saude);

    return (
        <>
            <CartaoApoio
                rotulo="Individuais, 2022 → 2023"
                valor={vInd === null ? "—" : variacao(vInd)}
                cor={texto(cor)}
                texto="Valor pago em emendas individuais, um ano contra o outro."
            />
            <CartaoApoio
                rotulo="Emendas individuais por R$ 1 de cota"
                valor={vReal === null ? "—" : reais.format(vReal)}
                texto={texto(textoPorReal)}
            />
            <CartaoApoio
                rotulo="Participação da Saúde no valor pago"
                valor={vSaude === null ? "—" : porcento.format(vSaude)}
                texto={texto(janela)}
            />
        </>
    );
}

/**
 * Página "Emendas" (T014), igual à do relatório: título-conclusão, colunas empilhadas por tipo de
 * emenda com a anotação de dezembro de 2022, três números de apoio e o filtro de Função.
 */
export function Emendas(): ReactElement {
    const [funcoes, setFuncoes] = useState<string[] | null>(null);
    const filtros = useMemo<ValoresDeFiltro>(() => ({ [FUNCAO]: funcoes ?? undefined }), [funcoes]);

    return (
        <>
            <FiltrosDaPagina>
                <FiltroLista opcoes={opcoesDeFuncao} titulo="Função" selecao={funcoes} aoMudar={setFuncoes} />
            </FiltrosDaPagina>
            <div className="flex flex-col gap-2">
                <h1 className="font-heading text-[1.75rem] font-semibold leading-tight text-foreground">
                    O dinheiro das emendas mudou de rótulo
                </h1>
                <p className="text-400 text-muted-foreground">
                    As emendas de relator acabaram em dezembro de 2022. No ano seguinte, as individuais quase
                    triplicaram, e em 2024 as de comissão ocuparam o espaço que sobrava.
                </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
                <section aria-labelledby="secao-evolucao" className="flex flex-col gap-3">
                    <Secao id="secao-evolucao">Evolução do valor pago</Secao>
                    <GraficoPorTipo filtros={filtros} />
                </section>
                <section aria-labelledby="secao-apoio" className="flex flex-col gap-3">
                    <Secao id="secao-apoio">Números de apoio</Secao>
                    <CartoesDeApoio filtros={filtros} />
                </section>
            </div>
        </>
    );
}
