# Comparação: Fabric App × relatório do Power BI (T031)

Comparação das três páginas equivalentes (Emendas, Calendário, Confiança no dado) entre o relatório
`rpt-gastos-parlamentares` e o app `app-gastos-parlamentares`. Os dois leem o mesmo `sm-gastos` do
ws-dev (Direct Lake), com dados de 02/12/2026. Os critérios seguem
[contracts/comparacao.md](./contracts/comparacao.md). As evidências estão em [evidencias/](./evidencias/).

Fechada em 2026-12-09. O relatório é o da feature 006, já em prd. O app existe só no ws-dev (FR-007).

## Tabela-resumo

| # | Critério | Veredito | Evidência |
|---|---|---|---|
| 1 | Fidelidade dos números | Empate | [paridade.md](./evidencias/paridade.md) |
| 2 | Fidelidade visual | Empate | [experiencia.md](./evidencias/experiencia.md) |
| 3 | Interatividade | Relatório melhor, por margem pequena | [experiencia.md](./evidencias/experiencia.md) |
| 4 | Desempenho | Empate, com vantagem leve do app | [desempenho.md](./evidencias/desempenho.md) |
| 5 | Esforço de desenvolvimento | Empate | [esforco.md](./evidencias/esforco.md) |
| 6 | Versionamento e CI/CD | Relatório melhor | [plataforma.md](./evidencias/plataforma.md) |
| 7 | Publicação e compartilhamento | Empate, com ressalva | [plataforma.md](./evidencias/plataforma.md) |
| 8 | Acessibilidade | Empate | [acessibilidade.md](./evidencias/acessibilidade.md) |
| 9 | Consumo de capacidade | Sem veredito (não medido) | [capacidade.md](./evidencias/capacidade.md) |
| 10 | Governança e segurança | Relatório melhor | [plataforma.md](./evidencias/plataforma.md) |
| 11 | Custo e licenciamento | Empate | [plataforma.md](./evidencias/plataforma.md) |
| 12 | Manutenção | Relatório melhor | [plataforma.md](./evidencias/plataforma.md) |

**Placar**: relatório melhor em 4 critérios, app melhor em nenhum, 7 empates e 1 sem veredito.
Onze critérios têm evidência dos dois lados e veredito (SC-003).

O app não perde em nada que o leitor veja. Ele empata em números, aparência, velocidade e
acessibilidade. O relatório ganha no que fica em volta da experiência: deploy automático, governança,
manutenção e os recursos que vêm por configuração.

## Critérios

### 1. Fidelidade dos números

- **Medido**: todas as consultas do contrato do app, com o DAX dos próprios arquivos de
  `src/consultas/`, contra o PDF do relatório, valor a valor. Foram 7 recortes: sem filtro, Função =
  Saúde, Tipo = Divulgação, Partido = PL e Confiança. Nos recortes do mapa de calor, os 95 valores de
  cada um foram comparados por script.
- **Relatório**: `relatorio-emendas.pdf`, `relatorio-calendario.pdf` e `relatorio-confianca.pdf`
  (exportados em 2026-12-08).
- **App**: `paridade-*.json` gerados por `tools/app/conferir_paridade.ps1`, mais a conferência do
  engenheiro no app publicado em 2026-12-09 (quickstart).
- **Veredito: empate.** Zero divergências (SC-001). A única diferença, o cartão "por R$ 1 de cota" com
  filtro de Função (R$ 41 no PDF, R$ 71 no app), vem da exportação. O PDF aplica o filtro como
  `reportLevelFilters`, que ignoram as interações `NoFilter`. No relatório interativo, o cartão também
  mostra R$ 71.
- **Observação**: a paridade é garantida pelo modelo. Os dois lados usam as mesmas medidas, inclusive as
  de cor, e o app não criou nenhuma medida (FR-003).

### 2. Fidelidade visual

- **Medido**: PDFs do relatório e capturas do app (`app-*.png`) lado a lado. Tema, cores, fontes,
  cabeçalho, navegação, mapa de calor e ocupação da tela.
- **Relatório**: tema Dark Premium da DANPNHR. Inter cai para Segoe UI e a marca usa Georgia, porque o
  serviço não tem as fontes da marca. Página fixa de 1280×720, que escala para a janela.
- **App**: os mesmos tokens, com teste contra o tema do relatório (`danpnhr.spec.ts`). Inter e Cinzel vêm
  no bundle. Largura fixa centralizada, que deixa área vazia em monitor de 1920×1080.
- **Veredito: empate.** O app é mais fiel ao livro da marca (fontes). O relatório aproveita melhor a tela
  e tem capa e seções. Nenhum dos dois perde informação.

### 3. Interatividade

- **Medido**: filtros, filtro que não atinge certos cartões, dicas, destaque cruzado, detalhamento,
  ver dados, exportação, assinaturas e estados de carga. O uso foi conferido no navegador em 2026-12-09.
- **Relatório**: segmentações nativas, `visualInteractions` `NoFilter`, dicas formatadas pelas medidas,
  "Mostrar como tabela", exportação da página em PDF ou PowerPoint e assinaturas por e-mail.
- **App**: `DropdownSlicer` com "Limpar", `REMOVEFILTERS('Função')` na consulta, dicas da spec Vega,
  "Copiar visual" e "Ver como tabela", estados de carregando, erro e acesso negado por visual.
- **Veredito: relatório melhor, por margem pequena.** O que o leitor consegue fazer nestas páginas é quase
  o mesmo. O destaque cruzado não tem efeito visível em nenhum dos dois, porque as medidas dos cartões
  fixam o contexto. A vantagem do relatório é o que vem sem código: dicas pelas medidas, exportação da
  página e assinaturas.
- **Observação**: o único defeito encontrado no app, a dica em cruz com o valor cru, veio de um padrão do
  visual do Fabric. Foi corrigido com `disableLineChartCrosshairTooltip`.

### 4. Desempenho

- **Medido**: tempo do clique até o último visual preenchido, 5 rodadas por página, primeira visita numa
  sessão nova (o login do app não sobrevive a aba nova ou F5, então o método do quickstart foi ajustado).
- **Relatório**: medianas de 1,51 s (Emendas), 1,48 s (Calendário) e 1,57 s (Confiança).
- **App**: medianas de 1,13 s, 1,25 s e 1,32 s.
- **Veredito: empate, com vantagem leve do app.** Os dois ficam muito abaixo da meta de 5 s (SC-002). O
  app foi de 0,23 a 0,38 s mais rápido nas três páginas, diferença perto do erro do cronômetro manual.
- **Observação**: as consultas DAX custam o mesmo (mesmo modelo, mesma capacidade). A diferença provável
  está na renderização: o app desenha poucos elementos com Vega e HTML.

### 5. Esforço de desenvolvimento

- **Medido**: linhas e arquivos por página. As horas não foram registradas, e o engenheiro decidiu não
  estimá-las (2026-12-09).
- **Relatório**: 31 a 34 arquivos PBIR por página (cerca de 5 mil linhas de JSON gerado). O que se mantém
  é o gerador `gerar_pbir.py`, com 1.185 linhas para 8 páginas, perto de 100 a 150 linhas por página.
- **App**: 262 a 440 linhas por página (TSX, spec Vega, consultas), mais 885 linhas compartilhadas e 205 de
  `global.css`.
- **Veredito: empate.** O tamanho do que se escreve à mão por página é da mesma ordem nos dois lados.
- **Observação**: no app, cada recurso que o relatório dá pronto virou código (pilha das colunas, legenda,
  mapa de calor, filtros, estados, abas com teclado). O peso disso na evolução entra no critério 12, para
  não contar duas vezes.

### 6. Versionamento e CI/CD

- **Medido**: integração Git, deploy para prd, identidade de automação e testes no PR. Microsoft Learn
  lido em 2026-12-08.
- **Relatório**: integração Git em `workspace/04-consumo/`, `deploy-prd` com `fabric-cicd` a cada merge em
  `main`, service principal no GitHub Actions, `test_relatorio_gastos.py` no PR.
- **App**: o item entrou na integração Git (2026-12-08), mas guarda só o build (`static-app.zip`). O
  `fabric-cicd` não publica o tipo `AppBackend`, e a CLI `rayfin` não aceita service principal. Testes de
  contrato, tipos e build no PR.
- **Veredito: relatório melhor.** Falta ao app o que o Princípio III exige: deploy reproduzível a partir de
  `main` por uma identidade de automação. Por isso a feature abriu uma exceção restrita ao ws-dev.

### 7. Publicação e compartilhamento

- **Medido**: passos para publicar, quem consegue abrir, licença do leitor e app da organização.
- **Relatório**: merge em `main` publica em prd. Compartilha por papel no workspace, pelo item ou pelo app
  da organização.
- **App**: `npx rayfin up` com login interativo, de 2 a 4,5 min por publicação. Botão Share com papéis
  próprios. A URL sozinha não dá acesso. Pode entrar no app da organização. A URL do app mudou uma vez
  durante a 007.
- **Veredito: empate, com ressalva.** Os dois usam os papéis do Fabric e aceitam o leitor Free na
  capacidade certa (F64 ou mais no relatório, qualquer capacidade suportada no app). O app depende de um passo manual com login interativo a cada publicação.

### 8. Acessibilidade

- **Medido**: teclado, Narrador, contraste pela fórmula da WCAG 2.1 e texto alternativo, em 2026-12-09.
- **Relatório**: passou em tudo. Foco e leitura vêm do Power BI. O projeto define `altText` e cores pelo
  gerador.
- **App**: passou em tudo depois de uma correção. O "Limpar" e as mensagens de erro em Ember tinham 4,3:1
  em texto pequeno. O novo token `--color-alert-foreground` (`#F3474F`) dá 4,9:1.
- **Veredito: empate.** A diferença é de responsabilidade: no app, abas, rótulos ARIA e contraste de cada
  componente são código do projeto.
- **Observação**: as barras vermelhas têm 2,6:1 contra o cartão nos dois lados. Todas têm o valor escrito,
  então a informação não depende da cor.

### 9. Consumo de capacidade

- **Medido**: nada. O Capacity Metrics não está instalado no tenant (verificado em 2026-12-08).
- **Relatório**: 9 a 11 visuais ligados ao modelo por página, com consultas agrupadas e em cache pelo
  Power BI.
- **App**: 3 a 6 consultas por página, mais a data dos dados. Consome também a UDF do conector e o
  armazenamento dos estáticos (cerca de 1 MB).
- **Sem veredito.** Pela arquitetura, a expectativa é de consumo parecido, com o custo da UDF a mais no
  app. O roteiro para medir está em `capacidade.md`. A Trial termina por volta de 2026-12-28.

### 10. Governança e segurança

- **Medido**: autenticação, acesso aos dados, rótulos de sensibilidade, linhagem, auditoria e controle do
  administrador, pela documentação.
- **Relatório**: Entra ID, permissão e RLS do modelo, rótulos herdados, linhagem do workspace, log de
  atividades e configurações de tenant.
- **App**: Fabric SSO (Entra ID). O conector é delegado, então cada leitor consulta com a própria permissão
  e a RLS do modelo vale. A documentação não cita rótulos de sensibilidade nem auditoria.
- **Veredito: relatório melhor.** Os dois respeitam a permissão do leitor no modelo, mas o app não tem
  rótulos nem auditoria documentados.

### 11. Custo e licenciamento

- **Medido**: o que cada um exige fora do Trial.
- **Relatório**: o `sm-gastos` em Direct Lake já exige capacidade Fabric. Leitor Free em F64 ou mais, Pro
  abaixo disso.
- **App**: capacidade F, Trial ou P com Fabric. Leitor Free em capacidade suportada, com direito de leitura
  no Power BI para o conector delegado.
- **Veredito: empate.** O modelo Direct Lake prende os dois à mesma capacidade. O app soma a UDF e o
  armazenamento, em volume pequeno.

### 12. Manutenção

- **Medido**: o que muda com uma medida ou página nova, dependências e status do produto.
- **Relatório**: medida nova muda o TMDL e entra no visual. Página nova entra no gerador, em `SECOES` e no
  teste `PAGINAS`. Dependências: formato PBIR e `fabric-cicd` fixado. Sem build. Produto GA.
- **App**: medida nova muda o TMDL, a consulta, o teste de contrato e às vezes o componente. Página nova
  pede componente, consultas, rota, aba e testes. Dependências: React 19, Vite, visuais da Microsoft
  (um conflito de versões resolvido na T010), CLI `rayfin`, cujos comandos variam entre versões. Build com
  Node 24 e `npm ci` de cerca de 10 min nesta máquina.
- **Veredito: relatório melhor.** O app dá controle total da experiência, mas cada mudança passa por
  código, testes e build, e a pilha de dependências é bem maior e mais nova.

## Recomendação

**Use o relatório do Power BI como padrão** para páginas analíticas sobre um modelo semântico: painéis,
séries no tempo, rankings, mapas de calor, páginas de qualidade do dado. Ele entrega os mesmos números, a
mesma aparência e praticamente a mesma velocidade, e ainda tem deploy automático para prd, governança
completa e recursos de leitor que vêm por configuração (exportação, assinaturas, dicas, destaque cruzado).
Neste projeto, ele continua sendo a camada de consumo em prd.

**Use um Fabric App quando a experiência sair do que os visuais do Power BI fazem**, por exemplo:

- visual que o Power BI não tem, como a maquete 3D do Brasil da feature 008 (`three`), que nenhum visual
  nativo reproduz;
- fluxo de aplicação: telas com estado, formulários, escrita em dados do próprio app (SQL Database,
  GraphQL, funções);
- marca exigente, com fontes próprias e layout responsivo que o relatório não permite;
- controle fino de quais consultas rodam e de como cada estado aparece.

**Antes de levar um app a prd**, resolva o que hoje o prende ao ws-dev:

- deploy por identidade de automação, quando a CLI aceitar service principal ou quando o `fabric-cicd`
  (ou os deployment pipelines do Fabric) publicarem o `AppBackend`;
- medir o consumo no Capacity Metrics;
- confirmar rótulos de sensibilidade e auditoria para o item.

Enquanto isso não muda, o app fica como experimento em dev, conforme a exceção ao Princípio III registrada
na ADR-007.
