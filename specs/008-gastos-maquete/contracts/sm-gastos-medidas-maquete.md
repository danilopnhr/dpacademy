# Contrato: medidas novas do `sm-gastos` para a página "Brasil em maquete"

Complementa os contratos de medidas da 005 e da 006, que continuam valendo: nenhuma tabela,
coluna, relacionamento ou medida existente muda. As medidas novas ficam na tabela `Despesas`, pasta
"Página Maquete". As definições DAX foram verificadas com `DEFINE MEASURE` em 2026-12-07
(research R2) e podem ser ajustadas na implementação; os nomes, a tabela, a pasta e os formatos
são o contrato.

| Medida | Definição | Formato |
|---|---|---|
| `Gasto acumulado no ano` | `IF(MAX('Calendário'[Data]) <= [Último dia de mês completo], CALCULATE([Gasto líquido], DATESYTD('Calendário'[Data])))` | `R$ #,##0` |
| `Acumulado no ano até o mês, variação` | `VAR ant = CALCULATE([Gasto acumulado no ano], DATEADD('Calendário'[Data], -1, YEAR))` / `RETURN IF(MAX('Calendário'[Data]) <= [Último dia de mês completo] && ant > 0, DIVIDE([Gasto acumulado no ano] - ant, ant))` | `▲ 0%;▼ 0%;0%` |
| `Gasto sem UF` | `CALCULATE([Gasto líquido], UF[UF] = "Não informado")` | `R$ #,##0` |

Regras:

- **Base do ano anterior:** a variação do acumulado compara janeiro até o mês com janeiro até o
  mesmo mês do ano anterior. Ela fica em branco em 2019 e depois do último mês completo.
- **Cálculo de `[Gasto acumulado no ano]` no mês de referência:** a guarda do último mês completo
  é avaliada no contexto atual. A medida chamada pela variação, deslocada para o ano anterior, cai
  sempre antes do último mês completo.
- **"Não informado":** é o valor de `UF[UF]` para despesa sem UF na `dim_uf` (Gold, 005).

## Publicação

1. Rascunho TMDL com as três medidas, publicado no `sm-gastos` do ws-dev com
   `tools/relatorio/publicar_sm.ps1`, que faz `updateDefinition` e refresh.
2. Commit pela Git integration do ws-dev, que traz `workspace/04-consumo/sm-gastos.SemanticModel/` para o
   repositório (Princípio III). `workspace/` nunca é editado à mão.
3. Nenhuma publicação em prd nesta feature. As medidas chegam a prd no próximo release `dev` →
   `main`, sem efeito no relatório, que não as usa.
