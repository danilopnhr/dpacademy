# Contrato: página "Brasil em maquete" do `app-gastos-parlamentares`

Quarta aba do app da 007 ([contrato do app](../../007-gastos-app/contracts/app-gastos-parlamentares.md)),
com o mesmo cabeçalho, a mesma pílula da data (consulta `dataDosDados`), os mesmos estados por
visual e o mesmo rodapé. O endereço é `#maquete`, e o nome da aba é "Brasil em maquete". Medidas
existentes: [contrato de medidas da 006](../../006-gastos-relatorio/contracts/sm-gastos-medidas.md).
Medidas novas: [sm-gastos-medidas-maquete.md](sm-gastos-medidas-maquete.md).

As consultas seguem o formato da 007 (`Consulta` em `src/consultas/consulta.ts`), com
`pagina: "maquete"`, e ficam em `src/consultas/maquete.ts`. Nenhuma aceita filtro (`filtros: []`):
mês, região e UF são escolhidos entre as linhas já carregadas (research R7). Todas cortam o
calendário com `'Calendário'[Data] <= [Último dia de mês completo]` (research R3).

## Página "Brasil em maquete"

| Consulta | Colunas | Medidas | Filtros aplicados |
|---|---|---|---|
| `maqueteUfMes` | `UF[UF]`, `UF[Nome UF]`, `UF[Região]`, `'Calendário'[Ano]`, `'Calendário'[Nº do mês]` | `[Gasto líquido]`, `[Deputados com despesa]`, `[Gasto médio por deputado]`, `[Variação vs mesmo mês do ano anterior]` | — (na consulta: `UF[UF]` diferente de "Não informado" e o corte do último mês completo) |
| `maqueteRegiaoMes` | `UF[Região]`, `'Calendário'[Ano]`, `'Calendário'[Nº do mês]` | `[Gasto líquido]`, `[Deputados com despesa]`, `[Gasto médio por deputado]`, `[Variação vs mesmo mês do ano anterior]`, `[Gasto acumulado no ano]`, `[Acumulado no ano até o mês, variação]` | — (na consulta: `UF[Região]` diferente de "Não informado" e o corte) |
| `maqueteBrasilMes` | `'Calendário'[Ano]`, `'Calendário'[Nº do mês]` | `[Gasto líquido]`, `[Deputados com despesa]`, `[Gasto médio por deputado]`, `[Variação vs mesmo mês do ano anterior]`, `[Gasto acumulado no ano]`, `[Acumulado no ano até o mês, variação]`, `[Gasto sem UF]` | — (na consulta: o corte) |
| `maqueteTextos` | — | `[Último dia de mês completo]` | — |

## Elementos da página

| Elemento | Dados | Comportamento |
|---|---|---|
| Seletor "Altura" | — | "Gasto total" (`[Gasto líquido]`) ou "Por deputado" (`[Gasto médio por deputado]`) |
| Seletor "Região" | regiões de `maqueteRegiaoMes` | filtra maquete, cartões, ranking e série |
| Maquete | `maqueteUfMes` + malha | altura pela métrica numa escala fixa por métrica; cor pela variação (research R6); quatro rótulos das maiores UFs mais a UF selecionada; girar, zoom; dica ao passar o ponteiro; clique seleciona a UF |
| Play, deslizante, mês | lista de meses de `maqueteBrasilMes` | um mês a cada 650 ms; para no último; o deslizante pausa |
| Nota de evento | `eventos.ts` | aparece no mês do evento |
| Legenda | — | queda → alta, "sem comparação", partículas |
| Cartão "Gasto no mês" | Brasil ou região × mês: `[Gasto líquido]` | — |
| Cartão "Vs mesmo mês do ano anterior" | `[Variação vs mesmo mês do ano anterior]`; subtítulo com `[Gasto líquido]` de 12 meses antes (linha já carregada) | "–" quando vazio |
| Cartão "Deputados com despesa" | `[Deputados com despesa]` | — |
| Cartão "Gasto por deputado" | `[Gasto médio por deputado]` | — |
| Cartão "Acumulado no ano" | `[Gasto acumulado no ano]`, `[Acumulado no ano até o mês, variação]` | — |
| Ranking | dez UFs do recorte, ordenadas pela métrica | barra com a cor da variação; clique e Enter selecionam a UF |
| Por região | `maqueteRegiaoMes` do mês | barra pela métrica, cor pela variação; clique e Enter filtram |
| Série mensal | `maqueteBrasilMes`, `maqueteRegiaoMes` ou `maqueteUfMes` na métrica escolhida | mês atual em vermelho, marcas nos eventos, clique leva ao mês |
| Nota do rodapé da página | `[Gasto sem UF]` do mês, `[Último dia de mês completo]` | "R$ x sem UF neste mês não aparecem no mapa"; "o mês seguinte a dd/mm ainda recebe notas" |
| Texto alternativo | linhas do mês | as três UFs de maior gasto e a variação do recorte |

## Estados

- Carregando: esqueleto da maquete e dos cartões.
- Erro ou acesso negado: o mesmo `EstadoDoVisual` das outras páginas, por consulta. Se
  `maqueteUfMes` falhar, a maquete e o ranking mostram o erro, e os cartões continuam.
- Sem WebGL: aviso no lugar da maquete ("Seu navegador não mostra 3D. Os números estão nos
  cartões, no ranking e na série."), e o resto da página continua.

## Privacidade

Nenhuma consulta cita coluna de `Deputado` nem de `Fornecedor` (FR-012). O menor grão é UF × mês.

## Arquivos versionados

- `apps/app-gastos-parlamentares/src/paginas/maquete/malha-uf.json`: malha do IBGE (data-model).
- `tools/app/baixar_malha_uf.py`: baixa e prepara a malha; não roda no build.
- Rodapé da página: "sm-gastos · Despesas × UF × Calendário · malha das UFs: IBGE".
