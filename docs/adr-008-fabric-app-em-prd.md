# ADR-008: Fabric App também em prd, publicado à mão sobre o modelo de prd

- **Status:** aceita
- **Data:** 2026-12-15
- **Revisa:** [ADR-007](adr-007-fabric-app-x-relatorio.md), decisão 1 (exceção ao Princípio III restrita ao ws-dev)

## Contexto

A ADR-007 deixou o app `app-gastos-parlamentares` só no ws-dev e listou três condições para ele ir a prd:
deploy por identidade de automação, consumo medido no Capacity Metrics e rótulos de sensibilidade e
auditoria confirmados. Em 2026-12-15 o engenheiro decidiu publicar o app em prd para que o case mostre as
duas formas de consumo lendo os mesmos dados de produção. Nesse dia, as condições estavam assim:

- **Consumo medido.** Pelo Capacity Metrics, na Trial e no ws-dev, uma sessão do app que abre Emendas,
  Calendário e Confiança no dado custou 72,5 CU(s): 56,2 em consultas ao `sm-gastos` e 16,3 na User Data
  Function do conector. Uma sessão do relatório com as mesmas páginas custou de 24 a 30 CU(s). Depois da
  primeira volta, o app não fez consulta nova, porque guarda as respostas na sessão. Só uma sessão do app
  foi medida.
- **Deploy automático ainda não dá.** O `fabric-cicd` 1.6.0 já publica `AppBackend` e `UserDataFunction`,
  mas o `frontend/static-app.zip` guardado em `workspace/` traz gravados o endereço do backend, os IDs do
  workspace e do item de dev e a chave publicável de dev. O backend de prd só ganha ID e chave depois de
  criado, e aí o frontend precisa ser compilado de novo com eles. Publicar o zip do Git em prd faria o app
  de prd chamar o backend de dev. A CLI `rayfin`, que faz esse ciclo, ainda roda só com login de usuário.
- **Rótulos e auditoria** do item seguem não conferidos.

## Decisão

1. **Exceção ao Princípio III estendida a prd.** O app é publicado em `ws-prd-dpacademy` à mão, com
   `npx rayfin up` e o login do engenheiro, pelo procedimento do
   [README do app](../apps/app-gastos-parlamentares/README.md#publicar-em-prd). Em prd, o conector
   `smgastos` aponta para o `sm-gastos` de prd.
2. **O repositório guarda a configuração de dev.** `apps/app-gastos-parlamentares/rayfin/rayfin.yml`
   continua apontando para o ws-dev. A troca para prd vale só durante a publicação e é desfeita em
   seguida. Os arquivos locais com chave (`rayfin/.env`, `.env.local`, `public/rayfin.config.json`,
   `rayfin/.deployments.json`) seguem fora do Git.
3. **O `deploy-prd` não publica o app.** `ci/deploy.py` não inclui `AppBackend` nem `UserDataFunction` no
   escopo, então o `unpublish_all_orphan_items` também não remove os itens do app em prd. Esses tipos não
   devem entrar no escopo enquanto o `static-app.zip` do Git estiver preso ao backend de dev.
4. **O relatório continua sendo o consumo principal.** O resto da ADR-007 vale: comparação, recomendação
   de uso e nenhum cálculo fora do modelo.

## Consequências

- Em prd, o app lê os mesmos dados do relatório (primeira publicação com "Dados de 15/12/2026"). O
  item `AppBackend` e a função `app_gastos_parlamentares_connector` foram criados no ws-prd, e a URL é
  `https://next-falls-01c21a7dc3-brazilsouth.webapp.fabricapps.net`.
- Toda mudança no app pede duas publicações manuais, primeiro dev e depois prd, cada uma com 2 a 6 minutos
  de `rayfin up`. Nada avisa quando prd fica para trás de `main`.
- Na primeira publicação, a CLI reaproveitou o `public/rayfin.config.json` de dev no site de prd. O
  código não lê esse arquivo, mas ele foi tirado e o app republicado. O procedimento já manda tirá-lo
  antes.
- Por sessão, o app gasta cerca de três vezes a capacidade do relatório. Numa F2, isso dá umas 8 sessões
  do app a cada 5 minutos, contra umas 20 do relatório.
- Revisar esta ADR quando a CLI aceitar service principal, ou quando o build do frontend puder receber o
  endereço do backend na hora do deploy. Aí o app pode entrar no `deploy-prd`.

## Alternativas consideradas

- **Feature de CI do app (criar o backend, compilar com o ID e a chave de prd e publicar com a service
  principal):** segue o Princípio III, mas a documentação não diz se a service principal cria o backend e
  a função do conector. Fica para quando a CLI ou a API oferecerem isso.
- **Publicar o `AppBackend` do Git com o `fabric-cicd`:** o app de prd chamaria o backend de dev.
- **Manter o app só em dev:** é o estado da ADR-007; o engenheiro preferiu o app com dados de produção.
