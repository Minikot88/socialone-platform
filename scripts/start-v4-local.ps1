param([ValidateRange(1024,65535)][int]$Port = 8000)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if ($Port -eq 8000) {
    & pwsh -NoProfile -File "$PSScriptRoot/main-local.ps1" -Action Resume
    exit $LASTEXITCODE
}
if ($Port -in 18014,18015) { throw 'Use the managed rollback or QA launcher for this port.' }
if (!$env:SOCIALONE_DATABASE_URL) { throw 'Set SOCIALONE_DATABASE_URL to the migrated local PostgreSQL instance.' }
$python = Join-Path $root 'backend\.venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Run uv sync --project backend --locked first.' }
if (!(Test-Path -LiteralPath 'frontend/dist/index.html')) { throw 'Run pnpm --dir frontend build first.' }
$env:SOCIALONE_HTTP_PORT = [string]$Port
$env:PYTHONPATH = Join-Path $root 'backend'
& $python -B -m uvicorn app.main:app --host 127.0.0.1 --port $Port --no-proxy-headers --no-access-log
exit $LASTEXITCODE
