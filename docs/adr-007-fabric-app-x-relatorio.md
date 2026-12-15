# ADR-007: Fabric App só no ws-dev, como comparação, e o relatório continua sendo o consumo em prd

- **Status:** aceita; decisão 1 revista pela [ADR-008](adr-008-fabric-app-em-prd.md) (app também em prd, publicado à mão)
- **Data:** 2026-12-09
- **Feature:** [007-gastos-app](../specs/007-gastos-app/spec.md) (research R1 a R8, [comparação](../specs/007-gastos-app/comparacao.md))

## Contexto

O relatório `rpt-gastos-parlamentares` ([ADR-006](adr-006-relatorio-pbir-titulo-conclusao.md)) é a
camada de consumo do case `gastos` e chega a prd pelo fluxo de PR e `deploy-prd` (Princípio III). Em
novembro de 2026, o Fabric passou a oferecer o Fabric App: um item `AppBackend` com frontend próprio
(template `dataapp`: React, Vite e os visuais da Microsoft), publicado pela CLI `rayfin`, que consulta o
modelo semântico por um conector delegado.

A feature 007 quis responder: para as mesmas páginas, sobre o mesmo `sm-gastos`, o app entrega algo que o
relatório não entrega, e a que custo? A resposta pedia um app de verdade, com as páginas Emendas,
Calendário e Confiança no dado, comparado critério a critério.

O app não cabe no Princípio III. Na pesquisa de 2026-12-02 (R4), nenhuma página da documentação citava
integração Git, deployment pipelines nem API de definição do item. A CLI lista `--service-principal`, mas
diz que ele "isn't currently supported". Sem identidade de automação, não há deploy reproduzível de
`main` para `ws-prd`.

## Decisão

1. **Exceção ao Princípio III restrita ao ws-dev.** O app `app-gastos-parlamentares` é publicado à mão,
   com `npx rayfin up` e login interativo do engenheiro, só no `ws-dev-dpacademy`. Nada do app vai para
   prd: o `ci/deploy.py` não publica o tipo `AppBackend`, e o `deploy-prd` segue igual.
2. **Código versionado e validado como o resto.** O código-fonte fica em
   [`apps/app-gastos-parlamentares/`](../apps/app-gastos-parlamentares/), fora de `workspace/`. O
   `pr-validation` roda tipos e build do app e o teste de contrato das consultas
   (`tests/unit/test_app_gastos.py`). O nome segue a regra nova `app-<case>-<assunto>`
   ([padrão de nomenclatura](padrao-nomenclatura.md)).
3. **Nenhum cálculo fora do modelo.** O app não cria medidas. Toda consulta é DAX sobre as medidas do
   `sm-gastos`, guardada em `src/consultas/`, e cada leitor consulta com a própria permissão (conector
   delegado). A paridade com o relatório é conferida por script (`tools/app/conferir_paridade.ps1`).
4. **O item `AppBackend` fica no Git, sem deploy.** A decisão inicial (T006, 2026-12-03) era deixá-lo
   fora de `workspace/`. O commit `d033b1f` da integração Git o levou junto em 2026-12-08, e o engenheiro
   decidiu mantê-lo (research R4, revisão de 2026-12-08). O item guarda só o build
   (`frontend/static-app.zip`); o código revisável continua em `apps/`.
5. **O relatório continua sendo o consumo em prd.** A comparação deu relatório melhor em 4 critérios
   (interatividade, CI/CD, governança, manutenção), app melhor em nenhum, 7 empates e consumo de
   capacidade sem medição. O app empata em tudo que o leitor vê: números (zero divergências), aparência,
   velocidade (medianas de 1,1 a 1,3 s contra 1,5 a 1,6 s, dentro do erro do método) e acessibilidade.

## Recomendação de uso

- **Relatório do Power BI** como padrão para páginas analíticas sobre um modelo semântico. Ele traz deploy
  automático, governança completa (rótulos, auditoria, linhagem) e recursos do leitor por configuração
  (dicas pelas medidas, destaque cruzado, exportação, assinaturas).
- **Fabric App** quando a experiência sai do que os visuais do Power BI fazem: um visual sem equivalente
  nativo (a maquete 3D das UFs da [feature 008](../specs/008-gastos-maquete/spec.md)), fluxos de aplicação
  com estado ou escrita de dados, fontes da marca e layout responsivo, controle fino das consultas.
- **Condições para um app ir a prd**: deploy por identidade de automação (CLI com service principal, ou
  `fabric-cicd` ou deployment pipelines publicando o `AppBackend`), consumo medido no Capacity Metrics e
  rótulos de sensibilidade e auditoria confirmados para o item. Quando elas existirem, esta ADR deve ser
  revista.

## Consequências

- O case mostra as duas formas de consumo sobre o mesmo modelo, com a comparação documentada e evidências
  em [`specs/007-gastos-app/evidencias/`](../specs/007-gastos-app/evidencias/).
- A publicação do app depende de uma pessoa: o login da CLI fica no cofre do Windows e expira no mesmo dia,
  e cada `rayfin up` leva de 2 a 4,5 minutos. A URL do app (`*.webapp.fabricapps.net`) mudou uma vez
  durante a feature.
- Cada recurso que o relatório dá pronto virou código no app: pilha das colunas, legendas, mapa de calor,
  filtros, estados de carga e erro, abas com teclado. Padrões do visual do Fabric exigiram desligar
  capacidades (truncamento de texto, sobreposição de rótulos de eixo, dica em cruz com valor cru), e um
  componente furou o contraste da paleta até ganhar um token próprio.
- O build exige Node 24 e um `npm ci` de cerca de 10 minutos nesta máquina; as dependências (React 19,
  visuais da Microsoft, CLI `rayfin`) são novas e mudam entre versões.
- Os commits pelo portal do ws-dev passam a incluir o `AppBackend`, que vai a `main` nos releases sem ser
  publicado em prd.
- O consumo de capacidade ficou sem número: o Capacity Metrics não está instalado. A expectativa, pela
  arquitetura, é de consumo parecido, com a User Data Function do conector a mais no app. (Medido em
  2026-12-15: cerca de 2,5 a 3 vezes o do relatório por sessão; ver [ADR-008](adr-008-fabric-app-em-prd.md)
  e o critério 9 da comparação.)

## Alternativas consideradas

- **Não fazer o app:** impediria a comparação, que era o objetivo da feature.
- **Publicar à mão também em prd:** estenderia a exceção ao Princípio III sem ganho para a comparação.
- **Workspace separado para o app:** exigiria justificar capacidade e duplicaria permissões no modelo.
- **Calcular no frontend ou criar medidas para o app:** quebraria a paridade com o relatório e o
  Princípio V.
- **Deployment pipelines do Fabric para o app:** passaram a aceitar o item em 2026-12-08, mas o projeto
  usa `fabric-cicd` no GitHub Actions ([ADR-002](adr-002-cicd-fabric-cicd.md)) e o item não teria uso em
  prd.
