import { useMemo, useState, type ReactElement } from "react";
import { VegaVisual } from "@microsoft/fabric-visuals";

import { CartaoApoio } from "@/componentes/CartaoApoio";
import { EstadoDoVisual } from "@/componentes/EstadoDoVisual";
import { FiltroLista } from "@/componentes/FiltroLista";
import { FiltrosDaPagina } from "@/componentes/FiltrosDaPagina";
import { Secao } from "@/componentes/Secao";
import { useConsulta, type ValoresDeFiltro } from "@/consultas/cliente";
import {
    calendarioTextos, divulgacao2021x2022, mapaDeCalor, opcoesDePartido, opcoesDeTipoDeDespesa, opcoesDeUf,
} from "@/consultas/calendario";
import { notaAnoParcial } from "@/consultas/emendas";
import { useThemeContext } from "@/hooks/theme.context";
import { capacidadesDivulgacao, especificacaoDivulgacao, gradeDoMapa, tabelaDaDivulgacao } from "./calendario-grafico";
import { variacao } from "./formato";

const TIPO = "'Tipo de despesa'[Tipo despesa]";
const PARTIDO = "Partido[Partido]";
const UF = "UF[Nome UF]";

const texto = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

/**
 * Mapa de calor ano × mês como tabela, como a matriz do relatório: o texto da célula (com ● e ■)
 * e as cores de fundo e fonte vêm das medidas do modelo; a dica mostra a variação contra o mesmo
 * mês do ano anterior.
 */
function MapaDeCalor({ filtros }: { filtros: ValoresDeFiltro }): ReactElement {
    const resultado = useConsulta(mapaDeCalor, filtros);
    const grade = useMemo(() => (resultado.estado === "sucesso" ? gradeDoMapa(resultado.linhas) : null), [resultado]);

    return (
        <section className="flex flex-col gap-3 rounded-cartao bg-card p-4" aria-labelledby="titulo-mapa">
            <h3 id="titulo-mapa" className="text-500 font-semibold text-foreground">Gasto da cota por mês, R$ milhões</h3>
            {!grade && resultado.estado !== "sucesso" && <EstadoDoVisual resultado={resultado} />}
            {grade && (
                <div className="overflow-x-auto">
                    <table className="w-full border-separate border-spacing-[3px] text-center text-300">
                        <caption className="sr-only">
                            Mapa de calor do gasto líquido da cota por mês e ano, do grafite (menor gasto) ao vermelho
                            (maior). Dezembro é o mês mais vermelho da maioria dos anos; o segundo trimestre de 2020 e
                            os meses de junho a setembro de 2022 ficam perto do grafite.
                        </caption>
                        <thead>
                            <tr>
                                <th scope="col" className="px-1 text-left text-200 font-normal text-muted-foreground">Ano</th>
                                {grade.meses.map((m) => (
                                    <th key={m} scope="col" className="px-1 text-200 font-normal text-muted-foreground">{m}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {grade.anos.map(({ ano, celulas }) => (
                                <tr key={ano}>
                                    <th scope="row" className="px-1 text-left font-normal text-foreground">{ano}</th>
                                    {celulas.map((c, i) => (
                                        <td
                                            key={grade.meses[i]}
                                            className="h-10 min-w-12 px-1 whitespace-nowrap"
                                            style={c ? { backgroundColor: c.fundo, color: c.fonte } : { backgroundColor: "var(--color-muted)" }}
                                            title={c?.variacao ? `${c.variacao} contra ${grade.meses[i]}/${ano - 1}` : undefined}
                                        >
                                            {c?.texto ?? ""}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

/** Colunas da divulgação por mês, 2021 × 2022. */
function Divulgacao({ filtros }: { filtros: ValoresDeFiltro }): ReactElement {
    const { theme } = useThemeContext();
    const resultado = useConsulta(divulgacao2021x2022, filtros);
    const tabela = useMemo(
        () => (resultado.estado === "sucesso" ? tabelaDaDivulgacao(resultado.linhas) : null),
        [resultado],
    );
    if (!tabela) {
        return (
            <div className="flex h-[300px] items-center justify-center rounded-cartao bg-card p-4">
                {resultado.estado !== "sucesso" && <EstadoDoVisual resultado={resultado} />}
            </div>
        );
    }
    return (
        <VegaVisual
            spec={especificacaoDivulgacao}
            capabilities={capacidadesDivulgacao}
            data={tabela}
            theme={theme}
            header={{ title: "Divulgação por mês, 2021 × 2022" }}
            containerRootClassName="h-[300px]"
            containerClassName="rounded-cartao bg-card p-4"
            style={{ height: "100%" }}
        />
    );
}

/**
 * Página "Calendário" (T019), igual à do relatório: título, subtítulo e fatos vindos do modelo, mapa
 * de calor ano × mês, divulgação 2021 × 2022 com o período eleitoral marcado, cartão do crescimento
 * da divulgação e os filtros de partido, UF (cabeçalho) e tipo de despesa (ao lado do título).
 */
export function Calendario(): ReactElement {
    const [tipos, setTipos] = useState<string[] | null>(null);
    const [partidos, setPartidos] = useState<string[] | null>(null);
    const [ufs, setUfs] = useState<string[] | null>(null);
    const filtros = useMemo<ValoresDeFiltro>(
        () => ({ [TIPO]: tipos ?? undefined, [PARTIDO]: partidos ?? undefined, [UF]: ufs ?? undefined }),
        [tipos, partidos, ufs],
    );
    // a divulgação ignora o tipo de despesa (a medida já fixa o tipo)
    const filtrosDivulgacao = useMemo<ValoresDeFiltro>(
        () => ({ [PARTIDO]: partidos ?? undefined, [UF]: ufs ?? undefined }),
        [partidos, ufs],
    );
    const textos = useConsulta(calendarioTextos, filtros);
    const nota = useConsulta(notaAnoParcial);
    const [subtitulo, fatos, crescimento, textoCrescimento, corCrescimento] =
        textos.estado === "sucesso" ? (textos.linhas[0] ?? []) : [];

    return (
        <>
            <FiltrosDaPagina>
                <FiltroLista opcoes={opcoesDePartido} titulo="Partido" selecao={partidos} aoMudar={setPartidos} />
                    <FiltroLista opcoes={opcoesDeUf} titulo="UF" selecao={ufs} aoMudar={setUfs} />
            </FiltrosDaPagina>
            <div className="flex flex-wrap items-end gap-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <h1 className="font-heading text-[1.75rem] font-semibold leading-tight text-foreground">
                        O gasto tem calendário
                    </h1>
                    {textos.estado === "sucesso" ? (
                        <>
                            {texto(subtitulo) && <p className="text-400 text-muted-foreground">{texto(subtitulo)}</p>}
                            {texto(fatos) && <p className="text-400 text-muted-foreground">{texto(fatos)}</p>}
                        </>
                    ) : (
                        <EstadoDoVisual resultado={textos} />
                    )}
                </div>
                <FiltroLista
                    opcoes={opcoesDeTipoDeDespesa}
                    titulo="Tipo de despesa"
                    selecao={tipos}
                    aoMudar={setTipos}
                    largura="w-72"
                />
            </div>
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
                <section aria-labelledby="secao-mapa" className="flex flex-col gap-3">
                    <Secao id="secao-mapa">Gasto da cota mês a mês</Secao>
                    <MapaDeCalor filtros={filtros} />
                    <p className="flex flex-wrap gap-x-6 text-200 text-muted-foreground">
                        <span><span aria-hidden="true" className="text-foreground">● </span>Jun–set 2022: período eleitoral</span>
                        <span><span aria-hidden="true" className="text-foreground">■ </span>Abr–jun 2020: pandemia</span>
                    </p>
                    <p className="flex flex-wrap gap-x-6 text-200 text-muted-foreground">
                        {nota.estado === "sucesso" && texto(nota.linhas[0]?.[0]) && (
                            <span className="text-foreground">{texto(nota.linhas[0]?.[0])}</span>
                        )}
                        <span>O último ano completo ainda recebe lançamentos de novembro e dezembro.</span>
                    </p>
                </section>
                <section aria-labelledby="secao-divulgacao" className="flex flex-col gap-3">
                    <Secao id="secao-divulgacao">Divulgação na eleição de 2022</Secao>
                    <Divulgacao filtros={filtrosDivulgacao} />
                    {textos.estado === "sucesso" && (
                        <CartaoApoio
                            rotulo="Divulgação, primeiro → último ano completo"
                            valor={typeof crescimento === "number" && Number.isFinite(crescimento) ? variacao(crescimento) : "—"}
                            cor={texto(corCrescimento)}
                            texto={texto(textoCrescimento)}
                        />
                    )}
                </section>
            </div>
        </>
    );
}
