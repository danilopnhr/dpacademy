# Funções comuns dos scripts de tools/relatorio (carregar com ". $PSScriptRoot/comum.ps1").
# Só o ws-dev: o id vem de ci/environments.json, e os itens são achados pelo nome.
$ErrorActionPreference = "Stop"
$env:AZURE_CONFIG_DIR = Join-Path $HOME ".azure-dpacademy"
$script:Raiz = Resolve-Path (Join-Path $PSScriptRoot "../..")

function Assert-DpTenant {
  # O id do tenant não fica no repositório: vem de FABRIC_TENANT_ID, a mesma variável do deploy.
  if (-not $env:FABRIC_TENANT_ID) { throw "defina `$env:FABRIC_TENANT_ID com o id do tenant do dpacademy" }
  if ((az account show --query tenantId -o tsv) -ne $env:FABRIC_TENANT_ID) { throw "az fora do tenant do dpacademy" }
}

function Get-DpTokenFabric { az account get-access-token --resource https://api.fabric.microsoft.com --query accessToken -o tsv }

function Get-DpTokenPowerBi { az account get-access-token --resource https://analysis.windows.net/powerbi/api --query accessToken -o tsv }

function Get-DpWorkspaceDev {
  (Get-Content (Join-Path $script:Raiz "ci/environments.json") -Raw | ConvertFrom-Json).dev.workspace_id
}

function Get-DpItemId([string]$Tipo, [string]$Nome) {
  # Tipo: Report ou SemanticModel. Devolve $null quando o item não existe.
  $h = @{ Authorization = "Bearer $(Get-DpTokenFabric)" }
  $itens = (Invoke-RestMethod -Headers $h "https://api.fabric.microsoft.com/v1/workspaces/$(Get-DpWorkspaceDev)/items?type=$Tipo").value
  ($itens | Where-Object displayName -eq $Nome).id
}

function Wait-DpOperacao($Resposta, $Cabecalho) {
  # Acompanha uma operação longa do Fabric (202 + Location) e devolve o estado final.
  if ($Resposta.StatusCode -ne 202) { return $null }
  $loc = $Resposta.Headers.Location | Select-Object -First 1
  do { Start-Sleep 3; $o = Invoke-RestMethod -Headers $Cabecalho "$loc" } while ($o.status -in 'Running', 'NotStarted')
  if ($o.status -ne 'Succeeded') { throw "operação $($o.status): $($o.error | ConvertTo-Json -Compress -Depth 6)" }
  $loc
}

function Get-DpPartes([string]$Pasta) {
  # Partes da definição (todos os arquivos menos .platform), em base64.
  $base = (Resolve-Path $Pasta).Path
  Get-ChildItem -Path $base -Recurse -File | Where-Object { $_.Name -ne ".platform" } | ForEach-Object {
    @{ path = $_.FullName.Substring($base.Length + 1).Replace("\", "/")
       payload = [Convert]::ToBase64String([IO.File]::ReadAllBytes($_.FullName)); payloadType = "InlineBase64" }
  }
}
