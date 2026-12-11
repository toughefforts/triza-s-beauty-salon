param(
  [Parameter(Mandatory = $true)]
  [string]$BackupFile,
  [string]$DatabaseUrl = $env:DATABASE_URL
)

if (-not $DatabaseUrl) {
  Write-Error "DATABASE_URL is required."
  exit 1
}

if (-not (Test-Path -LiteralPath $BackupFile)) {
  Write-Error "Backup file not found: $BackupFile"
  exit 1
}

psql --dbname="$DatabaseUrl" --file="$BackupFile"
if ($LASTEXITCODE -ne 0) {
  Write-Error "Database restore failed."
  exit 1
}

Write-Host "Database restored from $BackupFile"
