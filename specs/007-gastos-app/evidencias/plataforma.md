# Critérios de plataforma (T026): 6, 7, 10, 11 e 12

Documentação do Microsoft Learn lida em **2026-12-08**. A data entre parênteses é a da última atualização
da página. Do lado do relatório, a referência é o que o projeto já usa desde a 006 (integração Git no
ws-dev, `fabric-cicd` no `deploy-prd`, service principal `sp-dpacademy-cicd`).

Fontes do app:
[overview](https://learn.microsoft.com/en-us/fabric/apps/overview) (2026-12-08) ·
[licensing](https://learn.microsoft.com/en-us/fabric/apps/licensing) (2026-11-17) ·
[pricing](https://learn.microsoft.com/en-us/fabric/apps/pricing) (2026-11-17) ·
[share-app](https://learn.microsoft.com/en-us/fabric/apps/share-app) (2026-12-08) ·
[cli-reference](https://learn.microsoft.com/en-us/fabric/apps/cli-reference) (2026-11-11) ·
[hosting](https://learn.microsoft.com/en-us/fabric/apps/hosting) (2026-11-17) ·
[connectors](https://learn.microsoft.com/en-us/fabric/apps/connectors) (2026-11-17) ·
[source-control](https://learn.microsoft.com/en-us/fabric/apps/source-control) (2026-11-17) ·
[Git integration](https://learn.microsoft.com/en-us/fabric/cicd/git-integration/intro-to-git-integration) (2026-11-24) ·
[deployment pipelines](https://learn.microsoft.com/en-us/fabric/cicd/deployment-pipelines/intro-to-deployment-pipelines) (2026-11-24).

**O que mudou desde a pesquisa de 2026-12-02 (research R4).** Naquela data, nenhuma página citava
integração Git, deployment pipelines ou API do item. Agora a página de integração Git e a de
deployment pipelines listam "Fabric Apps items: Fabric app", sem marca de preview, e também as User Data
Functions. A página `source-control` documenta o tipo `AppBackend` e as APIs Get/Create/Update Item
Definition. A CLI continua sem service principal.

## 6. Versionamento e CI/CD

| Aspecto | Relatório (`rpt` + `sm-gastos`) | App (`AppBackend` + UDF) |
|---|---|---|
| Integração Git | Sim, em `workspace/04-consumo/` | Sim, segundo o Learn. No ws-dev, o item entrou no Git em `d033b1f` (2026-12-08) e o engenheiro decidiu mantê-lo. A UDF do conector não aparece no status da integração Git do ws-dev (visto em 2026-12-03) |
| Código-fonte revisável | Definição PBIR/TMDL legível; gerador em `tools/relatorio/` | Código React/TypeScript em `apps/app-gastos-parlamentares/`. O item no Git guarda só o build (`frontend/static-app.zip`), que não dá para revisar no diff |
| Deploy para prd | Automático: `deploy-prd` com `fabric-cicd` 1.4.0 a cada merge em `main` | Não automatizado. O `fabric-cicd` não cita o tipo `AppBackend`, e o `ci/deploy.py` não o publica. Os deployment pipelines do Fabric aceitam o item, mas o projeto não os usa (ADR-002) |
| Identidade de automação | Service principal no GitHub Actions | A CLI não aceita service principal: `--service-principal` "is listed in help but isn't currently supported" ([cli-reference]). `rayfin up` exige login interativo |
| Testes no PR | `test_relatorio_gastos.py` (páginas, textos, byPath) | `test_app_gastos.py` (contrato das consultas), job `app` (tipos e build), vitest local |

**Veredito: relatório melhor.** O app já tem lugar no Git e nos deployment pipelines do Fabric. Falta o
que o Princípio III exige: deploy reproduzível por identidade de automação a partir de `main`.

## 7. Publicação e compartilhamento

| Aspecto | Relatório | App |
|---|---|---|
| Publicar | Merge em `main` (prd), ou integração Git e gerador (dev) | `npx rayfin up --workspace-id … --item-name …` com login interativo; cerca de 2 a 4,5 min por publicação (quickstart da 008: 209 a 268 s) |
| Compartilhar | Papel no workspace, compartilhamento do item ou app da organização | Botão **Share** no item, com os papéis "Run and interact", "Edit" e "Reshare". "A URL doesn't grant access by itself" ([share-app]). Pode entrar em app da organização ([share-app]) |
| Licença do leitor | Free em capacidade F64+/Premium; Pro abaixo disso (o Trial libera) | "A Fabric (Free) license is sufficient" em capacidade suportada ([licensing]). Com conector delegado de modelo semântico, o leitor precisa do direito de leitura no Power BI ([licensing]) |
| Acesso anônimo | Não (Publish to web está fora do escopo) | Só para os arquivos estáticos (`assetAccess: public`, [hosting]). Os dados continuam exigindo login |
| URL | `app.powerbi.com/groups/…/reports/…` | Domínio próprio `*.webapp.fabricapps.net`, que mudou uma vez na 007, em 2026-12-06 (raven-heron → fond-wheat) |

**Veredito: empate, com ressalva.** Os dois compartilham com os papéis do Fabric e podem ir para o app da
organização. O app depende de login interativo e de um passo manual a cada publicação.

## 10. Governança e segurança

| Aspecto | Relatório | App |
|---|---|---|
| Autenticação do leitor | Entra ID | Fabric SSO (Entra ID), único provedor depois do deploy ([overview]) |
| Acesso aos dados | Permissão no modelo; RLS do modelo se houver | Conector de modelo semântico só delegado ([connectors]): cada leitor consulta com a própria permissão, e a RLS do modelo vale. O `@role` do app vale só para os dados do próprio app ([overview]) |
| Rótulos de sensibilidade | Sim, herdados do modelo | Não citados na documentação do app |
| Linhagem | Visão de linhagem do workspace (`sm-gastos` → `rpt`) | O compartilhamento lê a linhagem para oferecer os itens relacionados ([share-app]). Visão de linhagem do item não descrita |
| Auditoria | Log de atividades do Power BI e do Fabric | Não citada na documentação do app |
| Controle do administrador | Configurações de tenant do Power BI | Bloqueio temporário do app pelo administrador ([overview]); configurações de tenant de app público e de dados anônimos (research R3) |

**Veredito: relatório melhor.** Os dois respeitam a permissão do leitor no modelo. Para o app, a
documentação não fala de rótulos de sensibilidade nem de auditoria.

## 11. Custo e licenciamento

| Aspecto | Relatório | App |
|---|---|---|
| Capacidade | Qualquer workspace Pro; Direct Lake exige capacidade Fabric | "Fabric F SKU, trial, or Power BI Premium P SKU capacity with Fabric enabled" ([pricing]); há um caminho Pro sem capacidade, sem funções e sem o conector usado aqui ([licensing]) |
| O que consome CU | Consultas DAX do modelo | SQL Database, GraphQL, User Data Functions e OneLake ([pricing]). Este app usa só a UDF do conector e o OneLake (estáticos de cerca de 1 MB). As consultas DAX que a UDF dispara contam no modelo, como as do relatório |
| Licença do leitor | Free em F64+; Pro abaixo | Free em capacidade suportada; direito de leitura no Power BI para o conector delegado ([licensing]) |
| Depois do Trial | O `sm-gastos` em Direct Lake já exige capacidade Fabric | "continued use after the trial requires assigning the workspace to paid capacity" ([pricing]) |

**Veredito: empate.** Os dois dependem da mesma capacidade, porque o modelo é Direct Lake. O app soma a
UDF e o armazenamento, mas o volume é pequeno. O consumo medido ficou sem número (ver `capacidade.md`).

## 12. Manutenção

| Aspecto | Relatório | App |
|---|---|---|
| Medida nova | Muda o TMDL; a medida aparece no campo do visual | Muda o TMDL, mais a consulta em `src/consultas/`, o teste de contrato e, às vezes, o componente |
| Página nova | Gerador (`gerar_pbir.py`) + `SECOES` + teste `PAGINAS` | Componente React, consultas, rota, aba e testes |
| Dependências | Formato PBIR (versão 4.0) e `fabric-cicd` fixado | npm: React 19, Vite, `three`, os visuais da Microsoft (5.4.0, com um conflito de versões resolvido na 007, T010) e a CLI `rayfin` (2.0/2.1). "Commands and flags can vary by CLI version" ([cli-reference]); os padrões dos conectores mudam entre versões sem migrar as declarações antigas ([connectors]) |
| Ambiente de build | Nenhum (o serviço renderiza) | Node 24; `npm ci` de cerca de 10 min nesta máquina; vitest com tempos esgotados sob carga (008) |
| Status do produto | GA | As páginas do app não marcam preview; a plataforma é recente (CLI de novembro de 2026) |

**Veredito: relatório melhor.** O app dá controle total da experiência, mas cada mudança passa por código,
testes e build, e a pilha de dependências é bem maior.

[overview]: https://learn.microsoft.com/en-us/fabric/apps/overview
[licensing]: https://learn.microsoft.com/en-us/fabric/apps/licensing
[pricing]: https://learn.microsoft.com/en-us/fabric/apps/pricing
[share-app]: https://learn.microsoft.com/en-us/fabric/apps/share-app
[cli-reference]: https://learn.microsoft.com/en-us/fabric/apps/cli-reference
[hosting]: https://learn.microsoft.com/en-us/fabric/apps/hosting
[connectors]: https://learn.microsoft.com/en-us/fabric/apps/connectors
