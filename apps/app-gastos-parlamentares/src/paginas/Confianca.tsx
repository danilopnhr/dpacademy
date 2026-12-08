import { useMemo, type ReactElement } from "react";
import { VegaVisual } from "@microsoft/fabric-visuals";

import { CartaoApoio } from "@/componentes/CartaoApoio";
import { EstadoDoVisual } from "@/componentes/EstadoDoVisual";
import { Secao } from "@/componentes/Secao";
import { useConsulta } from "@/consultas/cliente";
import type { Consulta } from "@/consultas/consulta";
import { confiancaCartoes, gastoPorSituacao, pagoPorLocalidade } from "@/consultas/confianca";
import { useThemeContext } from "@/hooks/theme.context";
import { capacidadesDeBarras, especificacaoDeBarras, tabelaDeBarras } from "./confianca-grafico";
import { dataEHora, porcentagem } from "./formato";

const texto = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);

const ALT_LOCALIDADE =
    "Barras da participação de cada nível de localidade no valor pago em emendas nos três últimos anos "
    + "completos. Múltiplo, sem município nem UF, concentra a maior parte.";
const ALT_SITUACAO =
    "Barras da participação do gasto da cota por situação do fornecedor no Portal da Transparência: "
    + "encontrado, não encontrado, não consultado e pessoa física.";

interface BarrasProps {
    consulta: Consulta;
    destaque: string;
    titulo: string;
    subtitulo?: string;
    descricao: string;
}

/** Barras de participação com uma categoria em destaque, num cartão com título e subtítulo. */
function Barras({ consulta, destaque, titulo, subtitulo, descricao }: BarrasProps): ReactElement {
    const { theme } = useThemeContext();
    const resultado = useConsulta(consulta);
    const tabela = useMemo(
        () => (resultado.estado === "sucesso" ? tabelaDeBarras(resultado.linhas, destaque) : null),
        [resultado, destaque],
    );
    const spec = useMemo(() => especificacaoDeBarras(descricao), [descricao]);
    if (!tabela) {
        return (
            <div className="flex h-[400px] items-center justify-center rounded-cartao bg-card p-4">
                {resultado.estado !== "sucesso" && <EstadoDoVisual resultado={resultado} />}
            </div>
        );
    }
    return (
        <VegaVisual
            spec={spec}
            data={tabela}
            theme={theme}
            capabilities={capacidadesDeBarras}
            header={{ title: titulo, subtitle: subtitulo }}
            containerRootClassName="h-[400px]"
            containerClassName="rounded-cartao bg-card p-4"
            style={{ height: "100%" }}
        />
    );
}

/** Cartão de texto, para os próximos passos do pipeline. */
function CartaoTexto({ rotulo, children }: { rotulo: string; children: ReactElement | ReactElement[] }): ReactElement {
    return (
        <section className="flex flex-col gap-2 rounded-cartao bg-card px-4 py-3" aria-label={rotulo}>
            <h3 className="text-200 font-semibold uppercase tracking-wide text-muted-foreground">{rotulo}</h3>
            {children}
        </section>
    );
}

/**
 * Página "Confiança no dado" (T023), igual à do relatório: título-conclusão vindo do modelo, barras
 * por nível de localidade e por situação do fornecedor, e os cartões de qualidade da última carga,
 * sanções e próximos passos do pipeline. Sem filtros.
 */
export function Confianca(): ReactElement {
    const cartoes = useConsulta(confiancaCartoes);
    const [titulo, qualidade, data, cor, sancionado, sancoes, fila, janela] =
        cartoes.estado === "sucesso" ? (cartoes.linhas[0] ?? []) : [];

    return (
        <>
            <div className="flex flex-col gap-2">
                <h1 className="font-heading text-[1.75rem] font-semibold leading-tight text-foreground">
                    {texto(titulo) ?? "Confiança no dado"}
                </h1>
                <p className="text-400 text-muted-foreground">
                    O valor pago está lá, mas a localidade vem como Múltiplo. Esta página mostra o que o modelo
                    responde e o que ainda não responde.
                </p>
            </div>
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
                <section aria-labelledby="secao-lacunas" className="flex flex-col gap-3">
                    <Secao id="secao-lacunas">Lacunas do dado</Secao>
                    <div className="grid gap-4 md:grid-cols-2">
                        <Barras
                            consulta={pagoPorLocalidade}
                            destaque="Múltiplo"
                            titulo="Emendas pagas por localidade"
                            subtitulo={texto(janela)}
                            descricao={ALT_LOCALIDADE}
                        />
                        <Barras
                            consulta={gastoPorSituacao}
                            destaque="Não encontrado"
                            titulo="Cota por situação do fornecedor"
                            subtitulo="Todos os anos · situação no Portal da Transparência"
                            descricao={ALT_SITUACAO}
                        />
                    </div>
                </section>
                <section aria-labelledby="secao-pipeline" className="flex flex-col gap-3">
                    <Secao id="secao-pipeline">Saúde do pipeline</Secao>
                    {cartoes.estado !== "sucesso" ? (
                        <div className="rounded-cartao bg-card p-4"><EstadoDoVisual resultado={cartoes} /></div>
                    ) : (
                        <>
                            <CartaoApoio
                                rotulo="Verificações de qualidade da última carga"
                                valor={texto(qualidade) ?? "—"}
                                cor={texto(cor)}
                                texto={texto(data) ? dataEHora(texto(data)!) : undefined}
                            />
                            <CartaoApoio
                                rotulo="Fornecedores com sanção"
                                valor={typeof sancionado === "number" && Number.isFinite(sancionado) ? porcentagem(sancionado) : "—"}
                                texto={texto(sancoes)}
                            />
                            <CartaoTexto rotulo="Próximos passos do pipeline">
                                {texto(fila) ? <p className="text-300 text-foreground">{texto(fila)}</p> : <></>}
                                <p className="text-300 text-foreground">
                                    A localidade Múltiplo pede uma fonte complementar com os repasses por município.
                                </p>
                            </CartaoTexto>
                        </>
                    )}
                </section>
            </div>
        </>
    );
}
