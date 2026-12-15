# dpacademy

Case de engenharia de dados de ponta a ponta no Microsoft Fabric, da ingestão ao relatório Power BI,
com versionamento no GitHub e CI/CD com GitHub Actions.

## Fontes de dados

Duas APIs públicas e gratuitas do governo brasileiro:

| Fonte | O que vem | Volume (2019–2026) | Acesso |
|---|---|---|---|
| [Dados Abertos da Câmara dos Deputados](https://dadosabertos.camara.leg.br/swagger/api.html) | deputados, partidos, legislaturas e despesas da cota parlamentar | 1,7 milhão de despesas, 1.161 deputados com despesa | sem chave; arquivo anual para o histórico e API para a carga diária |
| [Portal da Transparência](https://api.portaldatransparencia.gov.br/swagger-ui/index.html) | emendas parlamentares e cadastro dos fornecedores (sanções e vínculos com o governo federal) | 55 mil emendas, cerca de 68 mil CNPJs | chave gratuita via gov.br, guardada fora do Git ([ADR-003](docs/adr-003-segredo-api-em-lakehouse-files.md)) |

O primeiro case é **`gastos`**: quanto cada deputado gasta da cota parlamentar, com quais
fornecedores e quanto destina em emendas. As fontes só se cruzam na Gold.

## Arquitetura

| Camada | Responsabilidade | Itens no Fabric |
|---|---|---|
| Ingestão e Bronze | Resposta da fonte em Delta (JSON em `payload`), sem transformação, com colunas de auditoria e registro de cada lote em `ctl_ingestion_runs` | `bronze_camara`: `nb-util-010-bronze-camara-cliente`, `nb-util-020-bronze-camara-gravacao`, `nb-full-030-bronze-camara-cadastros`, `nb-incr-040-bronze-camara-despesas`, pipeline `pl-010-bronze-camara-gastos`. `bronze_transparencia`: `nb-util-010-bronze-transparencia-cliente`, `nb-util-020-bronze-transparencia-gravacao`, `nb-incr-030-bronze-transparencia-emendas`, `nb-incr-040-bronze-transparencia-fornecedores`, pipeline `pl-010-bronze-transparencia-gastos` |
| Silver | Tipagem, nomes em português, deduplicação por chave e carga incremental (`MERGE`), com verificações de qualidade registradas em `ctl_quality_checks`; despesas só pelo arquivo anual ([ADR-004](docs/adr-004-silver-despesas-arquivo-e-chave-hash.md)) | `silver_camara` (`legislaturas`, `partidos`, `deputados`, `despesas`): `nb-util-010-silver-camara-comum`, `nb-full-020-silver-camara-cadastros`, `nb-incr-030-silver-camara-despesas`. `silver_transparencia` (`emendas`, `pessoa_juridica`): `nb-util-010-silver-transparencia-comum`, `nb-incr-020-silver-transparencia-emendas`, `nb-incr-030-silver-transparencia-fornecedores` |
| Orquestração | Rotina diária às 04:00, só em produção: Bronze da Câmara, Bronze do Portal, Silver das duas fontes e Gold, em sequência | `pl-010-orq-gastos-diario` (os pipelines por fonte ficam sem agenda, para disparo manual) |
| Gold | Star schema do case, reconstruído a cada noite com verificações antes de gravar (unicidade, obrigatórias, integridade, conciliação com a Silver, privacidade); CPF de fornecedor mascarado ([ADR-005](docs/adr-005-gold-reconstruida-e-direct-lake.md)) | `gold_gastos`: `fat_despesas` (uma linha por despesa), `fat_emendas` (uma linha por emenda, tipo e localidade) e as dimensões `dim_data`, `dim_deputado`, `dim_partido`, `dim_uf`, `dim_tipo_despesa`, `dim_fornecedor`, `dim_autor_emenda`, `dim_tipo_emenda`, `dim_funcao`, `dim_localidade`; `nb-util-010-gold-gastos-comum`, `nb-full-020-gold-gastos-modelo` |
| Consumo | Modelo semântico Direct Lake sobre o SQL endpoint da Gold, com medidas de cota, emendas e qualidade e o deputado comum aos dois fatos. Relatório com identidade DataPin, cujo título de cada página é a conclusão e cujos números vêm todos de medidas. Uma capa leva a três seções, com navegação por botões: visão geral ("Emendas", o dinheiro mudou de rótulo depois do fim das emendas de relator; "Calendário", dezembro, eleição e pandemia no gasto da cota; "Variações", cada período contra o mesmo período do ano anterior; "Confiança no dado", localidade e fornecedores ainda sem resposta, e as verificações da última carga), por partido ("Quem gasta" e "Para onde vai") e por deputado ([ADR-006](docs/adr-006-relatorio-pbir-titulo-conclusao.md)). Fabric App com as páginas "Emendas", "Calendário" e "Confiança no dado" do relatório e a página "Brasil em maquete", só do app: as UFs em relevo 3D mês a mês, com altura pelo gasto da cota e cor pela variação contra o mesmo mês do ano anterior, e as três medidas da pasta "Página Maquete" ([spec](specs/008-gastos-maquete/spec.md)) | `sm-gastos`, `rpt-gastos-parlamentares`, `app-gastos-parlamentares` |

Bronze e Silver são organizadas por fonte e compartilhadas entre os cases. Cada case tem a sua
Gold, o seu modelo semântico e os seus relatórios. Especificações: ingestão em
[specs/003-gastos-bronze-ingestion](specs/003-gastos-bronze-ingestion/spec.md), Silver em
[specs/004-gastos-silver](specs/004-gastos-silver/spec.md), Gold e modelo semântico em
[specs/005-gastos-gold](specs/005-gastos-gold/spec.md), relatório em
[specs/006-gastos-relatorio](specs/006-gastos-relatorio/spec.md), Fabric App em
[specs/007-gastos-app](specs/007-gastos-app/spec.md) e maquete 3D em
[specs/008-gastos-maquete](specs/008-gastos-maquete/spec.md).

## Consumo: relatório e Fabric App

| | Relatório `rpt-gastos-parlamentares` | Fabric App `app-gastos-parlamentares` |
|---|---|---|
| Onde | `ws-dev-dpacademy` e `ws-prd-dpacademy` | `ws-dev-dpacademy` e `ws-prd-dpacademy` |
| Como publica | Git integration em dev; `deploy-prd` a cada merge em `main` | À mão, com `npx rayfin up` e login interativo, em dev e em prd (exceção ao Princípio III) |
| Código | PBIR em `workspace/04-consumo/`, gerado por [`tools/relatorio/`](tools/relatorio/README.md) | React e TypeScript em [`apps/app-gastos-parlamentares/`](apps/app-gastos-parlamentares/) |
| Páginas | Capa, visão geral, por partido e por deputado | Emendas, Calendário e Confiança no dado (as mesmas do relatório) e Brasil em maquete |
| Dados | Medidas do `sm-gastos` | Consultas DAX às mesmas medidas, com a permissão de quem abre o app |

O app existe para comparar as duas formas de consumo sobre o mesmo modelo. Nas três páginas
equivalentes, ele empatou nos números (zero divergências), na aparência, no desempenho e na
acessibilidade. O relatório ganhou em interatividade, CI/CD, consumo de capacidade, governança e
manutenção, e por isso continua sendo o consumo principal. O app fica para experiências que os visuais do Power BI não
fazem, como a maquete 3D. Desde 2026-12-15 ele também roda em prd, sobre o `sm-gastos` de prd, mas
publicado à mão: o build do frontend fica preso ao backend do workspace onde foi publicado, e a CLI não
aceita service principal. Por sessão, o app gastou cerca de três vezes a capacidade do relatório
(72,5 contra 24 a 30 CU(s) no Capacity Metrics). Detalhes em
[specs/007-gastos-app/comparacao.md](specs/007-gastos-app/comparacao.md),
[ADR-007](docs/adr-007-fabric-app-x-relatorio.md) e [ADR-008](docs/adr-008-fabric-app-em-prd.md).

## Ambientes e branches

| Branch | Workspace | Como recebe mudanças |
|---|---|---|
| `dev` | `ws-dev-dpacademy` | Git integration do Fabric, pasta `workspace/` |
| `main` | `ws-prd-dpacademy` | Publicado pelo pipeline `deploy-prd`; sem Git integration |

## Fluxo de CI/CD

1. Desenvolver no `ws-dev-dpacademy` e fazer commit pelo controle de código do Fabric em `dev`.
2. Abrir um pull request de `dev` para `main`. O workflow `pr-validation` confere os nomes, roda
   os testes e procura segredos em todo o histórico. Qualquer falha bloqueia o PR.
3. Concluir o PR (squash). O ruleset de `main` bloqueia push direto, inclusive de administradores.
4. O workflow `deploy-prd` publica em `ws-prd-dpacademy` com o `fabric-cicd`. Ele troca os IDs de ambiente,
   remove itens órfãos e aplica os agendamentos de `ci/schedules.json`.

Decisões e riscos: [docs/adr-002-cicd-fabric-cicd.md](docs/adr-002-cicd-fabric-cicd.md).

## Convenção de nomes

O padrão completo, com exemplos por tipo de item e camada, está em
[docs/padrao-nomenclatura.md](docs/padrao-nomenclatura.md). Para validar localmente:

```powershell
python ci/validate_names.py workspace/
python -m pytest tests/unit -q
```

## Estrutura do repositório

```
dpacademy/
├── workspace/        # itens do Fabric, gravados pela Git integration (não editar à mão)
├── apps/             # código-fonte do Fabric App (publicado só no ws-dev)
├── tools/            # gerador do relatório e scripts de publicação e conferência no ws-dev
├── .github/          # workflows pr-validation e deploy-prd, template de PR
├── ci/               # validador de nomes, deploy e configuração por ambiente
├── tests/            # testes unitários (pytest)
├── docs/             # padrão de nomenclatura e decisões de arquitetura
├── specs/            # especificações do Spec Kit, uma pasta por feature
├── backlog/          # backlog para importar como Issues do GitHub
└── README.md
```
