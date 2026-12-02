# ADR-003: chave do Portal da Transparência num arquivo da área Files do lakehouse

- **Status:** aceita
- **Data:** 2026-11-12
- **Feature:** [003-gastos-bronze-ingestion](../specs/003-gastos-bronze-ingestion/spec.md)
  (research R5)

## Contexto

A API do Portal da Transparência exige uma chave, gratuita e pessoal, no header
`chave-api-dados`. A constituição proíbe a chave no repositório, em notebooks, em pipelines e em
logs (Princípio VI), e o projeto não pode usar recursos pagos (Princípio VII). A API da Câmara
dos Deputados não exige chave.

## Decisão

A chave fica num arquivo texto, só com o valor e sem quebra de linha, em:

```text
bronze_transparencia/Files/_secrets/transparencia_api_key
```

- O notebook cliente lê o arquivo em tempo de execução
  (`/lakehouse/default/Files/_secrets/transparencia_api_key`).
- O valor nunca é impresso, nunca vai para `ctl_ingestion_runs`, e as mensagens de erro são
  sanitizadas.
- O arquivo é enviado à mão, uma vez em `ws-dev-dpacademy` e uma vez em `ws-prd-dpacademy`.
  Arquivos da área Files são dados, não itens: não passam pela Git integration nem pelo
  `fabric-cicd`.
- O `pr-validation` procura o valor exato da chave em todo o histórico do Git usando o secret
  `TRANSPARENCIA_API_KEY` do repositório, além do `gitleaks` e do secret scanning do GitHub.

## Alternativas rejeitadas

- **Azure Key Vault** com `notebookutils.credentials.getSecret`: exige assinatura Azure, e o
  tenant roda sem assinatura.
- **Variable Library do Fabric:** é sincronizada com o Git, então o valor iria para o
  repositório público.
- **Header na Copy activity do pipeline:** fica em texto na definição do pipeline, que vai para
  o Git.

## Consequências

- **Risco aceito:** qualquer membro do workspace com acesso ao lakehouse consegue ler o arquivo.
  É aceitável num tenant pessoal com um único usuário.
- **Troca da chave:** gerar outra no Portal, sobrescrever o arquivo nos dois workspaces e
  atualizar o secret `TRANSPARENCIA_API_KEY` do GitHub.
- **Migração futura:** se houver Key Vault, troca-se só a leitura da chave no
  `nb-util-010-bronze-transparencia-cliente`.

## Extensão (2026-12-02): credencial da service principal para o refresh do modelo

O mesmo padrão guarda a credencial que o notebook da Gold usa para pedir o refresh do `sm-gastos`
como a service principal `sp-dpacademy-cicd` no agendamento de produção
([research R13 da feature 006](../specs/006-gastos-relatorio/research.md)):

```text
gold_gastos/Files/_secrets/sp_reenquadramento.json   {"tenant_id", "client_id", "client_secret"}
```

- Só existe em `ws-prd-dpacademy`; em dev o notebook roda como usuário e não precisa dela.
- O segredo nunca é impresso nem vai para `ctl_quality_checks`; o detalhe registra só qual
  identidade foi usada.
- O arquivo usa um segredo próprio da service principal no Entra ID, `fabric-reenquadramento-prd`
  (expira em 2028-12-01), separado do `github-deploy-prd` que o GitHub usa para o deploy.
- **Troca do segredo:** gerar outro segredo no app `sp-dpacademy-cicd`, sobrescrever o arquivo no
  lakehouse `gold_gastos` de produção e apagar o segredo antigo. O secret `SP_CLIENT_SECRET` do
  GitHub não muda.

