<#
.SYNOPSIS
  Roda as consultas do app-gastos-parlamentares contra o sm-gastos de dev e grava o resultado como
  evidência de paridade (feature 007, T012; quickstart §3).

.DESCRIPTION
  As consultas e o DAX vêm dos próprios arquivos do app (apps/app-gastos-parlamentares/src/consultas),
  montados por tools/app/consultas_app.mjs com os mesmos filtros que o app aplica. Cada consulta vai à
  API executeQueries do Power BI com a conta do az (AZURE_CONFIG_DIR do dpacademy). Sem GUID fixo:
  workspace de ci/environments.json, modelo pelo nome, tenant de $env:FABRIC_TENANT_ID.

  Saída: specs/007-gastos-app/evidencias/paridade-<pagina>[-<rotulo>].json (a maquete, em
  specs/008-gastos-maquete/evidencias/), com a data dos dados
  do modelo, os filtros, e para cada consulta o DAX, as colunas, as linhas e o tempo.

.PARAMETER Pagina
  emendas, calendario, confianca, comum ou maquete (feature 008; grava em specs/008-gastos-maquete/evidencias).

.PARAMETER Filtros
  Valores por coluna de filtro, como na página: @{ "'Função'[Função]" = @("Saúde") }.
  Cada consulta recebe só os filtros que declara.

.PARAMETER Rotulo
  Sufixo do arquivo quando há filtros (ex.: saude). Obrigatório com -Filtros, para um recorte não
  sobrescrever o arquivo sem filtro.

.EXAMPLE
  ./tools/app/conferir_paridade.ps1 -Pagina emendas
  ./tools/app/conferir_paridade.ps1 -Pagina emendas -Filtros @{ "'Função'[Função]" = @("Saúde") } -Rotulo saude
#>
param(
  [Parameter(Mandatory)] [ValidateSet("emendas", "calendario", "confianca", "comum", "maquete")] [string]$Pagina,
  [hashtable]$Filtros = @{},
  [ValidatePattern("^[a-z0-9-]+$")] [string]$Rotulo
)

. (Join-Path $PSScriptRoot "../relatorio/comum.ps1")

if ($Filtros.Count -gt 0 -and -not $Rotulo) { throw "com -Filtros, informe -Rotulo (ex.: saude)" }
if ($Filtros.Count -eq 0 -and $Rotulo) { throw "-Rotulo só vale com -Filtros" }

Assert-DpTenant
$modelo = Get-DpItemId -Tipo SemanticModel -Nome "sm-gastos"
if (-not $modelo) { throw "sm-gastos não encontrado no ws-dev" }
$url = "https://api.powerbi.com/v1.0/myorg/groups/$(Get-DpWorkspaceDev)/datasets/$modelo/executeQueries"
$cabecalho = @{ Authorization = "Bearer $(Get-DpTokenPowerBi)" }

# Consultas do app, com o DAX já filtrado
$arquivoFiltros = $null
try {
  if ($Filtros.Count -gt 0) {
    $arquivoFiltros = New-TemporaryFile
    $normalizados = @{}
    foreach ($coluna in $Filtros.Keys) { $normalizados[$coluna] = @($Filtros[$coluna]) }
    $normalizados | ConvertTo-Json -Depth 4 | Set-Content -Path $arquivoFiltros -Encoding utf8
  }
  $argumentos = @((Join-Path $PSScriptRoot "consultas_app.mjs"), $Pagina)
  if ($arquivoFiltros) { $argumentos += $arquivoFiltros.FullName }
  $json = & node @argumentos
  if ($LASTEXITCODE -ne 0) { throw "consultas_app.mjs falhou ($LASTEXITCODE)" }
}
finally {
  if ($arquivoFiltros) { Remove-Item $arquivoFiltros -Force }
}
$consultas = @($json | ConvertFrom-Json)
if ($consultas.Count -eq 0) { throw "nenhuma consulta da página $Pagina em apps/app-gastos-parlamentares/src/consultas" }

$colunasSemConsulta = $Filtros.Keys | Where-Object { $c = $_; -not ($consultas | Where-Object { $_.filtros.PSObject.Properties.Name -contains $c }) }
if ($colunasSemConsulta) { throw "nenhuma consulta da página $Pagina aceita filtro em: $($colunasSemConsulta -join ', ')" }

function Invoke-DpDax([string]$Dax) {
  $corpo = @{ queries = @(@{ query = $Dax }); serializerSettings = @{ includeNulls = $true } } | ConvertTo-Json -Depth 5
  $bytes = [Text.Encoding]::UTF8.GetBytes($corpo)
  $r = Invoke-RestMethod -Method Post -Uri $url -Headers $cabecalho -Body $bytes -ContentType "application/json; charset=utf-8"
  @($r.results[0].tables[0].rows)
}

$dataDosDados = (Invoke-DpDax 'EVALUATE ROW("d", [Texto da data dos dados])')[0].'[d]'

$resultados = foreach ($c in $consultas) {
  $relogio = [Diagnostics.Stopwatch]::StartNew()
  try {
    $linhas = @(Invoke-DpDax $c.dax)
    $erro = $null
  }
  catch {
    $linhas = @()
    $erro = if ($_.ErrorDetails.Message) { $_.ErrorDetails.Message } else { $_.Exception.Message }
  }
  $relogio.Stop()
  $colunas = if ($linhas.Count -gt 0) { @($linhas[0].PSObject.Properties.Name) } else { @() }
  Write-Host ("{0,-22} {1,5} linha(s) {2,6} ms{3}" -f $c.nome, $linhas.Count, $relogio.ElapsedMilliseconds, $(if ($erro) { "  ERRO" } else { "" }))
  [ordered]@{
    nome    = $c.nome
    filtros = $c.filtros
    dax     = $c.dax
    colunas = @($colunas)
    linhas  = @($linhas)
    ms      = $relogio.ElapsedMilliseconds
    erro    = $erro
  }
}

$saida = [ordered]@{
  quando       = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  modelo       = "sm-gastos (ws-dev-dpacademy)"
  dataDosDados = $dataDosDados
  pagina       = $Pagina
  filtros      = $Filtros
  consultas    = @($resultados)
}
$nome = if ($Rotulo) { "paridade-$Pagina-$Rotulo.json" } else { "paridade-$Pagina.json" }
# A maquete é da feature 008; as outras páginas, da 007.
$pasta = if ($Pagina -eq "maquete") { "specs/008-gastos-maquete/evidencias" } else { "specs/007-gastos-app/evidencias" }
New-Item -ItemType Directory -Force (Join-Path $script:Raiz $pasta) | Out-Null
$destino = Join-Path $script:Raiz "$pasta/$nome"
$saida | ConvertTo-Json -Depth 8 | Set-Content -Path $destino -Encoding utf8
Write-Host "gravado: $pasta/$nome ($dataDosDados)"
if ($resultados | Where-Object { $_.erro }) { throw "houve consulta com erro; veja o campo erro em $nome" }
