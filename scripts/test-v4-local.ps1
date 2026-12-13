param([switch]$IncludePostgres)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
New-Item -ItemType Directory -Force -Path (Join-Path $root 'reports/private') | Out-Null
$python = Join-Path $root 'backend\.venv\Scripts\python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Run uv sync --project backend --locked first.' }
$vars = @('PYTHONPATH','SOCIAL_API_ENABLED','SOCIALONE_24TERM_ENABLED','SOCIALONE_V4_HTTPX','LOCALAPPDATA')
$previous = @{}
foreach ($name in $vars) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $env:PYTHONPATH = (Join-Path $root 'backend') + ';' + $root
    $env:SOCIAL_API_ENABLED = '0'
    $env:SOCIALONE_24TERM_ENABLED = '0'
    # Tests opt into a transport locally. An inherited runtime flag would
    # bypass the legacy tests' mocked urllib transport.
    Remove-Item Env:SOCIALONE_V4_HTTPX -ErrorAction SilentlyContinue
    # Stevedore (Bandit's plugin loader) writes its entry-point cache under
    # LOCALAPPDATA on Windows. Keep that cache inside this repo so restricted
    # local sessions do not hang on the user-profile cache directory.
    $env:LOCALAPPDATA = Join-Path $root '.local-tools\v4-bandit-localappdata'
    New-Item -ItemType Directory -Force -Path $env:LOCALAPPDATA | Out-Null
    if (!$IncludePostgres) {
        & $python -B -m unittest discover -s tests -v
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    & (Join-Path $root 'backend\.venv\Scripts\pyright.exe') -p backend --pythonpath $python
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    # Preserve the unfiltered scan report, including low-confidence heuristics.
    # Bandit exits 1 when any findings are present, so evaluate the release gate
    # separately at Medium+ severity and Medium+ confidence; never suppress IDs.
    & $python -m bandit -r backend/app --severity-level low --confidence-level low -f json -o reports/private/v4-local-bandit.json
    $banditFullExit = $LASTEXITCODE
    if ($banditFullExit -notin @(0,1)) { exit $banditFullExit }
    & $python -m bandit -r backend/app --severity-level medium --confidence-level medium -f json -o reports/private/v4-local-bandit-gate.json
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & (Join-Path $root 'backend\.venv\Scripts\ruff.exe') check --config backend/pyproject.toml backend/app backend/tests backend/migrations database/scripts tests/e2e
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    if ($IncludePostgres) {
        if ($env:SOCIALONE_REHEARSAL -ne '1') { throw 'Select an isolated PostgreSQL rehearsal before running write tests.' }
        & $python -B -m pytest backend/tests tests --cov=backend/app --cov=socialone --cov=game_topup --cov=server --cov=term24 --cov=access --cov=provider_payload --cov=provider_sync --cov-branch --cov-fail-under=85
    } else {
        & $python -B -m pytest backend/tests/test_read_only_transport.py
    }
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & pnpm --dir frontend lint
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & pnpm --dir frontend test
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & pnpm --dir frontend build
    exit $LASTEXITCODE
} finally {
    foreach ($name in $vars) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
}
