# Feature Specification: Página "Brasil em maquete" no `app-gastos-parlamentares`

**Feature Branch**: `008-gastos-maquete`

**Created**: 2026-12-07

**Status**: Implemented

**Input**: User description: "Nova página 'Brasil em maquete' no Fabric App app-gastos-parlamentares:
visualização 3D das UFs em relevo, altura = gasto da cota no mês (alternável entre gasto total e
gasto por deputado), cor = variação contra o mesmo mês do ano anterior (cinza queda, vermelho alta,
tema DANPNHR), play/slider mês a mês de jan/2019 ao último mês completo, partículas proporcionais ao
gasto, notas de eventos (pandemia mar/2020, eleições, dezembros), hover com detalhes, clique numa UF
troca a série mensal para a UF, clique em região filtra; cartões de apoio (gasto no mês, variação,
deputados com despesa, gasto por deputado, acumulado no ano), ranking das 10 UFs, barras por região
e série mensal clicável. Todos os números vêm de medidas do sm-gastos (nenhuma regra recalculada no
app; criar medidas novas se faltar, ex. variação nacional/regional e acumulado), sem projetar colunas
de Deputado (FR-010 da 007), despesas sem UF fora do mapa com aviso, mês corrente incompleto excluído
com aviso. Malha das UFs do IBGE (domínio público) versionada no app. Base: protótipo validado em
2026-12-07 com dados reais do sm-gastos de dev."

## Contexto

A feature 007 levou três páginas do relatório `rpt-gastos-parlamentares` para o Fabric App, com os
mesmos números, para comparar as duas plataformas. Esta feature acrescenta ao app uma página que o
relatório não tem: uma maquete 3D do Brasil em que o gasto da cota de cada UF cresce mês a mês.
A página mostra o que um app com código próprio permite além dos visuais nativos do Power BI e vira
uma peça de portfólio, sem abrir mão das regras do case: todos os números vêm de medidas do
`sm-gastos` e nenhum deputado é exposto.

Em 2026-12-07 um protótipo em HTML, fora do repositório, foi montado com dados reais do `sm-gastos`
de dev (27 UFs × 94 meses, de jan/2019 a out/2026) e aprovado como base desta página.

## User Scenarios & Testing *(mandatory)*

Dois atores, os mesmos da 007. O **leitor do portfólio** abre a página e entende, sem explicação
extra, onde e quando o gasto da cota sobe ou cai. O **engenheiro de dados** quer mostrar uma
visualização que o relatório não oferece sem quebrar as regras de fidelidade dos números e de
privacidade.

### User Story 1 - Maquete do mês com a variação de cada UF (Priority: P1)

O leitor abre a aba "Brasil em maquete" e vê o mapa do Brasil em relevo, com cada UF como um
bloco. A altura mostra o gasto líquido da cota no último mês completo, e a cor mostra a variação
contra o mesmo mês do ano anterior (cinza para queda, vermelho para alta, bloco apagado quando não
há mês de comparação). Ele pode girar e aproximar a maquete, e ao passar o ponteiro sobre uma UF vê
o nome, a região, o gasto, os deputados com despesa, o gasto por deputado e a variação. Os rótulos
das quatro UFs de maior gasto ficam sobre os blocos. Um seletor troca a altura entre "Gasto total"
e "Por deputado".

**Why this priority**: é a visualização que justifica a feature. Sozinha já mostra a diferença
entre o app e o relatório e permite conferir os números de cada UF.

**Independent Test**: com a página publicada no ws-dev, conferir o gasto, os deputados e a
variação de cinco UFs no último mês completo contra uma consulta DAX direta ao `sm-gastos` com as
mesmas medidas.

**Acceptance Scenarios**:

1. **Given** a página aberta, **When** o leitor passa o ponteiro sobre uma UF, **Then** a dica
   mostra gasto, deputados com despesa, gasto por deputado e variação iguais aos da consulta direta
   ao modelo para aquela UF e mês.
2. **Given** a altura em "Gasto total", **When** o leitor escolhe "Por deputado", **Then** os
   blocos mudam de altura para o gasto por deputado e o ranking passa a ordenar pela mesma métrica.
3. **Given** uma UF sem gasto no mesmo mês do ano anterior (todo o ano de 2019), **When** o mês é
   exibido, **Then** o bloco aparece na cor neutra de "sem comparação" e a dica mostra a variação
   como indisponível, não como zero.
4. **Given** despesas sem UF no modelo ("Não informado"), **When** a página é exibida, **Then** elas
   não aparecem no mapa, e uma nota diz quanto ficou de fora.

---

### User Story 2 - Linha do tempo com play (Priority: P1)

O leitor aperta o play e vê a maquete percorrer os meses de jan/2019 até o último mês completo:
os blocos crescem e mudam de cor de forma suave, as partículas que sobem de cada UF acompanham o
gasto do mês e, nos meses marcados, aparece uma nota curta do evento (pandemia em mar/2020, eleições
de out/2022 e out/2026, e cada dezembro, quando o saldo da cota não passa para o ano seguinte). Um
controle deslizante leva a qualquer mês e pausa a animação.

**Why this priority**: o tempo é o que a maquete mostra melhor que um mapa estático. Sem a linha do
tempo, a página é só um mapa de um mês.

**Independent Test**: reproduzir a linha do tempo inteira e conferir que ela começa em jan/2019,
para no último mês completo, mostra as notas nos meses certos e que o deslizante leva a qualquer mês.

**Acceptance Scenarios**:

1. **Given** a página aberta no último mês completo, **When** o leitor aperta o play, **Then** a
   animação volta a jan/2019 e avança um mês por vez até o último mês completo, onde para sozinha.
2. **Given** o mês corrente incompleto (notas ainda chegando), **When** a linha do tempo é montada,
   **Then** esse mês fica fora dela, e uma nota explica o motivo.
3. **Given** mar/2020, out/2022 ou um dezembro, **When** a animação passa pelo mês, **Then** a nota
   do evento aparece e some no mês seguinte.
4. **Given** o leitor que pediu ao sistema menos movimento, **When** ele abre a página, **Then** a
   maquete não gira sozinha, as partículas ficam desligadas e as mudanças de mês acontecem sem
   animação.

---

### User Story 3 - Números de apoio, ranking, regiões e série (Priority: P2)

Em volta da maquete, o leitor vê cinco cartões do mês escolhido (gasto no mês, variação contra o
mesmo mês do ano anterior, deputados com despesa, gasto por deputado e acumulado no ano com a
variação contra o mesmo período do ano anterior), o ranking das 10 UFs, as barras por região com a
cor da variação e a série mensal do gasto, com o mês atual destacado e marcas nos meses de evento.
Clicar numa UF (na maquete ou no ranking) troca a série para aquela UF; clicar numa região (nas
barras ou no seletor) filtra a maquete, os cartões e o ranking. Clicar numa coluna da série leva a
maquete àquele mês.

**Why this priority**: dá os números exatos que a maquete só sugere e liga as partes da página, mas
a maquete com a linha do tempo já se sustenta sem ela.

**Independent Test**: para um mês e uma região, conferir os cinco cartões, o ranking e as barras
contra consultas DAX diretas ao `sm-gastos`; clicar numa UF e conferir a série dela.

**Acceptance Scenarios**:

1. **Given** o mês out/2025 e nenhuma região, **When** o leitor vê os cartões, **Then** os cinco
   números são iguais aos das medidas do modelo para o Brasil naquele mês.
2. **Given** a região "Nordeste" escolhida, **When** a página se atualiza, **Then** as UFs de fora
   ficam apagadas na maquete, e os cartões e o ranking mostram só o Nordeste.
3. **Given** a UF "BA" clicada, **When** a série se atualiza, **Then** o título passa a nomear a
   Bahia e as colunas mostram o gasto mensal da UF; um novo clique na mesma UF volta ao total.
4. **Given** uma coluna da série clicada, **When** a maquete se atualiza, **Then** o deslizante, os
   cartões, o ranking e as barras passam para aquele mês.

---

### Edge Cases

- **Sem suporte a 3D no navegador** (sem WebGL ou com ele desligado): a área da maquete mostra um
  aviso, e os cartões, o ranking, as regiões e a série continuam funcionando.
- **Consulta com erro ou acesso negado**: a página mostra o estado de erro ou de acesso negado do
  app, como nas outras páginas. Uma consulta que falha não esconde as partes que carregaram.
- **Variação indisponível** (sem mês de comparação ou gasto zero no ano anterior): cor neutra e
  "–" no lugar do número, nunca 0%.
- **Mês corrente incompleto**: fora da linha do tempo, com nota. O critério de "último mês
  completo" vem do modelo, não de uma data fixa no app.
- **UF sem despesa num mês**: bloco na altura mínima, sem partículas, com gasto zero na dica.
- **Rótulos sobrepostos** quando UFs vizinhas estão entre as maiores: os rótulos podem se cobrir em
  alguns ângulos; a dica e o ranking continuam dando o número.
- **Fim do Trial (~2026-12-28)**: a página deixa de funcionar com o resto do app. Uma captura e um
  vídeo curto da linha do tempo ficam no repositório para o portfólio.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app MUST ganhar uma quarta aba, "Brasil em maquete", depois das três páginas da
  007, com cabeçalho, pílula da data dos dados e rodapé com a origem dos dados iguais aos das
  outras páginas.
- **FR-002**: A página MUST mostrar uma maquete 3D do Brasil com um bloco por UF (27), com a forma
  da malha oficial das UFs. A altura é proporcional ao valor do mês na métrica escolhida, numa
  escala fixa por métrica para todos os meses, para que o crescimento seja comparável ao longo do
  tempo.
- **FR-003**: A cor de cada bloco MUST representar a variação do gasto contra o mesmo mês do ano
  anterior numa escala contínua de cinza (queda) a vermelho (alta), com cor neutra própria para
  "sem comparação", e uma legenda na própria área da maquete.
- **FR-004**: O leitor MUST poder girar, aproximar e afastar a maquete; passar o ponteiro sobre uma
  UF mostra uma dica com nome, região, gasto, deputados com despesa, gasto por deputado e variação.
- **FR-005**: A página MUST ter play, pausa e um controle deslizante de mês, de jan/2019 ao último
  mês completo segundo o modelo, com transição suave entre meses.
- **FR-006**: A página MUST mostrar notas de evento nos meses de mar/2020, out/2022, out/2026 e em
  cada dezembro, e marcar esses meses na série mensal. Os textos das notas são fixos e ficam
  versionados.
- **FR-007**: A página MUST mostrar partículas que sobem de cada UF em quantidade proporcional ao
  gasto do mês, como elemento decorativo. Elas não substituem nenhum número.
- **FR-008**: A página MUST ter cinco cartões de apoio para o mês e o recorte escolhidos: gasto no
  mês, variação contra o mesmo mês do ano anterior, deputados com despesa, gasto por deputado e
  acumulado no ano com a variação contra o mesmo período do ano anterior.
- **FR-009**: A página MUST ter o ranking das 10 UFs na métrica escolhida, as barras por região com
  a cor da variação e a série mensal do gasto (Brasil, região ou UF escolhida) com o mês atual
  destacado.
- **FR-010**: Interações: clicar numa UF (maquete ou ranking) seleciona a UF e troca a série;
  clicar de novo desfaz. Clicar numa região (barras ou seletor) filtra maquete, cartões, ranking e
  série; clicar de novo desfaz. Clicar numa coluna da série leva ao mês dela.
- **FR-011**: Todo número exibido (gasto, deputados, gasto por deputado, variações, acumulado e o
  total sem UF) MUST vir de medidas do `sm-gastos`. O código do app só formata, escala e desenha.
  Diferente da 007, esta feature MAY criar medidas novas no `sm-gastos` quando uma medida existente
  não atender o recorte (por exemplo, variação por região ou acumulado no ano por mês); cada
  medida nova é registrada no contrato de medidas e entra no `sm-gastos` pelo fluxo normal do
  ws-dev, sem mudar medidas que o relatório usa.
- **FR-012**: As consultas da página MUST NOT projetar colunas de `Deputado` nem de `Fornecedor`
  (mesma regra de privacidade da 007, FR-010). O menor grão exibido é UF × mês.
- **FR-013**: Despesas sem UF MUST ficar fora do mapa, e a página MUST dizer quanto ficou de fora
  no período. O mês corrente incompleto MUST ficar fora da linha do tempo, com nota.
- **FR-014**: A malha das UFs MUST vir do IBGE (domínio público), simplificada e versionada no
  repositório junto do app, com a fonte citada no rodapé. A página não depende de serviço externo
  em tempo de execução para a malha.
- **FR-015**: A página MUST seguir o tema DANPNHR do app (fundo escuro, cantos de 20 px, vermelho
  como destaque, fontes do app) e o design system do portfólio.
- **FR-016**: Acessibilidade: play, deslizante, seletor de métrica, seletor de região, ranking e
  barras de região MUST ser operáveis por teclado; a maquete MUST ter texto alternativo que
  resuma o mês exibido (as três UFs de maior gasto e a variação do Brasil); o texto MUST ter
  contraste de pelo menos 4,5:1; a página MUST respeitar a preferência de menos movimento.
- **FR-017**: A página MUST ter estados de carregamento, erro, acesso negado e "sem suporte a 3D",
  sem que a falha de uma parte esconda as outras.
- **FR-018**: O teste de consultas do app (`tests/unit/test_app_gastos.py`) MUST cobrir as consultas
  novas: medidas e colunas existentes no modelo, sem colunas de `Deputado` e `Fornecedor`, nomes
  iguais aos do contrato do app.

### Key Entities

- **UF × mês**: o grão da página. Para cada UF e mês, o gasto líquido, os deputados com despesa,
  o gasto por deputado e a variação contra o mesmo mês do ano anterior, todos vindos de medidas.
- **Recorte agregado**: Brasil ou região, por mês. Os mesmos números da UF mais o acumulado no ano
  e a variação do acumulado.
- **Malha das UFs**: a forma de cada uma das 27 UFs, ligada à UF do modelo pela sigla.
- **Evento**: um mês marcado com um texto curto (pandemia, eleição, dezembro).
- **Último mês completo**: o mês final da linha do tempo, definido pelo modelo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos números conferidos (dica de cinco UFs, cinco cartões e ranking em três
  meses diferentes, com e sem filtro de região) são iguais aos das consultas diretas ao `sm-gastos`
  para a mesma data dos dados.
- **SC-002**: A página mostra a maquete e todos os números do último mês completo em até 5 s no
  ws-dev, do clique na aba até o último elemento preenchido, com o modelo enquadrado.
- **SC-003**: Depois de carregada, trocar de mês (play, deslizante ou clique na série) atualiza a
  maquete, os cartões e o ranking sem nova espera perceptível (menos de 0,3 s) e a animação roda
  sem travar num notebook comum.
- **SC-004**: Um leitor sem explicação prévia consegue, em menos de 1 minuto, dizer qual UF gastou
  mais no último mês completo e se o Brasil gastou mais ou menos que no mesmo mês do ano anterior.
- **SC-005**: Zero colunas de `Deputado` ou `Fornecedor` nas consultas da página (teste do app
  verde) e zero credenciais no repositório.
- **SC-006**: A página publicada, a captura e o vídeo curto da linha do tempo ficam prontos até
  2026-12-21, uma semana antes do fim do Trial.

## Assumptions

- A feature 007 está concluída ou com o app publicado no ws-dev, e esta página reaproveita o
  layout, o cliente de consultas, o tema e os estados de carregamento e erro do app.
- A biblioteca de 3D escolhida no plano entra como dependência do app, é gratuita e não exige
  serviço pago (Princípio VII). O app continua estático, sem backend novo.
- As medidas existentes `[Gasto líquido]`, `[Deputados com despesa]`, `[Gasto médio por deputado]`
  e `[Variação vs mesmo mês do ano anterior]` respondem por UF e mês; o protótipo de 2026-12-07
  confirmou o primeiro, o segundo e o quarto. Se a variação não responder por região e por Brasil,
  ou se faltar o acumulado no ano por mês e o "último mês completo", o plano cria as medidas
  (FR-011).
- As medidas novas, se houver, são criadas no `sm-gastos` do ws-dev com o script de publicação do
  modelo e trazidas para `workspace/` pela Git integration (Princípio III).
- A malha simplificada do IBGE (qualidade mínima, cerca de 100 KB) é suficiente para a maquete.
- A página é pensada para tela de computador; em telas pequenas ela continua legível, mas sem
  otimização própria.
- Como na 007, a publicação do app é manual e só no ws-dev, com a mesma exceção ao Princípio III
  justificada no plano.
