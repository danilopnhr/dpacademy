# Ferramentas do relatório `rpt-gastos-parlamentares`

Gerador do PBIR e scripts para publicar e conferir o relatório e o modelo no ws-dev (feature 006,
[ADR-006](../../docs/adr-006-relatorio-pbir-titulo-conclusao.md)). Nada aqui publica em produção:
produção só pelo PR `dev` → `main` e o `deploy-prd`.

| Arquivo | O que faz |
|---|---|
| `gerar_pbir.py` | Gera o rascunho PBIR completo (capa, páginas, visuais, navegação) numa pasta fora do repositório, na identidade DANPNHR (capa Dark Premium, páginas Light Editorial; guia em `.design system/`). |
| `tema-dpacademy.json` | Fonte do tema do relatório (paleta e fontes DANPNHR); o gerador o copia para o rascunho, e o app confere suas cores contra ele. |
| `publicar_rpt.ps1` | Publica o rascunho no ws-dev (`updateDefinition`; cria o relatório se ele não existir). |
| `publicar_sm.ps1` | Publica um rascunho TMDL do `sm-gastos` no ws-dev e pede o refresh que reenquadra o modelo. |
| `baixar_definicao.ps1` | Baixa a definição atual de um relatório ou modelo do ws-dev (só leitura). |
| `exportar_pdf.ps1` | Exporta uma página do relatório em PDF (pt-BR) para a conferência visual. |
| `comum.ps1` | Funções comuns: contexto `~/.azure-dpacademy`, conferência do tenant contra `$env:FABRIC_TENANT_ID` (a mesma variável do deploy; o id não fica no repositório), id do ws-dev em `ci/environments.json` e busca de itens pelo nome. |

## Fluxo de uma mudança no relatório

```powershell
# 1. editar gerar_pbir.py (páginas em PAGINAS, seções da navegação em SECOES) e gerar o rascunho
$saida = "$env:TEMP\rpt-rascunho"
.venv\Scripts\python -I tools\relatorio\gerar_pbir.py $saida <id do sm-gastos de dev>

# 2. testar o rascunho com o mesmo teste do CI
$env:DPACADEMY_RELATORIO_DIR = "$saida\rpt-gastos-parlamentares.Report"
.venv\Scripts\python -m pytest tests\unit\test_relatorio_gastos.py -q
#    (o teste do caminho relativo para o modelo só passa depois do commit da Git integration)

# 3. publicar no ws-dev e conferir cada página mudada em PDF
.\tools\relatorio\publicar_rpt.ps1 -Pasta "$saida\rpt-gastos-parlamentares.Report"
.\tools\relatorio\exportar_pdf.ps1 -Pagina por_deputado -Saida "$env:TEMP\por_deputado.pdf"

# 4. commit pela Git integration do ws-dev em dev (nunca editar workspace/ à mão)
```

O id do `sm-gastos` de dev vai só no `definition.pbir` do rascunho; a Git integration grava a
referência como caminho relativo (`../sm-gastos.SemanticModel`), e o `fabric-cicd` religa ao modelo
de produção.

Antes de editar o gerador, confira que ele reproduz o relatório commitado: gerar o rascunho e
comparar com `workspace/04-consumo/rpt-gastos-parlamentares.Report` (JSON igual em todos os arquivos, exceto o
`definition.pbir` e o `.platform`).

## Lições do PBIR

As armadilhas achadas na conferência em PDF estão no ADR-006 e na research R12 da 006 (botões,
cartões, formas finas, filtros de segmentador, fontes do serviço).
