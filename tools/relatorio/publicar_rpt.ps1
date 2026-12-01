param([Parameter(Mandatory)][string]$Pasta)  # rascunho gerado: <saída>/rpt-gastos-parlamentares.Report
# Publica o rascunho PBIR do rpt-gastos-parlamentares no ws-dev: updateDefinition se o relatório
# existe, criação se não existe. Nunca publica em prd (prd só pelo deploy do CI).
. "$PSScriptRoot/comum.ps1"
Assert-DpTenant
$ws = Get-DpWorkspaceDev
$h = @{ Authorization = "Bearer $(Get-DpTokenFabric)" }
$partes = @(Get-DpPartes $Pasta)
"partes: $($partes.Count)"
$id = Get-DpItemId "Report" "rpt-gastos-parlamentares"
if ($id) {
  $url = "https://api.fabric.microsoft.com/v1/workspaces/$ws/reports/$id/updateDefinition"
  $corpo = @{ definition = @{ parts = $partes } }
} else {
  $url = "https://api.fabric.microsoft.com/v1/workspaces/$ws/reports"
  $corpo = @{ displayName = "rpt-gastos-parlamentares"; description = "Relatório do case gastos (feature 006)"
              definition = @{ parts = $partes } }
}
$json = $corpo | ConvertTo-Json -Depth 6
$r = Invoke-WebRequest -Method Post -Headers $h -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($json)) $url
$null = Wait-DpOperacao $r $h
"ok: $(if ($id) { 'atualizado' } else { 'criado' }) no ws-dev"
