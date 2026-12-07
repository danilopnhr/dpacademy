import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";

import { EstadoDoVisual } from "@/componentes/EstadoDoVisual";
import { FiltrosDaPagina } from "@/componentes/FiltrosDaPagina";
import { useConsulta, type EstadoDaConsulta } from "@/consultas/cliente";
import { maqueteBrasilMes, maqueteRegiaoMes, maqueteTextos, maqueteUfMes } from "@/consultas/maquete";
import { BarrasDaMaquete, type ItemDeBarra } from "./maquete/BarrasDaMaquete";
import { CartoesDaMaquete } from "./maquete/CartoesDaMaquete";
import {
    mesDaData, montarDados, recorte, rotuloDoMes, ufsOrdenadas, valorDaMetrica, type Metrica,
} from "./maquete/dados";
import {
    COR_ALTA, COR_QUEDA, COR_SEM_COMPARACAO, COR_ZERO, classeDaVariacao, inteiro, moeda, percentual, textoAlternativo,
} from "./maquete/escala";
import { eventoDoMes } from "./maquete/eventos";
import { MaqueteCena } from "./maquete/MaqueteCena";
import { SerieDaMaquete } from "./maquete/SerieDaMaquete";

/** Intervalo do play: um mês a cada 650 ms (contrato, "Play, deslizante, mês"). */
const PASSO_DO_PLAY = 650;

type Linhas = readonly (readonly unknown[])[];
/** Sempre o mesmo array vazio: um array novo a cada render recriaria os dados e a cena. */
const SEM_LINHAS: Linhas = [];
const linhasDe = (r: EstadoDaConsulta): Linhas => (r.estado === "sucesso" ? r.linhas : SEM_LINHAS);

/** "o Brasil", "o Nordeste": todos os recortes da página levam artigo masculino. */
const comArtigo = (nome: string): string => `o ${nome}`;

function useMovimentoReduzido(): boolean {
    const consulta = "(prefers-reduced-motion: reduce)";
    const [reduzido, setReduzido] = useState(() => typeof window !== "undefined" && window.matchMedia?.(consulta).matches);
    useEffect(() => {
        const mq = window.matchMedia?.(consulta);
        if (!mq) return;
        const aoMudar = (): void => setReduzido(mq.matches);
        mq.addEventListener("change", aoMudar);
        return () => mq.removeEventListener("change", aoMudar);
    }, []);
    return Boolean(reduzido);
}

interface Dica {
    sigla: string;
    x: number;
    y: number;
}

/**
 * Página "Brasil em maquete" (feature 008): maquete 3D das UFs com a linha do tempo, os cartões do
 * mês, o ranking, as regiões e a série mensal. Quatro consultas na abertura; trocar de mês, métrica,
 * região ou UF só escolhe linhas já carregadas (research R7).
 */
export function Maquete(): ReactElement {
    const ufMes = useConsulta(maqueteUfMes);
    const regiaoMes = useConsulta(maqueteRegiaoMes);
    const brasilMes = useConsulta(maqueteBrasilMes);
    const textos = useConsulta(maqueteTextos);

    const linhasUf = linhasDe(ufMes);
    const linhasRegiao = linhasDe(regiaoMes);
    const linhasBrasil = linhasDe(brasilMes);
    const dados = useMemo(
        () => montarDados(linhasBrasil, linhasRegiao, linhasUf),
        [linhasBrasil, linhasRegiao, linhasUf],
    );
    const temMeses = dados.meses.length > 0;
    const ultimo = dados.meses.length - 1;

    const [mesEscolhido, setMesEscolhido] = useState<number | null>(null);
    const [metrica, setMetrica] = useState<Metrica>("total");
    const [regiao, setRegiao] = useState<string | null>(null);
    const [uf, setUf] = useState<string | null>(null);
    const [tocando, setTocando] = useState(false);
    const [dica, setDica] = useState<Dica | null>(null);
    const movimentoReduzido = useMovimentoReduzido();

    // o mês padrão é o último completo; fica no intervalo se os dados mudarem
    const mes = mesEscolhido === null ? ultimo : Math.min(Math.max(0, mesEscolhido), ultimo);

    // --- play: para sozinho no último mês completo ---
    const tocandoDeFato = tocando && mes < ultimo;
    useEffect(() => {
        if (!tocandoDeFato) return;
        const id = window.setInterval(() => {
            setMesEscolhido((atual) => Math.min((atual ?? ultimo) + 1, ultimo));
        }, PASSO_DO_PLAY);
        return () => window.clearInterval(id);
    }, [tocandoDeFato, ultimo]);

    function alternarPlay(): void {
        if (tocandoDeFato) {
            setTocando(false);
            return;
        }
        if (mes >= ultimo) setMesEscolhido(0);
        setTocando(true);
    }

    const irParaMes = useCallback((i: number): void => {
        setTocando(false);
        setMesEscolhido(i);
    }, []);

    // --- seleção ---
    const escolherUf = useCallback((sigla: string | null): void => {
        setUf((atual) => (sigla && sigla !== atual ? sigla : null));
    }, []);
    function escolherRegiao(nova: string | null): void {
        const proxima = nova && nova !== regiao ? nova : null;
        setRegiao(proxima);
        if (uf && proxima && dados.porUf[uf]?.regiao !== proxima) setUf(null);
    }
    const passar = useCallback((sigla: string | null, x: number, y: number): void => {
        setDica(sigla ? { sigla, x, y } : null);
    }, []);

    // --- números do mês ---
    const serieDoRecorte = recorte(dados, regiao);
    const nomeDoRecorte = regiao ?? "Brasil";
    const ordenadas = useMemo(() => ufsOrdenadas(dados, metrica, mes, regiao), [dados, metrica, mes, regiao]);
    const ranking: ItemDeBarra[] = ordenadas.slice(0, 10).map((u) => ({
        chave: u.sigla, nome: u.nome, valor: valorDaMetrica(u, metrica, mes), variacao: u.variacao[mes] ?? null,
    }));
    const barrasDeRegiao: ItemDeBarra[] = dados.regioes
        .map((r) => ({
            chave: r, nome: r, valor: valorDaMetrica(dados.porRegiao[r], metrica, mes),
            variacao: dados.porRegiao[r].variacao[mes] ?? null,
        }))
        .sort((a, b) => (b.valor ?? -Infinity) - (a.valor ?? -Infinity));
    const serieDaUf = uf ? dados.porUf[uf] : null;
    const valoresDaSerie = (serieDaUf ?? serieDoRecorte)[metrica === "total" ? "gasto" : "porDeputado"];
    const tituloDaSerie = `${metrica === "total" ? "Gasto mensal da cota" : "Gasto mensal por deputado"}, ${serieDaUf?.nome ?? nomeDoRecorte}`;

    const atual = dados.meses[mes];
    const evento = atual ? eventoDoMes(atual.ano, atual.mes) : null;
    const semUf = dados.brasil.semUf[mes] ?? null;
    const ultimoCompleto = textos.estado === "sucesso" ? mesDaData(textos.linhas[0]?.[0]) : null;
    const alternativo = temMeses
        ? textoAlternativo(dados, mes, metrica, ordenadas, comArtigo(nomeDoRecorte), serieDoRecorte.variacao[mes] ?? null)
        : "";
    const ufDaDica = dica ? dados.porUf[dica.sigla] : null;

    const estadoDaMaquete = ufMes.estado !== "sucesso" ? ufMes : !temMeses ? brasilMes : null;

    return (
        <>
            <div className="flex flex-col gap-2">
                <h1 className="font-heading text-[1.75rem] font-semibold leading-tight text-foreground">
                    Brasil em maquete: a cota parlamentar mês a mês
                </h1>
                <p className="text-400 text-muted-foreground">
                    Cada UF é um bloco · altura = {metrica === "total" ? "gasto" : "gasto por deputado"} · cor = variação
                    contra o mesmo mês do ano anterior
                </p>
            </div>

            <FiltrosDaPagina>
                <div className="flex items-center gap-3">
                    <span className="text-200 uppercase tracking-wide text-muted-foreground">Altura</span>
                    <div role="group" aria-label="Métrica da altura" className="flex overflow-hidden rounded-cartao border border-border bg-card">
                        {([["total", "Gasto total"], ["porDeputado", "Por deputado"]] as const).map(([valor, nome]) => (
                            <button
                                key={valor}
                                type="button"
                                aria-pressed={metrica === valor}
                                onClick={() => setMetrica(valor)}
                                className={`px-3 py-1.5 text-300 focus-visible:outline-2 focus-visible:outline-ring ${metrica === valor ? "bg-danpnhr-vermelho text-danpnhr-gelo" : "text-muted-foreground"}`}
                            >
                                {nome}
                            </button>
                        ))}
                    </div>
                    <label className="flex items-center gap-2 text-200 uppercase tracking-wide text-muted-foreground">
                        Região
                        <select
                            value={regiao ?? ""}
                            onChange={(e) => escolherRegiao(e.target.value || null)}
                            className="rounded-cartao border border-border bg-card px-3 py-1.5 text-300 normal-case tracking-normal text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        >
                            <option value="">Todas</option>
                            {dados.regioes.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                    </label>
                </div>
            </FiltrosDaPagina>

            {temMeses && brasilMes.estado === "sucesso" && regiaoMes.estado === "sucesso" ? (
                <CartoesDaMaquete dados={dados} mes={mes} serie={serieDoRecorte} nomeDoRecorte={nomeDoRecorte} />
            ) : (
                <div className="rounded-cartao bg-card p-4">
                    <EstadoDoVisual resultado={brasilMes.estado !== "sucesso" ? brasilMes : regiaoMes.estado !== "sucesso" ? regiaoMes : { estado: "carregando" }} />
                </div>
            )}

            <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
                <section aria-labelledby="titulo-maquete" className="flex flex-col gap-3 rounded-cartao bg-card px-4 py-3">
                    <div className="flex flex-wrap items-start gap-3">
                        <div>
                            <h2 id="titulo-maquete" className="text-400 font-semibold text-foreground">O mapa da cota</h2>
                            <p className="text-200 text-muted-foreground">
                                arraste para girar · role para aproximar · clique numa UF para ver a série dela
                            </p>
                        </div>
                        {temMeses && (
                            <div className="ml-auto flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={alternarPlay}
                                    aria-label={tocandoDeFato ? "Pausar" : "Reproduzir"}
                                    className="h-9 w-9 rounded-xl border border-danpnhr-vermelho bg-danpnhr-vermelho/20 text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                    {tocandoDeFato ? "❚❚" : "▶"}
                                </button>
                                <input
                                    type="range"
                                    min={0}
                                    max={ultimo}
                                    value={mes}
                                    onChange={(e) => irParaMes(Number(e.target.value))}
                                    aria-label="Mês"
                                    aria-valuetext={atual?.rotulo}
                                    className="w-56 accent-[#F02A32] md:w-72"
                                />
                                <span className="min-w-24 text-300 text-muted-foreground">
                                    até <b className="text-foreground">{atual?.rotulo}</b>
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="relative min-h-[430px] flex-1">
                        {estadoDaMaquete ? (
                            <div className="flex h-full min-h-[430px] items-center justify-center rounded-2xl bg-background">
                                <EstadoDoVisual resultado={estadoDaMaquete.estado === "sucesso" ? { estado: "carregando" } : estadoDaMaquete} />
                            </div>
                        ) : (
                            <>
                                <MaqueteCena
                                    dados={dados}
                                    mes={mes}
                                    metrica={metrica}
                                    regiao={regiao}
                                    uf={uf}
                                    movimentoReduzido={movimentoReduzido}
                                    aoPassar={passar}
                                    aoClicar={escolherUf}
                                />
                                <p
                                    className={`pointer-events-none absolute right-3 top-3 max-w-72 rounded-2xl border border-danpnhr-vermelho bg-danpnhr-vermelho/15 px-3 py-2 text-200 text-foreground transition-opacity duration-500 ${evento ? "opacity-100" : "opacity-0"}`}
                                    aria-hidden={!evento}
                                >
                                    {evento}
                                </p>
                                <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-cartao border border-border bg-background/80 px-3 py-1.5 text-200 text-muted-foreground">
                                    <span>queda</span>
                                    <span
                                        aria-hidden="true"
                                        className="h-2 w-28 rounded"
                                        style={{ background: `linear-gradient(90deg, ${COR_QUEDA}, ${COR_ZERO}, ${COR_ALTA})` }}
                                    />
                                    <span>alta</span>
                                    <span className="flex items-center gap-1">
                                        <span aria-hidden="true" className="inline-block h-2 w-3 rounded" style={{ background: COR_SEM_COMPARACAO }} />
                                        sem comparação
                                    </span>
                                    {!movimentoReduzido && <span>· partículas = dinheiro saindo da cota</span>}
                                </div>
                                <p className="sr-only" aria-live={tocandoDeFato ? "off" : "polite"}>{alternativo}</p>
                            </>
                        )}
                    </div>
                </section>

                <div className="flex flex-col gap-4">
                    {ufMes.estado === "sucesso" ? (
                        <BarrasDaMaquete
                            titulo="Ranking do mês"
                            subtitulo={`as 10 UFs com maior ${metrica === "total" ? "gasto" : "gasto por deputado"} no mês${regiao ? ` · ${regiao}` : ""}`}
                            itens={ranking}
                            selecionado={uf}
                            aoEscolher={escolherUf}
                        />
                    ) : (
                        <div className="rounded-cartao bg-card p-4"><EstadoDoVisual resultado={ufMes} /></div>
                    )}
                    {regiaoMes.estado === "sucesso" ? (
                        <BarrasDaMaquete
                            titulo="Por região"
                            subtitulo="cor da barra = variação contra o mesmo mês do ano anterior"
                            itens={barrasDeRegiao}
                            selecionado={regiao}
                            aoEscolher={(r) => escolherRegiao(r)}
                        />
                    ) : (
                        <div className="rounded-cartao bg-card p-4"><EstadoDoVisual resultado={regiaoMes} /></div>
                    )}
                </div>
            </div>

            {temMeses && (
                <SerieDaMaquete titulo={tituloDaSerie} meses={dados.meses} valores={valoresDaSerie} mes={mes} aoEscolherMes={irParaMes} />
            )}

            <div className="flex flex-col gap-1 text-200 text-muted-foreground">
                {semUf !== null && atual && (
                    <p>{moeda(semUf)} em despesas sem UF em {atual.rotulo} não aparecem no mapa; estão no total do Brasil.</p>
                )}
                {ultimoCompleto && (
                    <p>
                        A linha do tempo vai até {rotuloDoMes(ultimoCompleto.ano, ultimoCompleto.mes)}, o último mês completo:
                        as notas dos meses seguintes ainda estão chegando.
                    </p>
                )}
            </div>

            {dica && ufDaDica && (
                <div
                    role="tooltip"
                    className="pointer-events-none fixed z-10 min-w-48 rounded-xl border border-danpnhr-aco bg-card px-3 py-2 text-200 text-foreground"
                    style={{ left: dica.x + 14, top: dica.y + 14 }}
                >
                    <p><b>{ufDaDica.nome}</b> <span className="text-muted-foreground">· {ufDaDica.regiao}</span></p>
                    <p>Gasto: <b>{moeda(ufDaDica.gasto[mes])}</b></p>
                    <p>Deputados: {inteiro(ufDaDica.deputados[mes])} · por deputado {moeda(ufDaDica.porDeputado[mes])}</p>
                    <p>
                        Vs {atual ? rotuloDoMes(atual.ano - 1, atual.mes) : ""}:{" "}
                        <b className={classeDaVariacao(ufDaDica.variacao[mes])}>{percentual(ufDaDica.variacao[mes])}</b>
                    </p>
                </div>
            )}
        </>
    );
}
