# Research: Fabric App `app-gastos-parlamentares` (007)

Fontes consultadas em 2026-12-02: documentação do Fabric Apps no Microsoft Learn ([overview](https://learn.microsoft.com/en-us/fabric/apps/overview),
[data apps template](https://learn.microsoft.com/en-us/fabric/apps/data-apps-template),
[licensing](https://learn.microsoft.com/en-us/fabric/apps/licensing),
[CLI reference](https://learn.microsoft.com/en-us/fabric/apps/cli-reference),
[create app](https://learn.microsoft.com/en-us/fabric/apps/create-app),
[hosting](https://learn.microsoft.com/en-us/fabric/apps/hosting),
[connectors](https://learn.microsoft.com/en-us/fabric/apps/connectors),
[share app](https://learn.microsoft.com/en-us/fabric/apps/share-app),
[pricing](https://learn.microsoft.com/en-us/fabric/apps/pricing),
[troubleshooting](https://learn.microsoft.com/en-us/fabric/apps/troubleshooting),
[region availability](https://learn.microsoft.com/en-us/fabric/admin/region-availability)), pacotes
`@microsoft/create-rayfin` e `@microsoft/rayfin-cli` 2.1.0 no npm e configurações do tenant pela
API de administração.

## R1. Plataforma: Fabric App com o template `dataapp`

**Decision**: criar o app com `npm create @microsoft/rayfin@latest -- app-gastos-parlamentares
--template dataapp --workspace ws-dev-dpacademy`, conectar o `sm-gastos` com `npx rayfin connector
add --type fabric-semanticmodel --operations executeQuery` e publicar com `npx rayfin up`.

**Rationale**: é o único caminho documentado e suportado para um app ligado a modelo semântico
("Currently, the Rayfin CLI is the supported way to create apps by using the data app template").
O template traz primitivas de gráfico (barras, linhas, mapa de calor, cartão de KPI, grade),
tema, estados de carregamento e uma validação com Playwright, que cobrem as três páginas.

**Alternatives considered**: o template `react-vite` ou `blankapp` com o conector adicionado à mão
(mais código próprio, sem as primitivas de gráfico); um app web fora do Fabric chamando a API
`executeQueries` (não é Fabric App, perde o ponto da comparação); Power BI embedded (outra
tecnologia, com licenciamento próprio).

**Resultado da viabilidade (2026-12-02, quickstart Registro)**: o app foi criado, publicado no
ws-dev e consultou o modelo. O `dataapp` é React 19 + Vite + Tailwind 4, com os visuais da
Microsoft (`@microsoft/fabric-visuals`, `fabric-slicers`, `fabric-datagrid`,
`fabric-interaction-manager`). O `rayfin up` cria o item `AppBackend` e uma User Data Function
para o conector; banco e storage ficam desligados. O `AppBackend` aparece na Git integration.

**Pontos que a documentação não respondia** (resolvidos acima pela tarefa de viabilidade, T002): framework e biblioteca de gráficos do `dataapp`; quais itens filhos o `rayfin up`
cria (a página de preço cita banco SQL, GraphQL, funções e OneLake); se dá para publicar só o
frontend com o conector, sem banco; formato da URL publicada; se o item App aparece na Git
integration do ws-dev. Critério de parada: se o app não for criado ou não consultar o modelo na
Trial em Brazil South, a feature termina na comparação, com o bloqueio registrado como evidência.

## R2. Dados: consultas DAX sobre as medidas existentes

**Decision**: cada visual do app tem uma consulta DAX nomeada, versionada no código, que chama as
mesmas colunas e medidas que o visual equivalente do relatório usa (levantamento em
[contracts/app-gastos-parlamentares.md](./contracts/app-gastos-parlamentares.md)). Os filtros da
página entram na consulta como `TREATAS` sobre a coluna do filtro. O app não cria medidas.

**Rationale**: a comparação só é justa se os dois lados usarem a mesma lógica; qualquer diferença de
número passa a ser defeito do app, não divergência de regra. O conector só aceita DAX
(`executeQuery`), e as consultas viram a unidade de teste de paridade.

**Alternatives considered**: recalcular em TypeScript a partir de tabelas (duplica regra e
contraria FR-002); medidas novas só para o app (FR-003).

## R3. Autenticação e acesso

**Decision**: autenticação delegada no conector (padrão e único modo para modelo semântico), Fabric
SSO no app publicado e `assetAccess: protected` na hospedagem. A configuração de tenant de app
público (`AllowAnonymousAccessForStaticHostedFabricApps`, ligada) não é usada; dados anônimos
(`EnableAnonymousDataAccessForFabricApps`) seguem desligados.

**Rationale**: FR-006; cada leitor consulta o modelo com as próprias permissões, como no relatório.
A configuração "Semantic Model Execute Queries REST API" já está ligada no tenant.

**Alternatives considered**: app público (exporia o modelo de dev; a doc também alerta que a
proteção de arquivos estáticos não substitui autorização nas APIs).

## R4. Publicação só no ws-dev, sem CI/CD do item

**Decision**: o código do app fica em `apps/app-gastos-parlamentares/` no repositório; a publicação
é manual pela CLI (`npx rayfin up --item-name app-gastos-parlamentares`), só no
`ws-dev-dpacademy`, com login interativo do engenheiro. O `pr-validation` ganha um job que roda
`npm ci`, checagem de tipos e build do app quando a pasta muda.

**Rationale**: nenhuma página da documentação cita Git integration, deployment pipelines, API REST
do item ou exportação da definição, e a CLI lista `--service-principal` como "not currently
supported". Sem identidade de automação, não há como reproduzir o fluxo `main` → `ws-prd` do
Princípio III. Publicar só em dev mantém prd intocado e limita a exceção.

**Alternatives considered**: publicar à mão também em prd (viola III sem ganho para a comparação);
workspace separado (exigiria justificativa de capacidade e duplicaria permissões no modelo).

**Decisão da T006 (2026-12-03): o `AppBackend` fica fora de `workspace/`.** Os commits pela Git
integration do ws-dev são seletivos, sem o item. A definição baixada pela API `getDefinition` tem
quatro partes:

- `rayfin.yml`: autenticação, hospedagem estática `anonymousAccess: false` e o conector `smgastos`
  (`fabric-semanticmodel`, `executeQuery`, `auth.type: delegated`) com o `workspaceId` e o
  `itemId` do `sm-gastos` de dev;
- `.fabric-app-metadata.json`: versões de `@microsoft/rayfin-auth` e `@microsoft/rayfin-cli`;
- `frontend/static-app.zip`: o build do frontend, com cerca de 1 MB compactado, incluindo um
  `index-*.js` de 2,4 MB e um arquivo de localização para cada idioma;
- `.platform`.

Nenhuma parte tem segredo: o conector usa a identidade de quem abre o app. Mesmo assim, o item não
entra no Git, por três motivos:

1. O zip é um artefato de build, gerado de novo a cada `rayfin up` a partir do código em
   `apps/app-gastos-parlamentares/`. Versionar os dois duplica o código, e o diff do zip não dá
   para revisar.
2. O bundle embute a URL do backend do app, com o ID do tenant, do ws-dev e do item. O ID do
   tenant não está em nenhum arquivo do repositório público: os `tools/` o leem de
   `$env:FABRIC_TENANT_ID`.
3. Não há para onde o item ir. O `deploy-prd` publica só os tipos de `TIPOS_BASE` e
   `TIPOS_OPCIONAIS` de `ci/deploy.py`, e o app é publicado só em dev, à mão. No Git, o item
   seria uma cópia sem uso.

A User Data Function `app_gastos_parlamentares_connector`, criada pelo `rayfin up`, não aparece
no status da Git integration.

**Consequência**: o status da Git integration do ws-dev mostra o `app-gastos-parlamentares` como
`Added` enquanto o item existir. Todo commit pelo portal tem de deixá-lo desmarcado. Atualizar o
workspace a partir do Git não o afeta, desde que a atualização não peça para sobrescrever itens
(`allowOverrideItems`). Um commit pelo portal vai direto para `dev`, sem PR. Se o item entrar por
engano, o ID do tenant fica no histórico público, e nenhuma validação barra isso: o
`validate_names.py` aceita o nome, porque a regra do `AppBackend` existe. Nesse caso, remover a
pasta `workspace/app-gastos-parlamentares.AppBackend/` com um commit em seguida.

**Revisão de 2026-12-08: o `AppBackend` fica no Git.** O commit `d033b1f` da integração Git do ws-dev,
que organizou o `workspace/` em pastas, levou junto `workspace/04-consumo/app-gastos-parlamentares.AppBackend/`
para `dev`, e de lá foi para `main` no release #23. O engenheiro decidiu manter o item. O ID do tenant já
estava no histórico público, e ele não é segredo. O item continua sem deploy: o `ci/deploy.py` não publica
o tipo `AppBackend`, e o app segue publicado só no ws-dev, pela CLI. Os motivos 1 e 3 acima continuam
valendo: o zip é artefato de build e não tem uso em prd. Na mesma data, a documentação passou a listar o
"Fabric app" na integração Git e nos deployment pipelines, e a página `source-control` documenta as APIs
de definição do tipo `AppBackend`. A CLI continua sem service principal (`evidencias/plataforma.md`).

## R5. Nomenclatura do item

**Decision**: regra `app-<case>-<assunto>`, item `app-gastos-parlamentares`, registrada em
`docs/padrao-nomenclatura.md`. A viabilidade mostrou o tipo `AppBackend` na Git integration, então o
`validate_names.py` ganha a regra para `AppBackend`. A User Data Function do conector
(`app_<projeto>_connector`) tem o nome gerado pela CLI e fica como exceção documentada. Regra,
exceção e caso de teste entraram na T006; a decisão de deixar o `AppBackend` fora do Git está
em R4.

**Rationale**: Princípio IV pede a regra de um tipo novo na feature que o cria. O par
`rpt-gastos-parlamentares` / `app-gastos-parlamentares` deixa claro que são duas versões do mesmo
consumo.

## R6. Identidade visual

**Decision**: tokens DataPin do relatório (`#C89B3C`, `#E6C76A`, `#1A1A1A`, `#595959`, `#8A6514`,
`#B88A2E`, `#F5F5F5`, cinzas, verde `#237A3B` e vermelho `#A8322A` das variações), Georgia nos
títulos, Montserrat com Segoe UI como reserva, logo `logo-datapin.png` do relatório e as seis
faixas do mapa de calor, aplicados no tema do template. As cores por valor (mapa de calor e cartão
de qualidade) vêm das medidas de cor do modelo, como no relatório.

**Rationale**: FR-005; diferença visual tem de vir da plataforma, não de escolhas de design
diferentes. Num app web as fontes da marca (Montserrat) podem ser carregadas de verdade, o que
entra na comparação de fidelidade visual.

## R7. Comparação: critérios e evidências

**Decision**: documento `specs/007-gastos-app/comparacao.md` com os critérios de
[contracts/comparacao.md](./contracts/comparacao.md), evidências em `specs/007-gastos-app/evidencias/`
(PDF do relatório pela exportação já usada na 006, capturas do app pelo Playwright, tempos
medidos, contagem de linhas de código e horas) e um resumo na ADR-007.

**Rationale**: US2 e SC-003/SC-006; as capturas precisam sobreviver ao fim do Trial. A exportação de
PNG do Power BI está desligada no tenant (lição da 006), por isso o relatório entra em PDF.

## R8. Prazos e capacidade

**Decision**: meta de entrega em 2026-12-14 (SC-004). Viabilidade em 2026-12-03, depois da conferência
da execução agendada de prd; páginas até 2026-12-09; comparação até 2026-12-11; PR até 2026-12-14.

**Rationale**: o Trial foi renovado em 2026-12-02 (26 dias, até ~2026-12-28); duas semanas de margem.
O Trial permite uma sessão Spark por vez, mas o app não usa Spark; consultas DAX e itens filhos
consomem CU do Trial, medido no Capacity Metrics se o app estiver instalado (senão, o critério
registra a ausência da medição).
