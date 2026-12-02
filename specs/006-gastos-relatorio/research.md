# Research: Relatório `rpt-gastos-parlamentares` do case gastos

Decisões técnicas da feature 006. Cada item: decisão, motivo e alternativas rejeitadas. Os números
citados como referência vêm das consultas à Gold de produção de 2026-11-19 e servem só para conferir
as medidas no quickstart; nenhum deles entra escrito no relatório (FR-004).

## R1. Formato do relatório e caminho até o Git

**Decisão**: relatório no formato PBIR (pasta `definition/` com `report.json`, `pages/<página>/
page.json` e `visuals/<visual>/visual.json`, mais `definition.pbir`), criado no `ws-dev-dpacademy`
pela API REST (`createItem` com a definição PBIR) a partir de um rascunho local, e levado a
`workspace/rpt-gastos-parlamentares.Report/` pelo commit da Git integration em `dev`, como os
notebooks e o `sm-gastos` (Princípio III). Ajustes depois da criação: `updateDefinition` no ws-dev
e novo commit pela Git integration.

**Motivo**: o PBIR guarda uma página e um visual por arquivo, o que torna o diff de cada mudança
legível no PR; é o formato que a Git integration grava para relatórios novos. Criar pela API
mantém o trabalho reproduzível sem depender do Power BI Desktop, mesmo critério do TMDL na 005
(R9 da 005).

**Ligação com o modelo**: na criação pela API, o `definition.pbir` aponta para o `sm-gastos` de dev
por conexão (`byConnection`). Ao commitar, a Git integration grava a referência ao modelo do mesmo
workspace como caminho relativo (`byPath` → `../sm-gastos.SemanticModel`). No deploy, o
`fabric-cicd` 1.4.0 converte o `byPath` em `byConnection` com o id do `sm-gastos` publicado em prd
(`fabric_cicd/_items/_report.py`, `func_process_file`), e falha se o modelo não estiver no
repositório. Não há GUID de modelo em `ci/parameter.yml`. Se a Git integration gravar
`byConnection` em vez de `byPath`, o plano B é uma regra `find_replace` no `parameter.yml` para o id
do modelo, como o SQL endpoint do `sm-gastos` (conferir na T de criação).

**Alternativas rejeitadas**: PBIR-Legacy (`report.json` único: diffs ilegíveis); Power BI Desktop
com projeto PBIP (exige Windows com Desktop e fluxo manual fora do ws-dev, contra o Princípio III);
relatório criado à mão no portal (não reproduzível nem revisável).

## R2. Visuais nativos para cada peça dos conceitos

**Decisão**: só visuais nativos (Assumptions da spec). Mapeamento a partir do canvas de conceitos:

| Peça do conceito | Visual nativo |
|---|---|
| Título-conclusão | caixa de texto (título fixo) ou cartão com medida de texto (título dinâmico) |
| Colunas empilhadas por grupo de emenda (V1) | gráfico de colunas empilhadas, eixo Ano, legenda grupo da emenda, cores fixas por série |
| Anotação de dez/2022 | caixa de texto e linha (forma) sobre o gráfico |
| Números de apoio | cartão (novo cartão ou cartão clássico) com medida e rótulo |
| Mapa de calor mês × ano (V2) | matriz: linhas Ano, colunas Mês, valor Gasto líquido; fundo e fonte por formatação condicional com valor de campo (R4) |
| Divulgação 2021 × 2022 por mês (V2) | gráfico de colunas agrupadas com duas medidas (uma por ano), cor da série de 2022 por valor de campo nos meses eleitorais (R4) |
| Waffle de localidade (V4) | gráfico de barras por nível de localidade com rótulo de % do total |
| Barras de situação do fornecedor (V4) | gráfico de barras por situação no Portal com rótulo de % do total |
| Cartões de qualidade, sanções e próximos passos | cartões com medidas (números e textos dinâmicos) |

**Motivo**: visual da loja exige liberação no tenant e entra no relatório como dependência externa;
os conceitos usam formas que o nativo cobre, com exceção do waffle, trocado por barras sem perder a
leitura (a parcela "Múltiplo" continua dominante e rotulada).

**Alternativas rejeitadas**: visuais da loja (Deneb, waffle, calendário); imagens estáticas dos
conceitos (números escritos à mão, contra FR-004).

## R3. Títulos, textos e números: nada escrito à mão

**Decisão**: três tipos de texto, com regra de verificação automática.

- Título narrativo sem número ("O dinheiro das emendas mudou de rótulo", "O gasto tem
  calendário"): caixa de texto fixa. Continua verdadeiro com os filtros que a página permite (R6).
- Título ou subtítulo com número ("X% das emendas estão sem endereço", "dezembro gasta X% mais que
  janeiro"): medida de texto (`FORMAT` sobre a medida numérica) num cartão sem rótulo de categoria.
- Rótulos fixos com anos que identificam o recorte ("2022 → 2023", "2021 × 2022") e a data de fato
  externo ("dez/2022"): permitidos.

Um teste em `tests/unit/test_relatorio_gastos.py` lê os `visual.json` do relatório em `workspace/`
e falha se uma caixa de texto ou rótulo fixo contiver algarismo fora de um ano de quatro dígitos,
de "dez/2022" ou de "R$ 1" (SC-002). O mesmo teste confere que cada visual tem texto alternativo (SC-005) e ordem de foco.

**Motivo**: o relatório precisa continuar certo a cada carga noturna (a fila de fornecedores ainda
muda a fatia "não consultado" até ~21/11) e um número fixo errado invalida o case (Princípio V).

**Alternativas rejeitadas**: narrativa inteligente (texto gerado, não controlado, e em inglês em
parte da interface); títulos fixos com números revistos à mão a cada release.

## R4. Formatação condicional por medida

**Decisão**: as cores que dependem do dado vêm de medidas que devolvem uma cor hexadecimal, usadas
na formatação condicional "valor do campo":

- `Cor de fundo do mapa de calor`: seis faixas da paleta do design system pela posição relativa do
  valor da célula entre o menor e o maior valor visível (`ALLSELECTED`), para a escala continuar
  legível com filtro de tipo de despesa. `Cor da fonte do mapa de calor`: branco nas duas faixas
  mais escuras, `ink` nas demais (contraste ≥ 4,5:1).
- `Marca de período`: 1 nos meses de jun–set de 2022, 2 nos de abr–jun de 2020, vazio nos demais;
  usada em ícones condicionais da matriz, com legenda (FR-007). Ícones em vez de borda porque a
  matriz não tem borda por célula condicional.
- `Cor da divulgação 2022`: `accent` nos meses eleitorais, `brand` nos demais.

Plano B se a cor por valor de campo não se aplicar a uma série de colunas agrupadas com duas
medidas: três medidas (2021, 2022 fora do período, 2022 no período) com cores fixas.

**Na implementação (T012)**: fundo e fonte por medida funcionam na matriz; na série de colunas
agrupadas a cor por medida não se aplicou. Como as barras de jun–set de 2022 são quase zero, a
cor nem seria vista: em vez do plano B (que abriria vãos no gráfico), uma anotação "período
eleitoral" em `accent` marca os quatro meses, e a medida de cor saiu do modelo. Na matriz, o
ícone condicional deu lugar a um símbolo no próprio texto da célula (`[Valor da célula do mapa de
calor]`). Textos dinâmicos alinhados à esquerda usam o título de uma forma transparente ligado à
medida: o cartão clássico centraliza, e o de várias linhas ignora fonte e cor no PBIR gerado.

**Motivo**: mantém a regra visual junto da regra de negócio, versionada no modelo, e funciona com
os filtros da página.

**Alternativas rejeitadas**: gradiente nativo de dois ou três pontos (não garante o contraste do
texto nas células escuras); cores escolhidas à mão por célula (não acompanha o dado).

## R5. Anos completos, ano parcial e data dos dados

**Decisão**: a medida `Data dos dados` = maior `Despesas[_carregado_em]` lido pelo modelo (a
coluna já está no `sm-gastos`, oculta). `Ano corrente` = ano da data
dos dados; `Último ano completo` = ano corrente − 1; `Primeiro ano` = menor ano com despesa. As
comparações entre anos usam esses limites (FR-008), e a medida `Nota do ano parcial` escreve o ano
corrente e o último mês com despesa ("2026 parcial, dados até nov").

**Motivo**: a data vem do que o modelo realmente lê, então revela modelo atrasado quando o
reenquadramento falha (edge case da spec); nenhuma coluna calculada, que o Direct Lake não aceita.

**Alternativas rejeitadas**: `TODAY()` (mostra a data de hoje mesmo com dados velhos); data da
última verificação em `ctl_quality_checks` (registra a tentativa, não o que o modelo lê); coluna
de rótulo "parcial" no calendário (exigiria mudar a Gold).

## R6. Filtros por página

**Decisão**: "Emendas" sem filtro (FR-006; o filtro opcional de valor fica fora, a página mostra
sempre o valor pago). "Calendário" com um segmentador de tipo de despesa; o título narrativo
continua verdadeiro (o calendário existe para qualquer tipo) e o subtítulo recalcula (US2, cenário
3). "Confiança no dado" sem filtro. Filtros de página e de relatório vazios, sem filtros ocultos.

**Motivo**: menos filtros, menos chance de o título deixar de ser verdade; o recorte de cada
número está declarado (FR-013).

## R7. Qualidade no modelo

**Decisão**: `gold_gastos.ctl_quality_checks` entra no `sm-gastos` como tabela "Verificações de
qualidade", sem relacionamento, colunas visíveis só as necessárias. Medidas:
`Última execução` (o `run_id` com o maior `checked_at`), `Verificações na última execução`,
`Verificações aprovadas na última execução` e `Data da última verificação`. As linhas
informativas (`contagem` e `ligacao_autor`, gravadas como `passed`) ficam fora das duas contagens,
para o cartão não inflar o total: na carga de prd de 2026-11-19 isso dá 48 de 49 (62 linhas menos
13 informativas; a reprovada foi o `reenquadramento`). A tabela continua sendo Gold, então o consumo só da Gold é mantido.

**Reprovação visível**: quando uma verificação reprova, o `nb-full-020-gold-gastos-modelo` grava
as linhas em `ctl_quality_checks` e para sem gravar as tabelas, mas hoje também não reenquadra o
modelo, que continuaria mostrando a execução anterior no cartão. Ajuste no notebook: no caminho
de falha, antes de levantar o erro, pedir o reenquadramento (`reenquadrar_modelo`) sem mudar o
resultado da execução. É seguro: as doze tabelas do modelo não mudaram, só a de qualidade ganhou
linhas. Validado em dev com o teste de falha provocada da 005 (`injetar_orfao_para_teste`).

**Motivo**: FR-010 pede o resultado real da última tentativa, inclusive reprovado.

**Atualização (2026-12-01): reenquadramento como aviso.** Em produção, o agendamento roda como a
service principal do deploy, e o pedido de refresh do `sm-gastos` feito pelo notebook recebe 403. O
`reenquadramento` reprovava toda noite: a Gold era gravada, o notebook terminava com erro, o
orquestrador o repetia duas vezes e o modelo ficou sem reenquadramento de 19/11 a 01/12. Decisão: sem
reenquadramento concluído no prazo, o resultado é `warning` (aviso), que não reprova a execução; o
modelo de produção depende da atualização automática do Direct Lake, ligada nas configurações do
modelo no serviço. No modelo, os avisos ficam fora do total do cartão e aparecem no texto ("48 de 48
· 1 aviso"). A causa do 403 continua em aberto.

**Alternativas rejeitadas**: contar todas as linhas (mistura informativa com verificação); um
resumo gravado pela Gold numa tabela nova (mexe na Gold sem necessidade).

## R8. Tema a partir do design system

**Decisão**: um tema JSON do Power BI registrado no relatório (`StaticResources/
RegisteredResources/`), gerado uma vez a partir do `tokens.json` do design system dpacademy:
`background` = `paper`, fundo dos visuais = `surface`, `foreground` = `ink`, texto secundário =
`muted`, `dataColors` começando por `brand`, `#5f9fb2`, `#c3d6dd` e `accent`, sem sombra, sem
borda, cantos de 6 px, títulos e rótulos com os tamanhos do design system. Fontes: as do design
system não existem no serviço do Power BI; títulos e números em DIN (condensada, mais próxima da
Big Shoulders Display), texto em Segoe UI, rodapés técnicos em Consolas. Na implementação, a DIN funciona em caixas de texto, mas nos
cartões o serviço cai para Segoe UI; a hierarquia de tamanho e peso se mantém.

**Atualização (2026-11-23)**: o relatório passou à identidade DataPin (guia de identidade da
marca). O tema mantém o nome do arquivo, com `dataColors` `#B88A2E`, `#1A1A1A`, `#8C8C8C`,
`#C89B3C`, `#595959`, `#A6A6A6`, `#E6C76A` e `#8A6514`, fundo da página `#F5F5F5` e visuais em
branco. O dourado da marca (`#C89B3C`, 2,56:1 no branco) fica em elementos de marca; texto em
destaque usa `#8A6514` (5,31:1) e marcas de dado em destaque `#B88A2E`. Títulos em Georgia (fonte
do serviço: a Cinzel do guia só aparecia para quem a tinha instalada); texto em Montserrat, que cai
para Segoe UI no serviço. Formas retas de 2 a 3 px não aparecem no serviço e foram tiradas.

**Motivo**: FR-015; um tema único evita formatação repetida visual a visual.

**Alternativas rejeitadas**: formatar cada visual à mão; fontes personalizadas (não suportadas no
serviço).

## R9. Medidas novas no `sm-gastos`

**Decisão**: as medidas da [contracts/sm-gastos-medidas.md](./contracts/sm-gastos-medidas.md),
nas tabelas dos fatos (e na de qualidade), com pasta de exibição por página. O TMDL é editado no
rascunho local e aplicado ao `sm-gastos` do ws-dev por `updateDefinition`, seguido de
`refreshMetadata` do SQL endpoint e refresh do modelo, e commit pela Git integration (mesmo fluxo
da 005). Nada muda nos relacionamentos e medidas existentes (FR-014).

**Referências para conferência** (prd, 2026-11-19): individuais 2022 → 2023 = +159%; R$ 67 de
emendas individuais por R$ 1 de cota em 2024 entre os deputados com emenda ligada; Saúde = 66% do
pago em 2023–2025; dezembro +47% sobre janeiro na soma dos anos completos; divulgação +107% de
2019 a 2025; "Múltiplo" = 85,1% do pago em 2023–2025; sanções = R$ 20,8 mi (1,2%).

## R10. Desempenho e validação

**Decisão**: SC-003 conferido abrindo cada página em prd no navegador com o modelo já enquadrado,
três vezes, cronometrado. Os números (SC-001) conferidos pela API `executeQueries` com as mesmas
medidas, comparados com T-SQL na Gold, como na 005. SC-007 com uma pessoa de fora antes do release.

**Motivo**: o volume é pequeno para Direct Lake (1,7 mi de despesas, 55 mil emendas); o risco real
é de número errado, não de lentidão.

## R11. Prazos e capacidade

**Decisão**: modelo com as medidas em dev até 2026-11-21; três páginas em dev até 2026-11-25;
revisão com uma pessoa (SC-007) em 2026-11-26; release até 2026-11-27; validação em prd até
2026-11-28; folga até 2026-12-01 (SC-006), antes do fim do Trial (~2026-12-04). Só a carga noturna
usa Spark; o relatório não abre sessão Spark.

## R12. Capa e navegação por botões (2026-12-01)

**Decisão**: a capa é a primeira página (`activePageName`) e leva a cada uma das três seções por
um botão nativo (`actionButton` com `visualLink` do tipo `PageNavigation` e `navigationSection` =
nome interno da página). Cada página de conteúdo tem "← Capa" no cabeçalho e, no rodapé, uma aba
por página da sua seção (a página atual é uma caixa de texto em destaque, não um botão). As páginas
de conteúdo ficam com `visibility: HiddenInViewMode` e `report.json` com `settings.pagesPosition =
"Bottom"`: o painel de páginas do serviço mostra só a capa, numa barra fina abaixo do relatório.

**Motivo**: FR-021 e FR-022; o usuário escolhe a visão uma vez e navega sem o painel de páginas,
que mistura as três seções. O schema do `report.json` (3.0.0) não tem configuração para esconder o
painel inteiro: `pagesPosition` só muda a posição (`PagesPane` ou `Bottom`), e a visibilidade é por
página.

**Lições do PBIR**: o `actionButton` ignora toda a formatação quando as propriedades `show` vêm com
seletor de estado; `show` vai sem seletor e texto, cor e transparência vão por estado (`{"id":
"default"}` e `{"id": "hover"}`). O canto arredondado do contorno do botão (`roundEdge`) não
apareceu no serviço; o do fundo de um cartão (`border.radius`) aparece. Páginas ocultas continuam
aparecendo em modo de edição, esmaecidas.

**Alternativas rejeitadas**: o visual de navegação de páginas nativo (mostra todas as páginas, sem
separar as seções); uma barra única com as sete páginas em todas as páginas (o usuário pediu só as
da seção); botões "anterior" e "próxima" (mais cliques para chegar a uma página).

## R13. Refresh do modelo como service principal no agendamento de produção (2026-12-02)

**Problema**: em produção, o notebook da Gold roda disparado pelo agendamento da service principal
`sp-dpacademy-cicd`, e o `reenquadramento` recebe 403. O 403 vem de `list_refresh_requests` (URL
`v1.0/myorg/groups/.../datasets/.../refreshes`), e o pedido de refresh também é recusado. A
configuração de tenant "Service principals can call Fabric public APIs" está ligada para
`sg-dpacademy-cicd`, e o `refreshMetadata` do SQL endpoint, feito pelo `FabricRestClient`, funciona
na mesma execução. Em dev o notebook roda como usuário e o refresh funciona.

**Causa**: limitação documentada do semantic link ([Semantic link service principal
support](https://learn.microsoft.com/fabric/data-science/semantic-link-service-principal-support)).
Numa execução disparada por service principal, o semantic link usa um token padrão que cobre só
parte das funções (`FabricRestClient`, `list_*(endpoint='fabric')`, `resolve_*`,
`run_notebook_job`…). `refresh_dataset` e `list_refresh_requests` não estão na lista. Para as
demais funções, a documentação pede autenticação manual com a service principal.

A atualização automática do Direct Lake também não supriu o refresh: ligada em 01/12 sem assumir o
modelo (o dono continua sendo a service principal), não disparou depois da gravação da Gold de 02/12.

**Decisão**: `reenquadrar_modelo` roda as chamadas do semantic link dentro de
`set_service_principal(tenant_id, client_id, client_secret=…)` (semantic-link ≥ 0.12) quando existe
a credencial `gold_gastos/Files/_secrets/sp_reenquadramento.json` (`{"tenant_id", "client_id",
"client_secret"}`), no mesmo padrão da chave do Portal (ADR-003). O arquivo só existe em produção;
em dev, sem ele, o notebook segue com a identidade padrão (o usuário). Arquivo ausente ou
malformado, `set_service_principal` indisponível ou credencial recusada não reprovam a Gold: o
resultado continua sendo o aviso de R7, e o detalhe registra a identidade usada e o erro do pedido
de refresh (o segredo nunca entra no detalhe).

**Alternativas rejeitadas**: atividade "Semantic model refresh" no pipeline orquestrador (exige uma
conexão do Fabric criada no portal com a credencial da service principal em dev e em produção e
parametrização do id da conexão no `fabric-cicd`; mais passos manuais com o Trial terminando em
04–05/12); chamar a API do Power BI direto com `azure.identity` (reimplementa o que o semantic link
já faz); depender só da atualização automática do Direct Lake (não disparou em 02/12).

**Consequências**: a service principal ganha um segundo segredo no Entra ID,
`fabric-reenquadramento-prd` (expira em 2028-12-01), usado só pelo arquivo em `_secrets`; o
`github-deploy-prd` do deploy não muda, e cada um é trocado sem afetar o outro (ADR-003).
