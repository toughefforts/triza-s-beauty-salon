param(
  [string]$BackupDir = ".\backups",
  [string]$DatabaseUrl = $env:DATABASE_URL
)

if (-not $DatabaseUrl) {
  Write-Error "DATABASE_URL is required."
  exit 1
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $BackupDir "trizas_salon_$timestamp.sql"

pg_dump --dbname="$DatabaseUrl" --no-owner --no-acl --file="$outFile"
if ($LASTEXITCODE -ne 0) {
  Write-Error "pg_dump failed."
  exit 1
}

Write-Host "Backup created at $outFile"
