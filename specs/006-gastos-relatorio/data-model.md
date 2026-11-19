# Data Model: Relatório `rpt-gastos-parlamentares` do case gastos

A feature não cria nem altera tabelas da Gold. Muda o modelo semântico (uma tabela de leitura e
medidas) e cria o relatório. Contratos: [sm-gastos-medidas.md](./contracts/sm-gastos-medidas.md) e
[rpt-gastos-parlamentares.md](./contracts/rpt-gastos-parlamentares.md).

## Modelo `sm-gastos` depois da feature

```text
Calendário ─┬─< Despesas >─┬─ Deputado ─< Emendas >─┬─ Autor da emenda
            │              ├─ Partido               ├─ Tipo de emenda
            │              ├─ UF                    ├─ Função
            │              ├─ Tipo de despesa       └─ Localidade
            │              └─ Fornecedor
            └──────────────< Emendas (por ano)

Verificações de qualidade   (sem relacionamento; só leitura da última execução)
```

- Treze tabelas: as doze da 005 mais "Verificações de qualidade".
- Medidas novas por página, em pastas de exibição: "Relatório" (comuns), "Página Emendas", "Página
  Calendário" e "Página Confiança".
- Medidas de cor devolvem hexadecimal da paleta do design system; medidas de texto devolvem
  frases completas para títulos, subtítulos e recortes.

## Regras das medidas

- Ano corrente vem da data dos dados (`Despesas[_carregado_em]`), não do relógio; o último ano
  completo é o anterior a ele (FR-008, R5).
- Janelas e comparações entre anos usam `REMOVEFILTERS('Calendário')` e definem os próprios anos,
  para não depender de filtros da página.
- Linhas informativas de `ctl_quality_checks` (`contagem`, `ligacao_autor`) não contam como
  verificação (R7).
- Medida vazia → texto vazio → cartão "sem dados", nunca erro.

## Relatório

| Página | Título | Visual principal | Filtro |
|---|---|---|---|
| Emendas | fixo, narrativo | colunas empilhadas por ano e grupo de emenda | nenhum |
| Calendário | fixo, narrativo; subtítulo dinâmico | matriz mês × ano com cor por medida | tipo de despesa |
| Confiança no dado | dinâmico (`[Título da confiança]`) | barras de localidade e de situação do fornecedor | nenhum |

## Ciclo de atualização

```text
04:00 orquestrador → Bronze → Silver → Gold grava → reenquadra sm-gastos
                                                       ↓
                         relatório lê o modelo; [Data dos dados] = carga da noite
Gold reprovada → nada gravado → modelo e relatório ficam com a carga anterior;
                 cartão de qualidade mostra a reprovação da tentativa mais recente
```
