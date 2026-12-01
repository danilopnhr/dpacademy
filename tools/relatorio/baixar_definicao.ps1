param(
  [Parameter(Mandatory)][ValidateSet('Report', 'SemanticModel')][string]$Tipo,
  [Parameter(Mandatory)][string]$Nome,     # ex.: rpt-gastos-parlamentares, sm-gastos
  [Parameter(Mandatory)][string]$Saida     # pasta fora do repositório; é recriada
)
# Baixa a definição atual de um item do ws-dev (getDefinition; TMDL para o modelo). Só leitura.
. "$PSScriptRoot/comum.ps1"
Assert-DpTenant
$ws = Get-DpWorkspaceDev
$id = Get-DpItemId $Tipo $Nome
if (-not $id) { throw "$Tipo $Nome não encontrado no ws-dev" }
$h = @{ Authorization = "Bearer $(Get-DpTokenFabric)" }
$colecao = if ($Tipo -eq 'Report') { 'reports' } else { 'semanticModels' }
$url = "https://api.fabric.microsoft.com/v1/workspaces/$ws/$colecao/$id/getDefinition"
if ($Tipo -eq 'SemanticModel') { $url += "?format=TMDL" }
$r = Invoke-WebRequest -Method Post -Headers $h $url
$loc = Wait-DpOperacao $r $h
$def = if ($loc) { Invoke-RestMethod -Headers $h "$loc/result" } else { $r.Content | ConvertFrom-Json }
if (Test-Path $Saida) { Remove-Item -Recurse -Force $Saida }
foreach ($p in $def.definition.parts) {
  $f = Join-Path $Saida $p.path
  New-Item -ItemType Directory -Force (Split-Path $f) | Out-Null
  [IO.File]::WriteAllBytes($f, [Convert]::FromBase64String($p.payload))
}
"ok: $($def.definition.parts.Count) partes em $Saida"
