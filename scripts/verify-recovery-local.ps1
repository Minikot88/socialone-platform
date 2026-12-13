[CmdletBinding()]
param(
    [ValidateSet(8000, 18014, 18015)]
    [int[]]$Ports = @(8000, 18014, 18015),
    [string]$BackupPath,
    [ValidatePattern('^[A-Fa-f0-9]{64}$')]
    [string]$ExpectedBackupSha256,
    [string]$OutFile = 'reports/private/closure-1212/a22-recovery-verification.json'
)

# Read-only local recovery preflight. Makes HTTP GET requests only; it does not
# invoke Docker, connect to a database, change services, or inspect credentials.
$ErrorActionPreference = 'Stop'
$results = [System.Collections.Generic.List[object]]::new()
$failed = $false

foreach ($port in $Ports) {
    $listener = $null
    $notLocal = $false
    try {
        $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction Stop)
        $notLocal = [bool]($listeners | Where-Object { $_.LocalAddress -notin @('127.0.0.1','::1') })
        $listener = $listeners | Where-Object { $_.LocalAddress -eq '127.0.0.1' } | Select-Object -First 1
    } catch {
        # CIM can be unavailable in managed shells; netstat is a read-only fallback.
        $netstatRows = & netstat.exe -ano -p tcp 2>$null
        foreach ($row in $netstatRows) {
            if ($row -match '^\s*TCP\s+(\S+):(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$' -and
                [int]$Matches[2] -eq $port) {
                if ($Matches[1] -notin @('127.0.0.1', '[::1]', '::1')) { $notLocal=$true; continue }
                if ($Matches[1] -ne '127.0.0.1') { continue }
                $address = $Matches[1].Trim('[', ']')
                $listener = [pscustomobject]@{ LocalAddress = $address; OwningProcess = [int]$Matches[3] }
            }
        }
    }
    $listenState = if ($listener) { 'loopback-listening' } else { 'not-listening' }
    $ownerPid = if ($listener) { [int]$listener.OwningProcess } else { $null }
    $processName = $null
    if ($ownerPid) {
        try { $processName = (Get-Process -Id $ownerPid -ErrorAction Stop).ProcessName } catch { $processName = 'unavailable' }
    }

    $base = if ($port -eq 8000) { 'http://localhost:8000' } else { "http://127.0.0.1:$port" }
    $api = $null; $page = $null; $apiError = $null; $pageError = $null
    $publicPath = if ($port -eq 8000) {'/'} else {'/v4/th/'}
    if (!$notLocal) {
        try { $api = Invoke-RestMethod -Uri "$base/api/v1/ready" -Method Get -TimeoutSec 5 -MaximumRedirection 0 }
        catch { $apiError = $_.Exception.GetType().Name }
        try { $page = Invoke-WebRequest -Uri "$base$publicPath" -Method Get -TimeoutSec 8 -MaximumRedirection 0 }
        catch { $pageError = $_.Exception.GetType().Name }
    }

    $expectedFixtures = ($port -eq 18015)
    $checks = [ordered]@{
        listener = [bool]($listener -and !$notLocal -and $processName -and $processName -ne 'unavailable')
        readiness = [bool]($api -and $api.application -eq 'SocialOne' -and $api.status -eq 'ok' -and $api.database -eq 'postgresql')
        expectedFixtureBoundary = [bool]($api -and $api.fixtures -is [bool] -and [bool]$api.fixtures -eq $expectedFixtures)
        publicPage = [bool]($page -and [int]$page.StatusCode -eq 200 -and $page.Content.Contains('id="app"') -and ($port -eq 18015 -or $page.Content.Contains('id="__PUBLIC_DATA__"')))
        noindex = [bool]($page -and $page.Headers['X-Robots-Tag'] -match 'noindex')
        noRedirect = [bool]($api -and $page -and $page.BaseResponse.RequestMessage.RequestUri.AbsoluteUri -eq "$base$publicPath")
    }
    $portPassed = ($checks.Values -notcontains $false)
    if (-not $portPassed) { $failed = $true }
    $results.Add([pscustomobject]@{
        port = $port
        expectedRole = if ($port -eq 8000) { 'main' } elseif ($port -eq 18014) { 'previous' } else { 'qa' }
        listenAddress = if ($listener) { $listener.LocalAddress } else { $null }
        owningPid = $ownerPid
        process = $processName
        application = if ($api) { $api.application } else { $null }
        database = if ($api) { $api.database } else { $null }
        page = "$base$publicPath"
        revision = if ($api) { $api.revision } else { $null }
        fixtures = if ($api) { [bool]$api.fixtures } else { $null }
        checks = $checks
        errors = @(@($apiError, $pageError) | Where-Object { $_ })
        status = if ($portPassed) { 'PASS' } else { 'FAIL' }
    })
}

$backupResult = $null
if ($BackupPath) {
    $backupChecks = [ordered]@{ exists = $false; sha256Matches = $false; pgRestoreCatalog = 'NOT_CHECKED' }
    $actualHash = $null; $length = $null; $catalogCount = $null; $dataCount = $null; $databaseName = $null
    if (Test-Path -LiteralPath $BackupPath -PathType Leaf) {
        $backupChecks.exists = $true
        $file = Get-Item -LiteralPath $BackupPath
        $length = $file.Length
        $actualHash = (Get-FileHash -LiteralPath $BackupPath -Algorithm SHA256).Hash
        if ($ExpectedBackupSha256) { $backupChecks.sha256Matches = ($actualHash -eq $ExpectedBackupSha256.ToUpperInvariant()) }
        $pgRestore = Get-Command (Join-Path $PSScriptRoot '../.local-tools/v4-postgres/pgsql/bin/pg_restore.exe') -ErrorAction SilentlyContinue
        if (!$pgRestore) { $pgRestore = Get-Command pg_restore -ErrorAction SilentlyContinue }
        if ($pgRestore) {
            $listing = & $pgRestore.Source --list $BackupPath 2>$null
            if ($LASTEXITCODE -eq 0) {
                $backupChecks.pgRestoreCatalog = 'PASS'
                $catalogCount = @($listing | Where-Object { $_ -match '^\s*\d+;\s' }).Count
                $dataCount = @($listing | Where-Object { $_ -match '^\s*\d+;\s+\d+\s+\d+\s+TABLE DATA\s' }).Count
                $dbLine = $listing | Where-Object { $_ -match 'Database:|dbname:' } | Select-Object -First 1
                if ($dbLine -match '(?:Database|dbname):\s*(.+)$') { $databaseName = $Matches[1].Trim() }
            } else { $backupChecks.pgRestoreCatalog = 'FAIL' }
        } else { $backupChecks.pgRestoreCatalog = 'UNAVAILABLE' }
    }
    if (-not $backupChecks.exists -or ($ExpectedBackupSha256 -and -not $backupChecks.sha256Matches) -or $backupChecks.pgRestoreCatalog -ne 'PASS' -or $catalogCount -lt 1 -or $dataCount -lt 1 -or $databaseName -cne 'socialone_db') { $failed = $true }
    $backupResult = [pscustomobject]@{
        path = (Resolve-Path -LiteralPath $BackupPath -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Path -ErrorAction SilentlyContinue)
        bytes = $length
        sha256 = $actualHash
        expectedSha256 = if ($ExpectedBackupSha256) { $ExpectedBackupSha256.ToUpperInvariant() } else { $null }
        database = $databaseName
        catalogEntries = $catalogCount
        tableDataEntries = $dataCount
        checks = $backupChecks
    }
}
elseif ($ExpectedBackupSha256) { throw 'ExpectedBackupSha256 requires BackupPath.' }

$receipt = [pscustomobject]@{
    schemaVersion = 1
    observedAtUtc = [DateTime]::UtcNow.ToString('o')
    mode = 'read-only-local-recovery-preflight'
    ports = @($results)
    backup = $backupResult
    status = if ($failed) { 'FAIL' } else { 'PASS' }
}
$destination = Join-Path (Get-Location) $OutFile
$parent = Split-Path -Parent $destination
New-Item -ItemType Directory -Path $parent -Force | Out-Null
$receipt | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $destination -Encoding utf8
$receipt | ConvertTo-Json -Depth 8
if ($failed) { exit 1 }
