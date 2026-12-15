# Consumo de capacidade (T029, critério 9)

**Medição: feita em 2026-12-15** (seção [Medição](#medição-2026-12-15)). Em 2026-12-08 o app Microsoft
Fabric Capacity Metrics ainda não estava instalado no tenant. As seções seguintes, até "Para medir
depois", são a análise feita antes da medição.

## O que dá para afirmar sem a medição

- **Itens que consomem.** No ws-dev, o app tem dois itens: o `AppBackend` `app-gastos-parlamentares` e
  a User Data Function `app_gastos_parlamentares_connector`. Pela página de
  [pricing](https://learn.microsoft.com/en-us/fabric/apps/pricing), um Fabric App consome CU em SQL
  Database, GraphQL, User Data Functions e OneLake. Este app não tem banco nem GraphQL (`rayfin.yml`
  só com `auth`, `staticHosting` e o conector), então o consumo próprio dele é a UDF e o armazenamento
  dos estáticos (zip de cerca de 1 MB).
- **Consultas ao modelo.** As consultas DAX que a UDF envia ao `sm-gastos` rodam no mesmo modelo Direct
  Lake que o relatório usa. O custo de cada consulta é o mesmo nos dois casos. A diferença está no
  número de consultas por abertura de página.
- **Consultas por página no app** (contrato e `paridade-*.json`): Emendas 4 (1 delas de opções de filtro),
  Calendário 6 (3 de opções), Confiança 3, mais a data dos dados em todas as páginas. Os tempos de
  resposta medidos pela API em 2026-12-08 ficaram entre 0,5 e 2 s por consulta. A exceção foram os
  cartões da Confiança, com 6,2 s na primeira chamada.
- **No relatório**, cada visual ligado ao modelo faz a sua consulta, e o Power BI as agrupa e põe em
  cache. São 9 visuais desse tipo em Emendas, 11 em Calendário e 9 em Confiança, de 30 a 33 visuais
  por página (o resto são formas, textos e botões).

## Para medir depois

Instalar o app gratuito Capacity Metrics (AppSource, por um administrador da capacidade). Abrir cada
página cinco vezes em cada lado, em janelas de horário separadas, e comparar, na página de pontos de
tempo, o CU interativo do `sm-gastos` e o CU da UDF `app_gastos_parlamentares_connector`. A Trial
termina por volta de 2026-12-28.

## Medição (2026-12-15)

- **Ambiente**: Capacity Metrics instalado e conectado à capacidade Trial (FTL4). Os dois lados leram o
  `sm-gastos` do ws-dev, com dados de 02/12/2026.
- **Roteiro**: abrir Emendas, Calendário e Confiança no dado, cerca de 15 s cada. No relatório, cinco
  rodadas, recarregando a página a cada uma (14:06–14:11 UTC). No app, login e cinco rodadas trocando de
  aba (14:22–14:27 UTC).
- **Leitura**: a API do modelo do Capacity Metrics devolve vazio nas tabelas de detalhe. As operações
  foram exportadas da página de detalhe por ponto de tempo do relatório do Capacity Metrics e somadas por
  janela de horário.

| Lado | Sessões | CU(s) | Composição |
|---|---|---|---|
| Relatório | 5 | 1,76; 27,04; 36,78; 27,06; 28,80 (média 24,3; sem a primeira, 29,9) | consultas ao `sm-gastos` |
| App | 1 | 72,52 | 56,24 em XMLA Read no `sm-gastos` + 16,28 na UDF `app_gastos_parlamentares_connector` |

- A primeira rodada do relatório saiu quase sem custo, provavelmente por cache.
- No app, as quatro rodadas depois da primeira não fizeram consulta nova. O app guarda as respostas na
  sessão. Por isso só uma sessão do app tem custo, e o número dele é uma amostra só.
- O `AppBackend` e o item do relatório não tiveram operação interativa própria na janela.
- **Em dinheiro** (Brazil South, pagamento por uso, US$ 0,28 por CU-hora): cerca de US$ 5,6 a cada mil
  sessões do app, contra cerca de US$ 2 a 2,3 do relatório.
- **Em capacidade**: uma F2 tem 600 CU(s) por janela de 5 minutos. Sem contar as cargas de dados, isso dá
  umas 8 sessões do app por janela, contra umas 20 do relatório.

**Veredito: relatório melhor.** Por sessão, o app consumiu cerca de 2,5 a 3 vezes a capacidade do
relatório: as consultas ao modelo custaram mais, e a UDF do conector se soma a elas. A vantagem do app é
não repetir consultas dentro da sessão. A medição do relatório recarregou a página a cada rodada, então
não mostra a revisita de páginas na mesma sessão.
