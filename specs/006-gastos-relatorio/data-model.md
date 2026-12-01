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
Período                     (calculada, sem relacionamento; datas aplicadas ao Calendário nas medidas)
```

- Catorze tabelas: as doze da 005, "Verificações de qualidade" e a calculada "Período" (seletor
  de ano, trimestre ou mês da página "Variações").
- Medidas novas por página, em pastas de exibição: "Relatório" (comuns e cores de variação),
  "Página Emendas", "Página Calendário", "Página Variações", "Página Quem gasta", "Página Para
  onde vai", "Página Por deputado" e "Página Confiança". Em 2026-12-01 o modelo tem 97 medidas.
- Medidas de cor devolvem hexadecimal da paleta DataPin; medidas de texto devolvem frases
  completas para títulos, subtítulos e recortes.

## Regras das medidas

- Ano corrente vem da data dos dados (`Despesas[_carregado_em]`), não do relógio; o último ano
  completo é o anterior a ele (FR-008, R5).
- Janelas e comparações entre anos usam `REMOVEFILTERS('Calendário')` e definem os próprios anos,
  para não depender de filtros da página.
- Linhas informativas de `ctl_quality_checks` (`contagem`, `ligacao_autor`) não contam como
  verificação (R7).
- Medida vazia → texto vazio → cartão "sem dados", nunca erro.

## Relatório

| Página | Seção | Título | Visual principal | Filtros |
|---|---|---|---|---|
| Capa | — | fixo | três cartões com botão para cada seção | nenhum |
| Emendas | Visão geral | fixo, narrativo | colunas empilhadas por ano e grupo de emenda | função |
| Calendário | Visão geral | fixo, narrativo; subtítulo dinâmico | matriz mês × ano com cor por medida | partido, UF, tipo de despesa |
| Variações | Visão geral | fixo | colunas por período e linha da variação | tipo, partido, UF, periodicidade |
| Quem gasta | Por partido | dinâmico (`[Título dos rankings]`) | indicadores do ano e rankings de partidos e UFs | tipo, região, ano |
| Para onde vai | Por partido | dinâmico (`[Título de para onde vai]`) | tipos de despesa e emendas individuais por partido | partido e UF do deputado, ano |
| Por deputado | Por deputado | dinâmico (`[Título do deputado]`) | indicadores, cota mês a mês, tipos e emendas do deputado | deputado (seleção única), ano |
| Confiança no dado | Visão geral | dinâmico (`[Título da confiança]`) | barras de localidade e de situação do fornecedor | nenhum |

Navegação: a capa leva a cada seção; o rodapé de cada página mostra as abas da sua seção, e o
cabeçalho tem "← Capa". Só a capa aparece no painel de páginas do Power BI.

## Ciclo de atualização

```text
04:00 orquestrador → Bronze → Silver → Gold grava → reenquadra sm-gastos
                                                       ↓
                         relatório lê o modelo; [Data dos dados] = carga da noite
Gold reprovada → nada gravado → modelo e relatório ficam com a carga anterior;
                 cartão de qualidade mostra a reprovação da tentativa mais recente
```
