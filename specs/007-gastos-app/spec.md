# Feature Specification: Fabric App `app-gastos-parlamentares` e comparação com o relatório Power BI

**Feature Branch**: `007-gastos-app`

**Created**: 2026-12-02

**Status**: Implemented (2026-12-09)

**Input**: User description: "Planejar a criação de um Fabric App para comparar com o relatório que
fizemos no Power BI." Decisões de 2026-12-02: três páginas do núcleo do relatório (Emendas,
Calendário e Confiança no dado), publicação só no `ws-dev-dpacademy` e entrega antes do fim do
Trial (renovado em 2026-12-02, cerca de 26 dias, até ~2026-12-28).

## User Scenarios & Testing *(mandatory)*

Há dois atores. O **leitor do portfólio** abre o app e precisa entender as mesmas conclusões do
relatório `rpt-gastos-parlamentares`, com os mesmos números. O **engenheiro de dados** (dono do
case) quer saber, com evidência, o que um Fabric App faz melhor ou pior que um relatório Power BI
sobre o mesmo modelo semântico, para decidir quando usar cada um e mostrar essa avaliação no
portfólio.

O app consulta o `sm-gastos` do ws-dev e reaproveita as medidas que o relatório já usa: nenhuma
regra de negócio é recalculada no código do app.

### User Story 1 - Página "Emendas" no app (Priority: P1)

O leitor abre o app e vê a página "Emendas" com o título "O dinheiro das emendas mudou de rótulo",
o valor pago por ano empilhado por grupo de emenda (2019 ao ano corrente, com o ano parcial
marcado e a anotação de dezembro de 2022) e os três números de apoio do relatório: variação das
individuais de 2022 para 2023, emendas individuais por real de cota e participação da Saúde.

**Why this priority**: prova que o app se conecta ao modelo, executa as medidas e publica no
Fabric. Sozinha já permite a primeira comparação com a página equivalente do relatório.

**Independent Test**: com o app publicado no ws-dev, comparar cada coluna e cada número de apoio
com a mesma página do relatório no ws-dev e com as consultas DAX do quickstart.

**Acceptance Scenarios**:

1. **Given** o app publicado no ws-dev, **When** o leitor autenticado o abre, **Then** a página
   "Emendas" mostra o valor pago por ano e grupo, igual ao do relatório.
2. **Given** a série completa, **When** o leitor procura as emendas de relator, **Then** elas
   aparecem de 2019 a 2022, somem a partir de 2023, e a anotação de dezembro de 2022 está ao lado.
3. **Given** uma nova carga da Gold e o reenquadramento do modelo, **When** o leitor reabre o app,
   **Then** os números refletem a carga nova sem nenhuma mudança no código.
4. **Given** um usuário sem permissão no `sm-gastos`, **When** ele abre o app, **Then** vê uma
   mensagem de acesso negado, não números parciais nem erro técnico.

---

### User Story 2 - Comparação documentada entre app e relatório (Priority: P1)

O engenheiro registra, critério a critério, como o app e o relatório se saem sobre as mesmas três
páginas: fidelidade dos números, fidelidade visual, interatividade, desempenho, esforço de
desenvolvimento, versionamento e CI/CD, publicação e compartilhamento, acessibilidade, consumo de
capacidade, governança e custo. Cada critério tem evidência (medição, captura ou referência da
documentação) e um veredito, e o documento termina com uma recomendação de quando usar cada um.

**Why this priority**: é o objetivo da feature. O app sem a comparação não responde à pergunta.

**Independent Test**: ler o documento e conferir que cada critério tem evidência rastreável no
repositório (captura, número medido ou link) e veredito.

**Acceptance Scenarios**:

1. **Given** as páginas do app publicadas, **When** o engenheiro termina a comparação, **Then** cada
   critério tem a evidência dos dois lados e um veredito.
2. **Given** a página equivalente do relatório e do app, **When** o leitor da comparação vê as
   capturas, **Then** elas mostram a mesma página com os mesmos dados (mesma data dos dados).
3. **Given** uma limitação do app em preview (ex.: sem Git integration), **When** ela aparece na
   comparação, **Then** cita a fonte e a data da verificação.

---

### User Story 3 - Página "Calendário" no app (Priority: P2)

O leitor vê "O gasto tem calendário": mapa de calor de mês por ano do gasto líquido da cota, com as
mesmas seis faixas de cor do relatório, marcas do período eleitoral de 2022 e da pandemia de 2020,
a comparação mês a mês da divulgação em 2021 e 2022, o crescimento da divulgação e o subtítulo de
dezembro sobre janeiro. Um filtro de tipo de despesa recalcula o mapa e o subtítulo, como no
relatório.

**Why this priority**: é a página com mais interação e o visual menos trivial (mapa de calor com cor
por medida), onde a comparação de interatividade e fidelidade visual fica mais clara.

**Independent Test**: comparar cada célula do mapa de calor, com e sem filtro de tipo, com a matriz
do relatório.

**Acceptance Scenarios**:

1. **Given** o app aberto, **When** o leitor vai para "Calendário", **Then** cada célula mostra o
   gasto líquido e a cor da faixa iguais aos do relatório.
2. **Given** um tipo de despesa escolhido, **When** o mapa se atualiza, **Then** o subtítulo e as
   células mostram só aquele tipo, e o texto dos fatos (eleição e pandemia) some, como no
   relatório.

---

### User Story 4 - Página "Confiança no dado" no app (Priority: P2)

O leitor vê o título com a parcela das emendas sem endereço, a divisão do valor pago por nível de
localidade, a divisão do gasto da cota pela situação do fornecedor no Portal, o cartão de
qualidade ("x de y", avisos e data da última verificação), o cartão de sanções com a ressalva de
data e o texto da fila de fornecedores.

**Why this priority**: fecha a comparação com a página que mostra a camada de qualidade e reutiliza
a tabela "Verificações de qualidade" do modelo.

**Independent Test**: comparar os dois visuais e os cartões com a mesma página do relatório e com
`ctl_quality_checks` da última execução da Gold em dev.

**Acceptance Scenarios**:

1. **Given** a última Gold de dev com todas as verificações aprovadas, **When** o leitor vê o
   cartão de qualidade, **Then** ele mostra o mesmo texto do relatório ("x de x").
2. **Given** uma verificação reprovada ou um aviso na última Gold, **When** o leitor reabre o app,
   **Then** o cartão mostra a reprovação ou o aviso, com a mesma cor de alerta do relatório.

---

### Edge Cases

- O Fabric App é preview: se a criação falhar na capacidade Trial ou na região Brazil South, a
  feature para na tarefa de viabilidade, e a comparação registra o bloqueio com a evidência.
- O modelo de dev sem reenquadramento recente: o app mostra a data dos dados do modelo, como o
  relatório, e não esconde que os dados são antigos.
- Consulta DAX com erro ou demora: a página mostra um estado de erro ou de carregamento legível,
  sem quebrar as outras páginas.
- Fim do Trial (~2026-12-28): o app e o relatório deixam de funcionar; capturas e medições da
  comparação ficam no repositório para o portfólio continuar mostrando o resultado.
- Ano corrente parcial: a última coluna e o mapa de calor marcam o ano como parcial, como no
  relatório.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O app MUST ter três páginas, "Emendas", "Calendário" e "Confiança no dado", com o
  mesmo título-conclusão, visual principal, números de apoio, notas e filtros das páginas
  equivalentes do relatório (contrato `specs/006-gastos-relatorio/contracts/rpt-gastos-parlamentares.md`).
- **FR-002**: Todo número, texto dinâmico e cor por valor exibido MUST vir de uma consulta DAX ao
  `sm-gastos` usando as medidas existentes (contrato `specs/006-gastos-relatorio/contracts/sm-gastos-medidas.md`).
  O código do app só formata e desenha; nenhum cálculo de negócio em TypeScript.
- **FR-003**: O app MUST NOT criar medidas novas no `sm-gastos`. Se uma consulta precisar de algo
  que o modelo não tem, a necessidade é registrada na comparação, não resolvida no app.
- **FR-004**: O app MUST mostrar a data dos dados do modelo (`[Texto da data dos dados]`) em todas
  as páginas.
- **FR-005**: O app MUST usar a identidade visual DataPin do relatório: paleta, Georgia nos títulos,
  logo e as seis faixas de cor do mapa de calor.
- **FR-006**: O app MUST exigir login do Microsoft Entra (Fabric SSO) e consultar o modelo com a
  identidade do leitor (autenticação delegada). Acesso anônimo e site público ficam desligados.
- **FR-007**: O app MUST ser publicado só no `ws-dev-dpacademy`, com o nome `app-gastos-parlamentares`
  (regra `app-<case>-<assunto>` registrada em `docs/padrao-nomenclatura.md`).
- **FR-008**: O código-fonte do app MUST ficar versionado no repositório, fora de `workspace/`, e o
  pull request MUST validar o app automaticamente (tipos e build).
- **FR-009**: Nenhuma credencial MUST aparecer no código do app, na configuração versionada ou nos
  logs.
- **FR-010**: O app MUST seguir as mesmas regras de privacidade das três páginas do relatório: sem
  CPF, sem nome de fornecedor sancionado e sem nome de deputado.
- **FR-011**: Cada página MUST ter estados de carregamento, erro e acesso negado.
- **FR-012**: Os visuais MUST ter texto alternativo, contraste de pelo menos 4,5:1 no texto e
  navegação completa por teclado.
- **FR-013**: A comparação MUST cobrir no mínimo os critérios da US2, com evidência e veredito em
  cada um, e uma recomendação final de uso.

### Key Entities

- **App `app-gastos-parlamentares`**: item Fabric App no ws-dev com o frontend estático e o
  conector do `sm-gastos`.
- **Conector do modelo**: configuração versionada que liga o app ao `sm-gastos` do ws-dev, com a
  operação de consulta DAX e autenticação delegada.
- **Consulta de página**: consulta DAX nomeada que devolve os dados de um visual a partir das
  medidas do modelo. É a unidade conferida contra o relatório.
- **Comparação**: documento com critérios, evidências, capturas e veredito.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos números de apoio e dos pontos dos visuais principais das três páginas do app
  são iguais aos do relatório para a mesma data dos dados, com e sem o filtro de tipo de despesa
  no Calendário.
- **SC-002**: Cada página do app mostra todos os dados em até 5 s no ws-dev, medido do clique até o
  último visual preenchido, com o modelo enquadrado; o mesmo tempo é medido no relatório.
- **SC-003**: A comparação tem pelo menos 11 critérios, cada um com evidência dos dois lados e
  veredito, e uma recomendação de uso.
- **SC-004**: O app, a comparação e o PR para `dev` ficam prontos até 2026-12-14, com duas semanas
  de margem antes do fim do Trial.
- **SC-005**: Zero credenciais no repositório (validação de segredos verde) e zero custo fora do
  Trial.
- **SC-006**: As capturas das três páginas do app e do relatório ficam no repositório, legíveis sem
  acesso ao Fabric.

## Assumptions

- O Fabric App (preview) está disponível na capacidade Trial em Brazil South. A página de regiões
  exclui só Israel Central, Malaysia West, Taiwan North e Taiwan Northwest (verificado em
  2026-12-02).
- A configuração de tenant "Semantic Model Execute Queries REST API" está ligada (verificado em
  2026-12-02), e o usuário tem Build e Read no `sm-gastos` de dev como administrador do workspace.
- O template `dataapp` do Rayfin CLI (versão 2.1.0 em 2026-12-02) é o caminho suportado para um app
  conectado a modelo semântico. O login da CLI é interativo e feito pelo engenheiro.
- O item App não tem Git integration nem suporte no `fabric-cicd`, e a CLI não aceita service
  principal (documentação de 2026-12-02). Por isso a publicação é manual e só em dev, como
  exceção ao Princípio III justificada no plano.
- O relatório de dev tem as mesmas medidas do relatório de prd (commit `ea4e15c` e seguintes).
