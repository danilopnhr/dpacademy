param([Parameter(Mandatory)][string]$Pasta)  # rascunho TMDL: <pasta>/sm-gastos.SemanticModel
# Publica o rascunho TMDL no sm-gastos do ws-dev (updateDefinition) e pede um refresh completo, que
# reenquadra o modelo Direct Lake. Nunca publica em prd.
. "$PSScriptRoot/comum.ps1"
Assert-DpTenant
$ws = Get-DpWorkspaceDev
$id = Get-DpItemId "SemanticModel" "sm-gastos"
if (-not $id) { throw "sm-gastos não encontrado no ws-dev" }
$h = @{ Authorization = "Bearer $(Get-DpTokenFabric)" }
$partes = @(Get-DpPartes $Pasta)
"partes: $($partes.Count)"
$json = @{ definition = @{ parts = $partes } } | ConvertTo-Json -Depth 6
$r = Invoke-WebRequest -Method Post -Headers $h -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($json)) "https://api.fabric.microsoft.com/v1/workspaces/$ws/semanticModels/$id/updateDefinition"
$null = Wait-DpOperacao $r $h
"updateDefinition: ok"
$hp = @{ Authorization = "Bearer $(Get-DpTokenPowerBi)" }
$ds = "https://api.powerbi.com/v1.0/myorg/groups/$ws/datasets/$id"
$null = Invoke-WebRequest -Method Post -Headers $hp -ContentType "application/json" -Body '{"type":"full"}' "$ds/refreshes"
$limite = (Get-Date).AddMinutes(5)
do { Start-Sleep 10; $x = (Invoke-RestMethod -Headers $hp "$ds/refreshes?`$top=1").value[0] } while ($x.status -eq 'Unknown' -and (Get-Date) -lt $limite)
"refresh: $($x.status) $($x.startTime) $($x.serviceExceptionJson)"
