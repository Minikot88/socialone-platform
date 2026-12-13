param()

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$pgBin = Join-Path $repoRoot '.local-tools\v4-postgres\pgsql\bin'
$baseDir = Join-Path $repoRoot '.local-tools\care-test-run-20261211'
$port = 55445
$python = Join-Path $repoRoot '.local-tools\admin-python\cpython-3.12.10-windows-x86_64-none\python.exe'
$initdb = Join-Path $pgBin 'initdb.exe'
$pgCtl = Join-Path $pgBin 'pg_ctl.exe'
$postgres = Join-Path $pgBin 'postgres.exe'
$pgIsReady = Join-Path $pgBin 'pg_isready.exe'
$createdb = Join-Path $pgBin 'createdb.exe'
$psql = Join-Path $pgBin 'psql.exe'
$runDir = $null
$clusterLaunched = $false
$postgresProcess = $null
$originalEnv = @{}
$envNames = @(
    'PGPASSFILE', 'PGPASSWORD', 'SOCIALONE_CARE_TEST_DB', 'SOCIALONE_DATABASE_URL',
    'SOCIALONE_MIGRATION_DATABASE_URL', 'SOCIALONE_HTTP_PORT', 'PYTHONPATH'
)

foreach ($name in $envNames) { $originalEnv[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }

function Assert-OwnedDatabase([string]$database, [string]$dataDir) {
    $identitySql = "SELECT current_database(), current_setting('data_directory'), inet_server_addr(), inet_server_port()"
    $rows = @(& $psql -X -w -A -t -h 127.0.0.1 -p $port -U postgres -d $database -c $identitySql)
    if ($LASTEXITCODE -ne 0 -or $rows.Count -ne 1) { throw 'Could not verify the owned disposable PostgreSQL target.' }
    $parts = $rows[0] -split '\|', 4
    if ($parts.Count -ne 4 -or $parts[0] -ne $database -or $parts[2] -ne '127.0.0.1' -or [int]$parts[3] -ne $port) {
        throw 'PostgreSQL identity did not match the owned synthetic loopback database.'
    }
    $actualData = [IO.Path]::GetFullPath($parts[1]).TrimEnd('\')
    if (-not [string]::Equals($actualData, [IO.Path]::GetFullPath($dataDir).TrimEnd('\'), [StringComparison]::OrdinalIgnoreCase)) {
        throw 'PostgreSQL data directory did not match the owned synthetic cluster.'
    }
}

try {
    $sitePackages = Join-Path $repoRoot 'backend\.venv\Lib\site-packages'
    foreach ($path in @($initdb, $pgCtl, $postgres, $pgIsReady, $createdb, $psql, $python)) {
        if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Required local tool is missing: $path" }
    }
    if (-not (Test-Path -LiteralPath $sitePackages -PathType Container)) { throw "Required local packages are missing: $sitePackages" }
    $env:PYTHONPATH = @($repoRoot, (Join-Path $repoRoot 'backend'), $sitePackages) -join [IO.Path]::PathSeparator

    if (-not (Test-Path -LiteralPath $baseDir -PathType Container)) {
        New-Item -ItemType Directory -Path $baseDir | Out-Null
    }
    $baseResolved = (Resolve-Path -LiteralPath $baseDir).Path
    $expectedBase = [IO.Path]::GetFullPath((Join-Path $repoRoot '.local-tools\care-test-run-20261211')).TrimEnd('\')
    if (-not [string]::Equals($baseResolved.TrimEnd('\'), $expectedBase, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'The disposable Care PostgreSQL base path did not match the approved workspace path.'
    }

    $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
    if ($listeners.Count -gt 0) { throw "Approved disposable Care port $port is already occupied; refusing to touch its owner." }

    $runDir = Join-Path $baseResolved ('run-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $runDir | Out-Null
    $runResolved = (Resolve-Path -LiteralPath $runDir).Path
    if (-not $runResolved.StartsWith($baseResolved.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) {
        throw 'The disposable cluster path escaped its approved parent directory.'
    }

    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $acl = Get-Acl -LiteralPath $runResolved
    $acl.SetAccessRuleProtection($true, $false)
    $rule = [Security.AccessControl.FileSystemAccessRule]::new(
        $identity.User, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'
    )
    $acl.SetAccessRule($rule)
    Set-Acl -LiteralPath $runResolved -AclObject $acl

    $dataDir = Join-Path $runResolved 'data'
    $passwordFile = Join-Path $runResolved 'init-password.tmp'
    $passFile = Join-Path $runResolved 'pgpass.conf'
    $serverOut = Join-Path $runResolved 'postgres.out.log'
    $serverErr = Join-Path $runResolved 'postgres.err.log'
    $bytes = [byte[]]::new(32)
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $password = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    [Array]::Clear($bytes, 0, $bytes.Length)

    Set-Content -LiteralPath $passwordFile -Value $password -NoNewline -Encoding ascii
    Set-Content -LiteralPath $passFile -Value "127.0.0.1:${port}:*:postgres:$password" -NoNewline -Encoding ascii
    Remove-Variable password

    & $initdb -D $dataDir -U postgres "--pwfile=$passwordFile" --auth-local=trust --auth-host=scram-sha-256 --encoding=UTF8 --no-instructions
    if ($LASTEXITCODE -ne 0) { throw "initdb failed with exit code $LASTEXITCODE." }
    Remove-Item -LiteralPath $passwordFile -Force

    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    $env:PGPASSFILE = $passFile
    $postgresProcess = Start-Process -FilePath $postgres `
        -ArgumentList @("-D `"$dataDir`"", '-h 127.0.0.1', "-p $port") `
        -WindowStyle Hidden -PassThru -RedirectStandardOutput $serverOut -RedirectStandardError $serverErr
    $clusterLaunched = $true
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        if ($postgresProcess.HasExited) { throw 'The owned disposable PostgreSQL process exited during startup.' }
        & $pgIsReady -h 127.0.0.1 -p $port -U postgres -d postgres | Out-Null
        if ($LASTEXITCODE -eq 0) { $ready = $true; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw 'The owned disposable PostgreSQL cluster did not become ready on its loopback port.' }

    Assert-OwnedDatabase 'postgres' $dataDir
    & $createdb -w -h 127.0.0.1 -p $port -U postgres --owner=postgres socialone_db
    if ($LASTEXITCODE -ne 0) { throw "Creating the owned synthetic database failed (exit $LASTEXITCODE)." }
    Assert-OwnedDatabase 'socialone_db' $dataDir

    $url = "postgresql+psycopg://postgres:$(Get-Content -LiteralPath $passFile -Raw | ForEach-Object { ($_ -split ':', 5)[4] })@127.0.0.1:$port/socialone_db"
    $env:SOCIALONE_CARE_TEST_DB = '1'
    $env:SOCIALONE_DATABASE_URL = $url
    $env:SOCIALONE_MIGRATION_DATABASE_URL = $url
    $env:SOCIALONE_HTTP_PORT = '18045'

    Push-Location (Join-Path $repoRoot 'backend')
    try {
        & $python -m alembic -c alembic.ini upgrade head
        if ($LASTEXITCODE -ne 0) { throw "Alembic upgrade failed on the verified disposable database (exit $LASTEXITCODE)." }
    }
    finally { Pop-Location }

    Push-Location $repoRoot
    try {
        & $python -m pytest -q -p no:cacheprovider backend/tests/test_care_policy.py
        if ($LASTEXITCODE -ne 0) { throw "Customer Care tests failed (exit $LASTEXITCODE)." }
    }
    finally { Pop-Location }

    Write-Output 'Customer Care isolated PostgreSQL test command completed.'
}
finally {
    foreach ($name in $envNames) { [Environment]::SetEnvironmentVariable($name, $originalEnv[$name], 'Process') }

    if ($clusterLaunched -and $postgresProcess -and -not $postgresProcess.HasExited) {
        & $pgCtl -D (Join-Path $runDir 'data') -m fast -w -t 30 stop | Out-Null
        if ($LASTEXITCODE -ne 0) {
            $process = Get-CimInstance Win32_Process -Filter "ProcessId=$($postgresProcess.Id)" -ErrorAction SilentlyContinue
            if (-not $process -or $process.ExecutablePath -ne $postgres -or $process.CommandLine -notlike "*$(Join-Path $runDir 'data')*") {
                throw 'Could not prove ownership of the remaining PostgreSQL process; preserving its directory and credentials.'
            }
            Stop-Process -Id $postgresProcess.Id -Force
            Wait-Process -Id $postgresProcess.Id -Timeout 10 -ErrorAction SilentlyContinue
            if (-not $postgresProcess.HasExited) { throw 'Could not stop the owned disposable PostgreSQL process; preserving its directory and credentials.' }
        }
        $clusterLaunched = $false
    }

    if ($runDir -and (Test-Path -LiteralPath $runDir -PathType Container)) {
        $baseResolved = (Resolve-Path -LiteralPath $baseDir).Path.TrimEnd('\')
        $runResolved = (Resolve-Path -LiteralPath $runDir).Path
        if (-not $runResolved.StartsWith($baseResolved + '\', [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Refusing cleanup because the disposable cluster path escaped its approved directory.'
        }
        Remove-Item -LiteralPath $runResolved -Recurse -Force
    }
}
