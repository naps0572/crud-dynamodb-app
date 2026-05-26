param(
  [string]$StackName = "crud-dynamodb-rubrica",
  [string]$Region = "us-east-1"
)

$ErrorActionPreference = "Stop"

.\scripts\write-frontend-config.ps1 -StackName $StackName -Region $Region

$outputsJson = aws cloudformation describe-stacks `
  --stack-name $StackName `
  --region $Region `
  --query "Stacks[0].Outputs" `
  --output json

$outputs = $outputsJson | ConvertFrom-Json
$bucket = ($outputs | Where-Object { $_.OutputKey -eq "FrontendBucketName" }).OutputValue
$frontendUrl = ($outputs | Where-Object { $_.OutputKey -eq "FrontendUrl" }).OutputValue

if (-not $bucket) {
  throw "No se encontro el bucket del frontend en el stack $StackName."
}

aws s3 sync .\frontend "s3://$bucket" --delete --region $Region

Write-Host "Frontend publicado en $frontendUrl"
