# Routine development on the existing loopback Compose project.
[CmdletBinding()]
param([Parameter(Mandatory)][ValidateSet('Health','Status','Verify','UpdateBackend','RestartFrontend','Resume','Sync24Term','Sync24Social')][string]$Action)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$project='socialone-v4'
$writer=$null
$variables=@('SOCIALONE_DATABASE_URL','SOCIALONE_POSTGRES_PASSWORD','SOCIALONE_SHOP_KEY','SOCIALONE_V4_PORT','COMPOSE_PROFILES')
$prior=@{}
foreach ($key in $variables) { $prior[$key]=[Environment]::GetEnvironmentVariable($key,'Process') }

function Invoke-Docker {
    & docker.exe @args
    if ($LASTEXITCODE -ne 0) { throw "Local Docker failed ($LASTEXITCODE)." }
}

function Read-LocalCredential([string]$name) {
    $value=ConvertTo-SecureString (Get-Content -LiteralPath "data/v4-config/socialone-v4-test-$name.dpapi" -Raw).Trim()
    try { [Net.NetworkCredential]::new('',$value).Password } finally { $value.Dispose() }
}

Push-Location -LiteralPath $root
try {
    if ($env:DOCKER_HOST -or (Invoke-Docker context inspect --format '{{.Endpoints.docker.Host}}') -cnotin @('npipe:////./pipe/dockerDesktopLinuxEngine','npipe:////./pipe/docker_engine')) {
        throw 'Main requires local Docker Desktop.'
    }
    if ($Action -in 'Status','Verify') {
        Invoke-Docker ps --filter "label=com.docker.compose.project=$project" --format '{{.Names}} {{.Image}} {{.Status}}'
        if ($Action -eq 'Status') { return }
    }
    if ($Action -in 'Health','Verify') { & "$PSScriptRoot/health-v4-local.ps1"; return }

    $writer=[IO.File]::Open((Join-Path $root 'data/main-local.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
    $mount=Invoke-Docker inspect "$project-postgres-1" --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
    if ($mount -cne 'socialone-v4_main-0025-68f2c068') { throw 'Unexpected Main database volume.' }
    if ($Action -in 'UpdateBackend','Resume') {
        $revision=Invoke-Docker exec "$project-postgres-1" psql -X -w -U socialone_migrator -d socialone_db -Atqc 'SELECT version_num FROM alembic_version'
        if ($revision -cne '0032_social_catalog_rejected') { throw 'The selected backend requires Main schema 0032.' }
    }
    if ($Action -in 'Sync24Term','Sync24Social') {
        $module=if ($Action -eq 'Sync24Term') { 'sync_local' } else { 'social_sync' }
        Invoke-Docker exec "$project-backend-1" python -B -m "app.providers.$module"
        return
    }
    $compose=@('compose','--project-name',$project)
    foreach ($file in 'compose.yaml','compose.local8000.yaml','compose.integrated-local.yaml','compose.refresh-local.yaml','compose.local8000.sync.yaml') {
        $compose+=@('-f',$file)
    }
    $env:SOCIALONE_DATABASE_URL='postgresql+psycopg://socialone_app:' + (Read-LocalCredential 'app') + '@postgres/socialone_db'
    $env:SOCIALONE_POSTGRES_PASSWORD=Read-LocalCredential 'postgres'
    $env:SOCIALONE_SHOP_KEY=Read-LocalCredential 'shop'
    $env:SOCIALONE_V4_PORT='8000'
    $env:COMPOSE_PROFILES=''
    Invoke-Docker @compose config --quiet
    $services=switch ($Action) {
        'UpdateBackend' { 'backend'; 'worker'; 'scheduler' }
        'RestartFrontend' { 'renderer'; 'nginx' }
        'Resume' { 'backend'; 'worker'; 'scheduler'; 'renderer'; 'nginx' }
    }
    $force=@(if ($Action -eq 'RestartFrontend') { '--force-recreate' })
    Invoke-Docker @compose up --no-deps --no-build --pull never -d --wait --wait-timeout 95 @force @services
    & "$PSScriptRoot/health-v4-local.ps1"
} finally {
    foreach ($key in $variables) { [Environment]::SetEnvironmentVariable($key,$prior[$key],'Process') }
    if ($writer) { $writer.Dispose() }
    Pop-Location
}
