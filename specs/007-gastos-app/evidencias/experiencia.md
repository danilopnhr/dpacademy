# Experiência do leitor (T030): critérios 2 e 3

Comparação das três páginas equivalentes (Emendas, Calendário, Confiança no dado), com o mesmo `sm-gastos`
de dev e dados de 02/12/2026.

- **Relatório**: `relatorio-<pagina>.pdf`, exportados em 2026-12-08, e as definições PBIR em
  `workspace/04-consumo/rpt-gastos-parlamentares.Report/`.
- **App**: capturas de 2026-12-09 feitas pelo engenheiro no navegador, com o app publicado no ws-dev.
  São elas: `app-emendas.png`, `app-emendas-saude.png`, `app-calendario.png`,
  `app-calendario-divulgacao.png`, `app-confianca.png` e `app-dica.png`. O código está em
  `apps/app-gastos-parlamentares/src/`.

Itens marcados **a confirmar** dependem de uso no navegador que ainda não foi feito. Saem daqui quando o
engenheiro conferir.

## 2. Fidelidade visual

| Aspecto | Relatório | App | Observação |
|---|---|---|---|
| Tema | Dark Premium da DANPNHR: página `#08090B`, cartões `#17191D`, texto Ice, cantos de 20 px | Mesmos tokens (`src/global.css`, `src/tema/danpnhr.ts`, com teste contra o tema do relatório) | Igual nas capturas |
| Cores dos dados | Individual em Blood Red e os demais tipos em cinza; mapa de calor com `[Fundo]` e `[Fonte]` do modelo | As mesmas medidas de cor do modelo e a mesma paleta | Mapa de calor igual célula a célula. Os valores foram conferidos por script, e as cores vêm das mesmas medidas |
| Fontes | Inter não é fonte do serviço, então cai para Segoe UI. A marca usa Georgia | Inter e Cinzel vêm no bundle (`@fontsource`). A marca usa Cinzel | **App melhor**: segue o livro da marca. O relatório depende das fontes do serviço |
| Cabeçalho | Marca, título da página ("Emendas parlamentares"), filtros, "← Capa" e pílula da data | Marca, título curto ("Emendas"), filtros e pílula da data. O app não tem capa | Diferença de escopo: o app tem só as três páginas |
| Navegação | Abas por seção no rodapé (Visão geral: Emendas, Calendário, Variações, Confiança) | Abas no rodapé (Emendas, Calendário, Confiança no dado, Brasil em maquete), com padrão WAI-ARIA | Equivalentes |
| Gráfico de Emendas | Legenda no alto à direita, colunas largas, rótulos em todos os segmentos | Legenda no alto à esquerda, colunas um pouco mais estreitas, mesmos rótulos e mesma anotação do STF | Diferença pequena de diagramação |
| Mapa de calor | Matriz nativa com cor por medida | Tabela HTML com as cores do modelo e os marcadores ● e ■ | Igual na leitura |
| Ocupação da tela | Página fixa de 1280×720, que escala para a janela | Largura fixa centralizada. Em monitor 1920×1080 sobra área vazia abaixo dos visuais | **Relatório melhor** no aproveitamento da tela. O app poderia ajustar a altura dos visuais à janela |

**Veredito do critério 2: empate.** O app reproduz o relatório quase pixel a pixel e é mais fiel às fontes
da marca. O relatório aproveita melhor a tela e tem a capa e as seções. Nenhum dos dois perde informação.

## 3. Interatividade

| Recurso | Relatório | App | Observação |
|---|---|---|---|
| Filtros da página | Segmentações nativas em lista suspensa com várias opções (Função; Partido e UF; Tipo de despesa) | `DropdownSlicer` com opções vindas do modelo, mais o link "Limpar" | Mesmo efeito nos números (`app-emendas-saude.png`, `app-calendario-divulgacao.png`). O subtítulo do Calendário perde a frase da eleição com filtro de tipo nos dois |
| Filtro que não atinge certos cartões | `visualInteractions` `NoFilter` da Função para os cartões "por R$ 1 de cota" e "Saúde" | `REMOVEFILTERS('Função')` na consulta `emendasApoio` | Mesmo comportamento (R$ 71 e 66% com Saúde) |
| Dicas | Nativas, com o formato das medidas e as dicas extras de variação ("vs ano anterior", "vs mesmo mês do ano anterior") | Dica da spec Vega com valor pago e variação já formatados (`app-dica.png`). No mapa de calor, `title` da célula com a variação | O visual do Fabric injetava uma dica em cruz que mostrava o início do segmento na pilha, sem formato. Corrigido em 2026-12-09 com `disableLineChartCrosshairTooltip`. **Relatório melhor**: no app, cada dica é código, e a do mapa de calor é a do navegador (aparece com atraso e sem estilo) |
| Destaque cruzado | Padrão do Power BI: clicar numa barra destaca ou filtra os outros visuais da página (**a confirmar**) | Não há. As páginas não usam `InteractionManager`, e clicar numa barra não muda nada | **Relatório melhor.** No app, cada interação precisa ser ligada à mão |
| Detalhamento (drill) | Não configurado nestas páginas, que não têm hierarquia nos eixos | Não há | Empate (não usado) |
| Ver dados e exportar | Menu do visual com "Mostrar como tabela" e "Exportar dados" (CSV/Excel), conforme as permissões do modelo e do tenant (**a confirmar**) | Menu do contêiner com "Copiar visual" (padrão do `VisualContainer`) e "Ver como tabela" (**a confirmar**). Não exporta CSV/Excel | **Relatório melhor** |
| Exportar a página | PDF e PowerPoint pelo serviço; API ExportTo (usada nas evidências) | Só captura do navegador | **Relatório melhor** |
| Assinaturas e alertas | Assinatura por e-mail e alertas do serviço | Não há | **Relatório melhor** |
| Estados de carga e erro | Do próprio serviço | Cada visual tem estados próprios de carregando, erro e acesso negado (`EstadoDoVisual`), e uma consulta com falha não esconde as outras | App mais explícito, mas é código mantido pelo projeto |

**Veredito do critério 3: relatório melhor.** O relatório entrega de graça destaque cruzado, dicas
formatadas, exportação de dados e da página e assinaturas. No app, cada um desses recursos é código.
Destaque cruzado e exportação de dados ficaram fora do escopo das três páginas. O único defeito
encontrado, a dica em cruz, veio de um padrão do próprio visual do Fabric e exigiu desligar uma
capacidade.

## A confirmar no navegador

1. Relatório: clicar numa barra de Emendas e ver o destaque cruzado nos cartões. Os cartões com `NoFilter`
   são afetados só pela segmentação de Função, não pelo clique no gráfico.
2. Relatório: menu "…" do gráfico de Emendas, para ver se "Mostrar como tabela" e "Exportar dados"
   aparecem para o leitor.
3. App: menu "…" do gráfico de Emendas, para ver se "Ver como tabela" aparece além de "Copiar visual".
