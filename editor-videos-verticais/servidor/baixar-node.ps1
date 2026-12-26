# Baixa o Node.js oficial (um arquivo só) para dentro da pasta do editor e confere se chegou inteiro.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$versao = 'v22.24.0'; $url = "https://nodejs.org/dist/$versao/win-x64/node.exe"; $soma = 'f691be7921d1e32d13307f3ed4ef16958d2ea36b69586c5a51043cbd220ca825'
$pasta = Join-Path $PSScriptRoot '..\programas\node'; $alvo = Join-Path $pasta 'node.exe'; $parcial = "$alvo.parcial"
Write-Host ''; Write-Host '  Primeira vez: baixando o Node.js (87 MB). Pode levar alguns minutos.'
try {
  New-Item -ItemType Directory -Force -Path $pasta | Out-Null
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $parcial
  if ((Get-FileHash -Algorithm SHA256 -LiteralPath $parcial).Hash.ToLower() -ne $soma) { throw 'o arquivo chegou diferente do original' }
  Move-Item -Force -LiteralPath $parcial -Destination $alvo; Write-Host '  Node.js: pronto'
} catch { Remove-Item -Force -ErrorAction SilentlyContinue -LiteralPath $parcial; Write-Host "  Motivo: $($_.Exception.Message)"; exit 1 }
