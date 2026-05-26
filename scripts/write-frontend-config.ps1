param(
  [string]$StackName = "crud-dynamodb-rubrica",
  [string]$Region = "us-east-1"
)

$ErrorActionPreference = "Stop"

$outputsJson = aws cloudformation describe-stacks `
  --stack-name $StackName `
  --region $Region `
  --query "Stacks[0].Outputs" `
  --output json

$outputs = $outputsJson | ConvertFrom-Json
$apiUrl = ($outputs | Where-Object { $_.OutputKey -eq "ApiUrl" }).OutputValue

if (-not $apiUrl) {
  throw "No se encontro el output ApiUrl en el stack $StackName."
}

$config = @"
window.APP_CONFIG = {
  apiUrl: "$apiUrl"
};
"@

Set-Content -Path ".\frontend\config.js" -Value $config -Encoding UTF8
Write-Host "frontend/config.js actualizado con $apiUrl"
