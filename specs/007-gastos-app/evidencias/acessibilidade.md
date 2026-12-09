# Acessibilidade (T028, quickstart §6): critério 8

Verificação de 2026-12-09 nas três páginas equivalentes (Emendas, Calendário, Confiança no dado), com o
relatório e o app do ws-dev.

- **Teclado e Narrador**: testes do engenheiro no navegador, com mais atenção a Emendas e Calendário.
  Confiança no dado usa os mesmos componentes.
- **Contraste e texto alternativo**: conferidos pelas definições (tema e gerador do relatório, tokens e
  código do app). As razões seguem a fórmula da WCAG 2.1, e a cor do "Limpar" foi confirmada pelos
  pixels de `app-emendas-saude.png`.

## Teclado

| Lado | Percurso | Resultado |
|---|---|---|
| App | Tab pelos filtros, gráficos e abas; setas nas abas (padrão WAI-ARIA); Enter, setas e Esc no filtro; menu "…" do visual | ok |
| Relatório | Ctrl+F6 até a página; Tab entre visuais; Enter, setas e Esc no visual; Alt+Shift+F11 (tabela de dados); filtro e abas do rodapé | ok |

## Narrador

| Lado | O que foi conferido | Resultado |
|---|---|---|
| App | Título da página, nome dos visuais (descrição do gráfico), cartões com rótulo, aba atual anunciada como selecionada | ok |
| Relatório | Os mesmos pontos, pelo texto alternativo dos visuais e pela navegação nativa | ok |

## Contraste (mínimo 4,5:1 para texto, 3:1 para texto grande e elementos gráficos)

A paleta é a mesma nos dois lados (Dark Premium da DANPNHR).

| Par | Razão | Situação |
|---|---|---|
| Texto Ice `#ECEEF0` sobre a página `#08090B` / o cartão `#17191D` | 17,1 / 15,1 | ok |
| Texto secundário prata `#C5C9CE` sobre a página / o cartão | 12,0 / 10,6 | ok |
| Aba atual: Ice sobre o vermelho `#B5121B` | 5,9 | ok |
| Rótulos dos segmentos: Ice no vermelho / Ice no aço / obsidian no médio / obsidian na prata | 5,9 / 4,9 / 6,4 / 12,0 | ok |
| Mapa de calor: texto sobre as 6 faixas (`#2A2D33` → `#F02A32`) | 11,9 · 11,1 · 9,5 · 7,6 · 5,9 · 4,8 | ok |
| Variação em Ember `#F02A32` sobre o cartão (texto grande, "▲ 158%") | 4,3 | ok (texto grande, mínimo de 3:1) |
| Barras vermelhas `#B5121B` contra o cartão (elemento gráfico) | 2,6 | **observação**, nos dois lados: abaixo de 3:1, mas toda barra tem o valor escrito em texto que passa no contraste, então a informação não depende da cor |
| App: link "Limpar" dos filtros e mensagens de erro em Ember sobre o cartão (texto pequeno) | 4,3 | **reprovado → corrigido** |

**Correção no app (2026-12-09).** Entrou o token `--color-alert-foreground: #F3474F`, um Ember clareado
que dá 4,9:1 no cartão e 5,5:1 na página. O `--color-brand-foreground`, que o `DropdownSlicer` usa no
"Limpar", passou a usar esse tom, assim como a mensagem de erro dos visuais (`EstadoDoVisual`) e o aviso
de falha do login (`auth-gate`). O Ember puro continua nos números grandes. O teste
`src/tema/danpnhr.spec.ts` agora cobre os dois tokens.

O relatório não tem esse problema: nele o Ember aparece só em texto grande e no hover dos botões. O
contraste do relatório foi conferido na 006 (T019) e de novo aqui.

## Texto alternativo

| Lado | Como é feito | Resultado |
|---|---|---|
| Relatório | `altText` em cada visual, definido pelo gerador (`_container(alt)` em `tools/relatorio/gerar_pbir.py`) | ok |
| App | Gráficos Vega com `description`, que é lida como nome acessível (mesmo texto do relatório). O mapa de calor e as seções usam `aria-labelledby` com o título. Os marcadores ● e ■ das notas usam `aria-hidden`, porque o texto ao lado já explica | ok |

## Veredito do critério 8: empate

Os dois passaram no teclado, no Narrador e no texto alternativo. O app teve um defeito de contraste em
texto pequeno, corrigido com um token. A diferença está em quem garante cada coisa: no relatório,
foco, navegação e leitura vêm do Power BI, e o projeto só define o texto alternativo e as cores. No app,
o padrão de abas, os rótulos ARIA e o contraste de cada componente são responsabilidade do código, e o
defeito do "Limpar" mostra que um padrão do componente pode furar a paleta.
