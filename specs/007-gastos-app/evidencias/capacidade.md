# Consumo de capacidade (T029, critério 9)

**Medição: ausente.** O app Microsoft Fabric Capacity Metrics não está instalado no tenant. Em
2026-12-08, a API do Power BI listou só os workspaces `ws-dev-dpacademy` e `ws-prd-dpacademy` e nenhum
app instalado. Sem ele, não há CU por item nem por operação para comparar o app com o relatório.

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

**Veredito: sem veredito.** A medição não foi feita. Pela arquitetura, a expectativa é de consumo
parecido, com o custo da UDF a mais no app.
