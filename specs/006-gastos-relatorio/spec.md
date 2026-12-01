# Feature Specification: Relatório `rpt-gastos-parlamentares` do case gastos

**Feature Branch**: `006-gastos-relatorio`

**Created**: 2026-11-19

**Status**: Draft

**Input**: User description: "Relatório Power BI do case gastos sobre o modelo semântico
`sm-gastos`, com três páginas escolhidas entre os conceitos de 2026-11-19
(https://claude.ai/artifact/4vV8ws8xQaZF4XDUJuY9t9): V1 Manchete ('O dinheiro das emendas mudou
de rótulo'), V2 Calendário ('O gasto tem calendário') e V4 Lacunas como página de confiança no
dado. O título de cada página é a conclusão, e o gráfico prova a frase."

## User Scenarios & Testing *(mandatory)*

O ator principal é o leitor do portfólio: alguém que recruta ou avalia trabalho de engenharia e
análise de dados, abre o relatório sem conhecer o assunto e precisa entender em poucos segundos o
que os dados mostram e por que pode confiar neles. O engenheiro de dados (dono do case) mantém o
relatório e responde por cada número publicado.

O relatório tem três páginas, cada uma com um título que afirma uma conclusão, um visual
principal que a prova e números de apoio. Os números são os do `sm-gastos` no momento da leitura,
nunca valores escritos à mão.

### User Story 1 - Página "Emendas": o dinheiro mudou de rótulo (Priority: P1)

O leitor abre a primeira página e lê "O dinheiro das emendas mudou de rótulo". O visual principal
mostra, por ano de 2019 ao ano corrente, o valor pago em emendas empilhado por grupo (individual,
bancada, comissão, relator). Uma anotação marca dezembro de 2022, quando o STF julgou as emendas
de relator inconstitucionais; a partir de 2023 elas somem e as individuais crescem. Ao lado, três
números de apoio: a variação das emendas individuais pagas de 2022 para 2023, quanto foi pago em
emendas individuais para cada real de cota parlamentar entre os deputados com emenda ligada, e a
participação da função Saúde no valor pago dos últimos três anos completos.

**Why this priority**: é a história mais forte dos dados e a abertura do relatório; sozinha já é
um MVP publicável.

**Independent Test**: com o relatório aberto sobre o modelo de produção, comparar o total por ano
e grupo do visual principal e cada número de apoio com consultas diretas à Gold.

**Acceptance Scenarios**:

1. **Given** o modelo carregado, **When** o leitor abre a página, **Then** cada coluna anual
   mostra o valor pago por grupo de emenda e o total do ano, iguais aos da Gold.
2. **Given** a série completa, **When** o leitor procura as emendas de relator, **Then** elas
   aparecem de 2019 a 2022 e não aparecem a partir de 2023, e a anotação de dezembro de 2022 está
   ao lado dessa transição.
3. **Given** o ano corrente ainda em curso, **When** o leitor vê a última coluna, **Then** ela está
   marcada como parcial.
4. **Given** uma nova carga noturna, **When** o leitor reabre a página, **Then** os números de apoio
   refletem a carga nova sem nenhuma edição no relatório.

---

### User Story 2 - Página "Calendário": o gasto tem ritmo (Priority: P1)

O leitor abre a segunda página e lê "O gasto tem calendário". O visual principal é um mapa de
calor de mês por ano do gasto líquido da cota, em que se veem o pico de dezembro, a queda do
segundo trimestre de 2020 e o vale de junho a setembro de 2022. Um segundo visual compara, mês a
mês, o gasto com divulgação em 2021 e em 2022, destacando os meses do período eleitoral em que a
divulgação praticamente zerou. Um número de apoio mostra quanto a divulgação cresceu do primeiro ao
último ano completo, e o subtítulo diz quanto dezembro gasta a mais que janeiro em média.

**Why this priority**: mostra o padrão temporal da cota com três fatos verificáveis (pandemia,
eleição, fim de ano) e usa o calendário do modelo, peça central da modelagem.

**Independent Test**: comparar cada célula do mapa de calor e cada barra mensal de divulgação com
a soma do valor líquido na Gold pelo mesmo mês, ano e tipo de despesa.

**Acceptance Scenarios**:

1. **Given** o modelo carregado, **When** o leitor abre a página, **Then** cada célula do mapa de
   calor mostra o gasto líquido do mês e ano, igual ao da Gold, com cor proporcional ao valor.
2. **Given** a série de 2022, **When** o leitor olha de junho a setembro, **Then** esses meses estão
   destacados como período eleitoral nos dois visuais.
3. **Given** um filtro de tipo de despesa aplicado pelo leitor, **When** o mapa de calor se
   atualiza, **Then** ele mostra só aquele tipo e o subtítulo recalcula a diferença entre dezembro
   e janeiro para o mesmo recorte.
4. **Given** o último ano completo ainda recebendo lançamentos tardios, **When** o leitor vê a
   linha desse ano, **Then** uma nota informa que meses recentes podem crescer.

---

### User Story 3 - Página "Confiança no dado": o que os dados ainda não dizem (Priority: P2)

O leitor abre a terceira página e lê um título que diz qual parcela do valor pago em emendas não
tem município nem UF identificados. O primeiro visual divide o valor pago dos últimos três anos
completos por nível de localidade (múltiplo, estado, município, nacional e outros). O segundo
divide o gasto da cota pela situação do fornecedor no Portal da Transparência (encontrado sem
sanção, não encontrado, não consultado, pessoa física e encontrado com sanção). Cartões mostram o
resultado das verificações de qualidade da última carga da Gold, o valor pago a fornecedores com
sanção registrada (com a ressalva de que a sanção é a registrada hoje, não necessariamente na data
da despesa) e os próximos passos do pipeline.

**Why this priority**: diferencia o portfólio ao mostrar a camada de qualidade como parte da
análise; depende das páginas anteriores para fazer sentido como fechamento.

**Independent Test**: comparar as participações dos dois visuais com consultas à Gold e o cartão
de qualidade com `ctl_quality_checks` da última execução.

**Acceptance Scenarios**:

1. **Given** o modelo carregado, **When** o leitor abre a página, **Then** o título mostra a
   participação de localidade "Múltiplo" calculada no momento da leitura, igual à da Gold.
2. **Given** a fila de consulta de fornecedores ainda em andamento, **When** ela termina numa noite
   seguinte, **Then** a fatia "não consultado" diminui sem nenhuma edição no relatório.
3. **Given** a última carga da Gold com todas as verificações aprovadas, **When** o leitor vê o
   cartão de qualidade, **Then** ele mostra quantas verificações passaram de quantas e a data da
   carga.
4. **Given** uma verificação reprovada na última carga, **When** o leitor vê o cartão, **Then** ele
   mostra a reprovação, não um resultado anterior.
5. **Given** fornecedores com sanção, **When** o leitor vê o cartão de sanções, **Then** ele vê o
   valor e a participação agregados e a ressalva de data, sem nome de empresa.

---

### User Story 4 - Publicação e atualização sem passo manual (Priority: P2)

O engenheiro versiona o relatório junto com os demais itens do case. Concluído o pull request de
`dev` para `main`, o relatório é publicado em produção ligado ao modelo de produção, e a partir daí
mostra os dados de cada carga noturna sem nenhuma ação manual.

**Why this priority**: é o que a constituição exige para qualquer item de consumo e o que permite
mostrar o relatório vivo no portfólio.

**Independent Test**: depois do deploy, abrir o relatório em produção, conferir que lê o modelo de
produção e, na manhã seguinte, que a data da carga mudou.

**Acceptance Scenarios**:

1. **Given** o PR de release concluído, **When** o deploy termina, **Then** o relatório existe no
   workspace de produção e lê o `sm-gastos` de produção, não o de desenvolvimento.
2. **Given** uma carga noturna concluída, **When** o leitor abre o relatório pela manhã, **Then** a
   data de atualização exibida é a dessa carga.

---

### User Story 5 - Identidade e acessibilidade do portfólio (Priority: P3)

O leitor percebe o relatório como parte do portfólio dpacademy: as mesmas cores, a mesma
hierarquia de título, rótulo e número e a mesma linguagem das páginas do portfólio, e consegue lê-lo
com leitor de tela ou só pelo teclado.

**Why this priority**: acabamento; o relatório funciona sem isso, mas o portfólio perde unidade.

**Independent Test**: conferir o contraste das cores usadas, a presença de texto alternativo em
cada visual e a ordem de navegação por teclado em cada página.

**Acceptance Scenarios**:

1. **Given** qualquer página, **When** o leitor navega só pelo teclado, **Then** a ordem de foco
   segue a leitura: título, visual principal, números de apoio, notas.
2. **Given** um leitor de tela, **When** ele chega a um visual, **Then** ouve um texto alternativo
   que resume o que o visual mostra.

---

### Edge Cases

- Ano corrente parcial: a última coluna e a última linha do mapa de calor são marcadas como
  parciais; as comparações entre anos (variação, crescimento) usam só anos completos.
- Lançamentos tardios: o último ano completo ainda recebe despesas de novembro e dezembro por
  algumas semanas; a página "Calendário" avisa.
- Filtro que esvazia um visual (ex.: tipo de despesa sem lançamentos num mês): a célula fica vazia,
  não zero, e os números de apoio mostram "sem dados" em vez de erro ou divisão por zero.
- Variação sem ano anterior (ex.: comissão em 2021 sem valor): mostrada como não aplicável.
- A fila de fornecedores termina e a fatia "não consultado" chega a zero: a fatia some, e o texto
  de próximos passos não pode afirmar que a fila está em andamento.
- Última carga da Gold reprovada (a rotina para antes de gravar): o modelo continua com os dados da
  carga anterior; a data exibida é a dos dados, e o cartão de qualidade mostra a reprovação da
  tentativa mais recente.
- Reenquadramento do modelo falhou depois de uma carga gravada: a data exibida vem dos dados que o
  modelo lê, então revela que o modelo está atrasado.
- Autor de emenda não ligado a deputado (senadores, nomes ambíguos): fica fora do número "emendas
  por real de cota", que declara o recorte.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O case MUST ter o relatório `rpt-gastos-parlamentares`, lendo exclusivamente o
  modelo `sm-gastos`.
- **FR-002**: O relatório MUST ter as páginas "Emendas", "Calendário" e "Confiança no dado", com o
  conteúdo das User Stories 1 a 3, e MAY ter as páginas "Variações", "Quem gasta", "Para onde vai"
  e "Por deputado" descritas no contrato do relatório. Ordem: Capa, Emendas, Calendário, Variações,
  Quem gasta, Para onde vai, Por deputado, Confiança no dado. *(Alterado em 2026-12-01: antes, só as
  três primeiras.)*
- **FR-003**: O título de cada página MUST afirmar uma conclusão que o visual principal da página
  prova.
- **FR-004**: Nenhum número exibido em título, subtítulo, cartão ou rótulo MUST ser escrito à mão:
  todo número vem de uma medida ou de um campo do modelo, calculado no momento da leitura. Textos
  fixos MAY citar datas de fatos externos (ex.: a decisão do STF de dezembro de 2022).
- **FR-005**: Os títulos que dependem de um número (ex.: a parcela sem localidade) MUST ser
  dinâmicos; os títulos narrativos sem número MUST continuar verdadeiros para qualquer filtro que a
  página permita.
- **FR-006**: A página "Emendas" MUST NOT oferecer filtro de ano, para que a transição de 2022 para
  2023 esteja sempre visível; MAY oferecer filtro de valor (empenhado, liquidado ou pago).
- **FR-007**: A página "Calendário" MUST destacar junho a setembro de 2022 como período eleitoral
  e o segundo trimestre de 2020 como pandemia, com legenda.
- **FR-008**: Comparações entre anos MUST usar anos completos; o ano corrente MUST aparecer marcado
  como parcial.
- **FR-009**: Toda página MUST mostrar a data dos dados que o modelo está lendo.
- **FR-010**: A página "Confiança no dado" MUST mostrar o resultado da última execução da Gold
  registrado em `ctl_quality_checks` (aprovadas, total e data), inclusive quando houver reprovação.
- **FR-011**: O relatório MUST NOT exibir CPF nem nome de fornecedor com sanção. Nomes de
  deputados MAY aparecer na visão por deputado (seletor, título e números do deputado escolhido,
  escolhida na capa); ranking nominal de deputados continua fora desta feature. *(Alterado em
  2026-12-01: antes, nenhum nome de deputado podia aparecer.)*
- **FR-012**: O valor pago a fornecedores com sanção MUST vir acompanhado da ressalva de que a
  sanção é a registrada hoje no Portal, não necessariamente na data da despesa.
- **FR-013**: Cada número de apoio MUST declarar seu recorte quando não for o total (ex.: "deputados
  com emenda individual ligada", "2023 a 2025").
- **FR-014**: O modelo `sm-gastos` MUST ganhar as medidas e tabelas que as páginas exigem, sem
  quebrar as medidas e relacionamentos existentes; as novas seguem as regras de nome e formato do
  contrato do modelo.
- **FR-015**: O relatório MUST seguir a identidade DataPin (guia de identidade da marca): preto,
  dourado e neutros da paleta, logo no cabeçalho, títulos em Georgia e texto em Montserrat (com
  Segoe UI no serviço), hierarquia de título, rótulo e número, sem sombras nem gradientes.
  *(Alterado em 2026-12-01: antes, design system dpacademy; a troca foi feita em 2026-11-23.)*
- **FR-016**: Cada visual MUST ter texto alternativo, e a ordem de foco de cada página MUST seguir
  a leitura.
- **FR-017**: O relatório MUST ser versionado no Git e publicado em produção pelo mesmo fluxo de
  pull request e deploy automático dos demais itens, ligado ao modelo de produção, sem cópia
  manual.
- **FR-018**: Os itens novos ou alterados MUST seguir o padrão de nomes da constituição e passar
  na validação de nomenclatura do CI.
- **FR-019**: Textos do relatório MUST estar em português do Brasil.
- **FR-020**: Página de fornecedor (ranking e perfil), ranking nominal de deputados e a página "Dois
  mandatos" (V3) estão fora do escopo desta feature. *(Alterado em 2026-12-01: as páginas por
  partido e por deputado entraram no escopo.)*
- **FR-021**: O relatório MUST abrir numa capa que deixa o usuário escolher entre três visões:
  visão geral (Emendas, Calendário, Variações e Confiança no dado), por partido (Quem gasta e Para
  onde vai) e por deputado (Por deputado).
- **FR-022**: A navegação MUST ser feita por botões do próprio relatório, sem depender do painel
  de páginas do Power BI: cada página de conteúdo tem "← Capa" no cabeçalho e, no rodapé, uma aba
  por página da sua seção; só a capa aparece no painel de páginas para quem visualiza.

### Key Entities *(include if feature involves data)*

- **Relatório `rpt-gastos-parlamentares`**: capa e sete páginas sobre o `sm-gastos`, em três
  seções, publicado no workspace de cada ambiente.
- **Página**: título-conclusão, visual principal, números de apoio, notas e data dos dados.
- **Medida de apoio**: número calculado no modelo para um título, subtítulo ou cartão (variação de
  individuais, emendas por real de cota, participação de Saúde, diferença dezembro × janeiro,
  crescimento da divulgação, parcela sem localidade, participação por situação do fornecedor,
  valor com sanção, resultado da última verificação, data dos dados).
- **Resultado de qualidade**: as verificações da última execução da Gold (`ctl_quality_checks`),
  por status, com ambiente e data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Em produção, 100% dos números exibidos nas páginas são iguais aos obtidos por
  consulta direta à Gold de produção no mesmo momento (zero divergência; diferenças só de
  arredondamento de exibição).
- **SC-002**: Zero números escritos à mão em títulos, subtítulos e cartões (conferido na definição
  do relatório).
- **SC-003**: Cada página abre por completo em até 5 segundos em produção, com o modelo já
  enquadrado.
- **SC-004**: Depois de uma carga noturna, a data dos dados exibida muda sem nenhuma ação manual,
  em 100% das manhãs conferidas.
- **SC-005**: 100% dos visuais têm texto alternativo; todo texto atinge contraste de 4,5:1 (3:1 em
  números de 24 px ou mais).
- **SC-006**: O relatório está publicado em produção até 2026-12-01, antes do fim do Trial do
  Fabric (por volta de 2026-12-04).
- **SC-007**: Um leitor que não conhece o case consegue dizer, só pelo título e pelo visual
  principal, a conclusão de cada página (verificado com pelo menos uma pessoa antes do release).

## Assumptions

- O modelo `sm-gastos` (feature 005) e a Gold de produção estão carregados e atualizam toda noite;
  o relatório não muda a Gold, só o modelo, e só onde as páginas precisarem.
- `ctl_quality_checks` do `gold_gastos` pode entrar no modelo como tabela de leitura para a página
  de confiança; continua sendo Gold, então o Princípio de consumo só da Gold é respeitado.
- Só visuais nativos do Power BI: nada de visual personalizado da loja, para não depender de
  aprovação de tenant nem de licença.
- As fontes do design system (Big Shoulders Display, IBM Plex) podem não estar disponíveis no
  Power BI do serviço; vale a fonte de sistema mais próxima, mantendo a hierarquia de tamanhos e
  pesos.
- Tema claro apenas; o tema escuro do design system fica para depois.
- O relatório é publicado só nos workspaces do case; publicação na web ou embed no site do
  portfólio é decisão posterior, fora desta feature.
- A anotação de dezembro de 2022 cita um fato externo verificável (julgamento das emendas de
  relator pelo STF) e é texto fixo.
- O conceito visual de referência é o canvas de 2026-11-19; a implementação pode ajustar layout e
  visuais ao que o Power BI nativo oferece, mantendo título, visual principal e números de apoio de
  cada página.
