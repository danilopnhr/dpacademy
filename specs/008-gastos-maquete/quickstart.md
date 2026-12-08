# Quickstart: validar a página "Brasil em maquete"

Roteiro para provar que a feature funciona de ponta a ponta. Contratos:
[app-maquete.md](contracts/app-maquete.md) e
[sm-gastos-medidas-maquete.md](contracts/sm-gastos-medidas-maquete.md). Modelo de dados:
[data-model.md](data-model.md).

## Pré-requisitos

- O que a 007 já exige (quickstart da 007, "Pré-requisitos"): Node 24, Admin no `ws-dev-dpacademy`,
  `npx rayfin login` feito e o `sm-gastos` de dev enquadrado.
- Contexto do az do projeto: `$env:AZURE_CONFIG_DIR = "$HOME/.azure-dpacademy"` e
  `$env:FABRIC_TENANT_ID` definido, para os scripts de `tools/`.
- Branch `008-gastos-maquete` criada a partir de `dev`, com o app da 007 já integrado.

## §1 Medidas novas no modelo

1. Publicar o rascunho TMDL com as três medidas: `./tools/relatorio/publicar_sm.ps1 -Pasta <rascunho>`.
   Esperado: `updateDefinition: ok` e `refresh: Completed`.
2. Fazer o commit pela Git integration do ws-dev e trazer `workspace/` para a branch.
3. `python -m pytest -q tests/unit/test_relatorio_gastos.py tests/unit/test_app_gastos.py`.
   Esperado: verde. As medidas existem no TMDL e o relatório não mudou.
4. Conferir no modelo, para o Brasil em out/26 (dados de 02/12/2026): `[Gasto acumulado no ano]`
   ≈ R$ 156,3 mi, `[Acumulado no ano até o mês, variação]` ≈ −23,4% e `[Gasto sem UF]` ≈ R$ 67,3 mil.
   Com dados mais novos, os valores mudam. O que vale é a medida dar o mesmo número que a consulta
   direta (§3).

## §2 Viabilidade do 3D no Fabric App (antes das US2 e US3)

1. Com só a aba e a maquete estática da US1: `npm run build` e `npx rayfin up --item-name app-gastos-parlamentares`.
2. Abrir o app publicado no ws-dev, ir para `#maquete` e conferir que a maquete aparece e gira.
   No console do navegador, nenhum erro de CSP nem de WebGL.
3. Registrar o resultado (navegador, tempo de carga, capturas) na seção Registro, abaixo. Se o
   3D for bloqueado, parar e registrar o bloqueio com evidência antes de seguir.

## §3 Paridade dos números (SC-001)

1. `./tools/app/conferir_paridade.ps1 -Pagina maquete`, que grava
   `specs/008-gastos-maquete/evidencias/paridade-maquete.json` com as quatro consultas.
2. No app publicado, conferir contra o arquivo:
   - a dica de cinco UFs (SP, BA, RR, DF, RS) no último mês completo: gasto, deputados, gasto por
     deputado e variação;
   - os cinco cartões em três meses (último mês completo, dez/2022 e mar/2020), sem região e com
     "Nordeste";
   - o ranking de um desses meses.
3. Esperado: zero divergência. Registrar a conferência em `evidencias/paridade-maquete.md`.

## §4 Comportamento (US1 a US3)

| Ação | Esperado |
|---|---|
| Abrir `#maquete` | último mês completo; a nota explica o mês corrente fora; quatro rótulos |
| Trocar para "Por deputado" | alturas e ranking mudam; DF e as UFs pequenas sobem |
| Mês de 2019 | blocos na cor "sem comparação"; dica com "–" na variação |
| Play | volta a jan/2019, avança e para no último mês; notas em mar/20, out/22, out/26 e nos dezembros |
| Arrastar o deslizante durante o play | pausa e vai ao mês |
| Clicar em BA (maquete ou ranking) | série da Bahia; novo clique volta ao total |
| Clicar em "Nordeste" | outras UFs apagadas; cartões, ranking e série do Nordeste |
| Clicar numa coluna da série | maquete, cartões e ranking vão ao mês |
| Ativar "reduzir movimento" no sistema | sem rotação, sem partículas, troca de mês sem animação |
| Navegador com WebGL desligado | aviso no lugar da maquete; o resto funciona |
| Só teclado | Tab passa por play, deslizante, seletores, ranking e regiões; Enter seleciona |

## §5 Desempenho (SC-002, SC-003)

- Cinco aberturas de `#maquete` com o cache limpo: mediana até o último elemento preenchido de no
  máximo 5 s, registrada em `evidencias/desempenho.md`.
- Trocar de mês com o deslizante: nenhuma consulta nova na aba de rede, atualização sem espera
  perceptível.

## §6 Evidências para o portfólio (SC-006)

- Captura da página no último mês completo: `evidencias/app-maquete.png`.
- Vídeo curto (até 30 s) do play de jan/2019 ao último mês: `evidencias/app-maquete.mp4` ou `.gif`.
- `python -m pytest -q tests/unit`, `python ci/validate_names.py workspace/` e `npm run build` verdes.

## Registro

| Data | Passo | Resultado |
|---|---|---|
| 2026-12-07 | §1.1 medidas no ws-dev | `publicar_sm.ps1`: `updateDefinition: ok`, `refresh: Completed`. `executeQueries`, Brasil em out/26: `[Gasto acumulado no ano]` R$ 156.319.677, `[Acumulado no ano até o mês, variação]` −23,4%, `[Gasto sem UF]` R$ 67.257. Em mar/2019 a variação vem em branco. |
| 2026-12-08 | T005 commit no ws-dev | `d033b1f`: as três medidas e a reorganização do `workspace/` em pastas (`00-orquestracao` a `04-consumo`), mas também 9 medidas de cor de volta à paleta anterior ao tema Dark Premium, porque o rascunho da T004 saiu da branch sem os commits de tema. `publicar_sm.ps1` com as cores restauradas: `updateDefinition` devolve `InternalServerError` mesmo com o modelo sem mudança e com o item na raiz (requestIds `a1cd075c…`, `ae7b9cf4…`, `66bde8ea…`, `9f18b6df…`). Cores corrigidas à mão no portal: `ecf530f`. Diff de `sm-gastos` contra `04b0e2f`: as três medidas, mais `compatibilityLevel` 1604→1606 e `lineageTag` em 17 medidas, gravados pelo portal. `origin/dev` integrado à branch; `pytest tests/unit`: 208 passed; `validate_names`: 27 itens, 0 violações. |
| 2026-12-08 | §2 viabilidade do 3D (T015) | `npm run lint` e `npm run build` verdes; vitest com três tempos esgotados sob carga, verdes em série (59 testes nos 4 arquivos). `npx rayfin up --item-name app-gastos-parlamentares`: todos os componentes `success`, 268 s. `#maquete` no app publicado no ws-dev, no Chrome (conferido pelo engenheiro): a maquete aparece, gira e mostra a dica; console sem erro de CSP nem de WebGL. Versão do navegador, tempo de carga e captura não registrados; a captura entra na T028. |
| 2026-12-08 | §3 paridade da dica (T016) | `conferir_paridade.ps1 -Pagina maquete`: quatro consultas, dados de 02/12/2026, em `evidencias/paridade-maquete.json`. Dica de SP, BA, RR, DF e RS em out/26 e jun/2019 igual ao modelo nas duas métricas; variação "–" em 2019. Detalhe em `evidencias/paridade-maquete.md`. |
| 2026-12-08 | §4 US2 no app publicado (T020) | Sem republicar: o app publicado na T015 já tinha todo o código da US2 (`3b1ea30`), e o app não mudou depois disso. Conferido pelo engenheiro no Chrome, em `#maquete`: o play volta a jan/2019, avança a cada 650 ms e para em out/26; transição suave, partículas e rotação lenta até o primeiro arrasto; notas em mar/20, out/22, out/26 e em todos os dezembros, e só nesses meses; arrastar o deslizante durante o play pausa e vai ao mês; 2019 na cor "sem comparação" com "–" na dica; com "Efeitos de animação" desligado no Windows, sem rotação, sem partículas e troca de mês sem animação. |
| 2026-12-08 | §3 paridade completa (T025) | `conferir_paridade.ps1 -Pagina maquete` de novo, dados de 02/12/2026. Cinco cartões em out/26, dez/22 e mar/20, para o Brasil e o Nordeste; ranking de dez/22; série de BA em jan/19, mar/20, dez/22 e out/26: tudo igual ao modelo no app publicado, zero divergência (SC-001). Detalhe em `evidencias/paridade-maquete.md`. |
| 2026-12-08 | Validação final (T030) | `pytest tests/unit`: 208 passed; `validate_names workspace/`: 27 itens, 0 violações; `npm run lint` e `npm run build`: verdes. `git status`: `.env`, `.env.local`, `node_modules`, `dist` e caches só como ignorados; o rascunho TMDL ficou no scratchpad, fora do repositório. Único arquivo não versionado: `.design system/DANPNHR_Design_System_Brand_Book.md`, fora da 008. |
| 2026-12-08 | §4 acessibilidade (T026) | Contraste calculado nos tokens: Ember em texto de 12 px no grafite com 4,3:1; corrigido em `007e03a` (alta em gelo nos textos pequenos; eixo da série em prata e colunas passadas em aço) e app republicado com `rayfin up` (209 s). Lint e build verdes; vitest com 222 testes verdes e 2 do template (`semantic-model-query`, `validate-visual`) com tempo esgotado, falhando igual sem a mudança, com a CPU em 86%. Conferido pelo engenheiro: só teclado, Narrador com a animação parada, reduzir movimento e Edge sem WebGL. Detalhe em `evidencias/acessibilidade.md`. |
| 2026-12-08 | §5 desempenho (T027) | SC-003 atingida: troca de mês sem requisição nova. SC-002 não atingida por pouco: mediana de 5,65 s; com as consultas em paralelo com o pedaço da maquete (`0ae6bbb`, republicado com `rayfin up`), 5,21 a 5,36 s, contra 5 s. O tempo restante vem antes de o app pedir dados: HTML 1,7 s, bundle principal 2,0 s e login. Diminuir o bundle fica como pendência para outra feature. Detalhe em `evidencias/desempenho.md`. |
| 2026-12-08 | §6 evidências (T028) | `evidencias/app-maquete.png`: página em out/26, dica de BA aberta. `evidencias/app-maquete.mp4`: gravação de tela do play, 1280×720, 29,2 s, sem áudio. A gravação original tinha 31,5 s e terminava com a dica do gravador ("Interromper gravação"): cortada logo depois de out/26 e acelerada 5% (ffmpeg, `setpts=PTS*29.5/31`). Limitações: o vídeo começa em fev/2019, porque o play já estava rodando quando a gravação começou; a captura é das 15:39, anterior a `5fd124b`, e ainda mostra o rótulo de MG encoberto pelo de BA. Refazer as duas no app publicado se a evidência for para o portfólio. |
