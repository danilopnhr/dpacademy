param(
  [Parameter(Mandatory)][string]$Pagina,   # nome interno da página, ex.: por_deputado
  [Parameter(Mandatory)][string]$Saida,    # arquivo .pdf fora do repositório
  [string]$Filtro = ""                     # filtro de URL, ex.: Per_x00ed_odo/Periodicidade eq 'Mês'
)
# Exporta uma página do rpt-gastos-parlamentares do ws-dev em PDF (pt-BR) para a conferência visual.
# O PDF mostra os visuais, não testa cliques de botões.
. "$PSScriptRoot/comum.ps1"
Assert-DpTenant
$ws = Get-DpWorkspaceDev
$id = Get-DpItemId "Report" "rpt-gastos-parlamentares"
if (-not $id) { throw "rpt-gastos-parlamentares não encontrado no ws-dev" }
$hp = @{ Authorization = "Bearer $(Get-DpTokenPowerBi)" }
$r = "https://api.powerbi.com/v1.0/myorg/groups/$ws/reports/$id"
$cfg = @{ settings = @{ locale = "pt-BR" }; pages = @(@{ pageName = $Pagina }) }
if ($Filtro) { $cfg.reportLevelFilters = @(@{ filter = $Filtro }) }
$corpo = @{ format = "PDF"; powerBIReportConfiguration = $cfg } | ConvertTo-Json -Depth 6
$e = Invoke-RestMethod -Method Post -Headers $hp -ContentType "application/json" -Body $corpo "$r/ExportTo"
$limite = (Get-Date).AddMinutes(6)
do { Start-Sleep 8; $st = Invoke-RestMethod -Headers $hp "$r/exports/$($e.id)" } while ($st.status -in 'NotStarted', 'Running' -and (Get-Date) -lt $limite)
if ($st.status -ne 'Succeeded') { throw "exportação $($st.status): $($st.error | ConvertTo-Json -Compress)" }
New-Item -ItemType Directory -Force (Split-Path $Saida) | Out-Null
Invoke-WebRequest -Headers $hp "$r/exports/$($e.id)/file" -OutFile $Saida
"ok: $Saida"
