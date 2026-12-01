# ADR-006: Relatório em PBIR criado pela API, com título-conclusão e nenhum número escrito à mão

- **Status:** aceita
- **Data:** 2026-11-19
- **Feature:** [006-gastos-relatorio](../specs/006-gastos-relatorio/spec.md) (research R1 a R8)

## Contexto

O relatório `rpt-gastos-parlamentares` é a vitrine do case `gastos`: quem abre o portfólio vê o
relatório antes de qualquer notebook. Ele lê só o `sm-gastos` (Princípio I), precisa chegar a
produção pelo mesmo fluxo de PR e deploy dos demais itens (Princípio III) e não pode mostrar número
errado (Princípio V). A Gold muda toda noite, e algumas fatias ainda mudam por semanas (a fila de
consulta de fornecedores em produção).

Cinco pontos pediam decisão:

1. Como escrever e versionar o relatório sem depender do Power BI Desktop nem de cópia manual.
2. Como ligar o relatório ao modelo de produção sem GUID de produção no repositório.
3. Como manter títulos e números corretos a cada carga, sem revisão manual.
4. Como mostrar a qualidade do dado, inclusive quando a última carga reprova.
5. Que visuais e que identidade usar.

## Decisão

1. **PBIR gerado e criado pela API.** O relatório é escrito em PBIR (um arquivo por página e por
   visual) por um gerador local, criado no `ws-dev-dpacademy` pela API REST (`POST /reports`,
   depois `updateDefinition`) e levado a `workspace/` pelo commit da Git integration em `dev`, como
   os notebooks e o TMDL do modelo. A conferência visual é feita exportando cada página em PDF pela
   API do Power BI (`ExportTo`, `pt-BR`).
2. **Modelo por caminho relativo.** Na criação, o `definition.pbir` aponta o `sm-gastos` de dev por
   conexão; a Git integration grava a referência como `byPath` (`../sm-gastos.SemanticModel`), e o
   `fabric-cicd` 1.4.0 troca por `byConnection` com o id do modelo publicado em produção. Nenhuma
   regra nova no `ci/parameter.yml`.
3. **Título é a conclusão, e todo número vem de medida.** Cada página afirma uma conclusão no título
   ("O dinheiro das emendas mudou de rótulo", "O gasto tem calendário", "85% das emendas estão sem
   endereço") e o visual principal a prova. Títulos narrativos são texto fixo e continuam verdadeiros
   com os filtros que a página permite; títulos, subtítulos e cartões com número são medidas de
   texto. Um teste no CI (`tests/unit/test_relatorio_gastos.py`) lê os `visual.json` e falha se uma
   caixa de texto, um título fixo ou um texto alternativo tiver algarismo além de ano, "dez/2022" ou
   "R$ 1"; o mesmo teste exige texto alternativo e ordem de foco em todo visual.
4. **Qualidade dentro do modelo e visível na reprovação.** `ctl_quality_checks` entra no `sm-gastos`
   como tabela de leitura; a página "Confiança no dado" mostra as verificações da última execução
   (sem as linhas informativas), com o número em `accent` quando há reprovação. O notebook da Gold
   passa a pedir o reenquadramento do modelo também no caminho de falha, sem gravar tabela de dados,
   para o relatório mostrar a tentativa reprovada e não a anterior.
5. **Visuais nativos e cores por medida.** Nada de visual da loja. O tema vem dos tokens do design
   system dpacademy. Cores que dependem do dado (as seis faixas do mapa de calor e a fonte que
   acompanha cada faixa) são medidas que devolvem hexadecimal, aplicadas por formatação condicional.

## Consequências

- O relatório inteiro é revisável em PR: cada página e visual é um JSON pequeno, e o gerador e o
  teste explicam o que se espera de cada um. Em dev, as três páginas foram conferidas contra a Gold
  por T-SQL, número a número.
- Os números acompanham a carga sem edição: a data dos dados vem do `_carregado_em` lido pelo
  modelo, o ano corrente e o último ano completo derivam dela, e o texto da fila de fornecedores
  muda de "ainda tem N CNPJs" para "concluída" sozinho. Uma reprovação provocada em dev (linha órfã)
  fez o cartão passar de "49 de 49" para "46 de 48" sem nenhuma tabela de dados gravada, e a
  execução seguinte o devolveu a "49 de 49".
- PBIR escrito à mão tem armadilhas que só a conferência visual revelou: recuo interno do tema
  cortando caixas pequenas (zerado no tema, mantido só nos gráficos e na matriz); formas com contorno
  padrão; cartão clássico centralizado e sem quebra de linha; cartão de várias linhas ignorando
  fonte e cor; cor por medida que funciona em matriz e em cartão, mas não em série de gráfico de
  colunas agrupadas; DIN disponível em caixa de texto, mas não em cartão nem em título de visual.
  Textos dinâmicos alinhados à esquerda ficaram como o título de uma forma transparente ligado à
  medida.
- Contraste: todo texto passa de 4,5:1. Duas séries claras do gráfico de emendas (bancada e
  comissão) ficam abaixo de 3:1 contra o branco; mais escuras se confundiriam entre si. A legenda as
  identifica, e o elemento central da história (relator) tem 5,2:1.
- A exportação de relatório como imagem está desligada no tenant; a de PDF basta para a conferência.

## Alternativas consideradas

- **PBIR-Legacy (`report.json` único):** diffs ilegíveis.
- **Power BI Desktop com projeto PBIP:** fluxo manual fora do ws-dev, contra o Princípio III, e
  dependente de uma máquina com Desktop.
- **Relatório montado no portal:** não reproduzível nem revisável.
- **Títulos fixos com números revistos a cada release:** errariam entre releases, já na primeira
  noite.
- **Narrativa inteligente do Power BI:** texto gerado, sem controle do que é afirmado.
- **Visuais da loja (waffle, Deneb, calendário):** exigem liberação no tenant e viram dependência
  externa.
- **Imagens estáticas dos conceitos:** números escritos à mão.
- **Três séries para colorir o período eleitoral no gráfico de colunas:** abriria vãos entre as
  barras; como as barras de jun–set de 2022 são quase zero, uma anotação marca o período com mais
  clareza.

## Atualização (2026-12-01)

As decisões 1 a 4 continuam valendo. Mudaram a identidade e o escopo
([spec](../specs/006-gastos-relatorio/spec.md) FR-002, FR-011, FR-015, FR-020 a FR-022; research R8 e
R12):

- **Identidade DataPin** no lugar do design system dpacademy (decisão 5): paleta preta, dourada e
  neutra, logo no cabeçalho, títulos em Georgia e texto em Montserrat (Segoe UI no serviço). As cores
  por medida (mapa de calor, qualidade, variações em verde ou vermelho) seguem a mesma regra.
- **Capa e três seções**: visão geral (Emendas, Calendário, Variações, Confiança no dado), por
  partido (Quem gasta, Para onde vai) e por deputado. A navegação é por botões nativos do relatório;
  as páginas de conteúdo ficam ocultas no painel de páginas, porque o PBIR não tem configuração para
  esconder o painel inteiro.
- **Nomes de deputados** só na visão por deputado, para o deputado que o usuário escolhe; continuam
  fora CPF, nomes de fornecedores sancionados e ranking nominal de deputados.
- **Gerador versionado** em [`tools/relatorio/`](../tools/relatorio/README.md): `gerar_pbir.py` e
  os scripts de publicação e conferência no ws-dev. Antes ele vivia só numa pasta de rascunho; o
  gerador reproduz o relatório commitado arquivo a arquivo.
- Mais armadilhas do PBIR, achadas na conferência em PDF: o botão ignora a formatação quando o
  `show` vem com seletor de estado; o canto arredondado do contorno do botão não aparece; uma
  seleção padrão de segmentador vai no `filter` do próprio segmentador (o `filterConfig` é um filtro
  do visual e esconde as outras opções).
