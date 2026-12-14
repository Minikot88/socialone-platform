# Dedicated isolated PostgreSQL and API only. Run in a child pwsh process.
param(
    [Parameter(Mandatory)][ValidateSet('Provision','InitializeDb','UpgradeDb','Snapshot','StartDb','StopDb','VerifyDb','Start','Health','Stop','RecoverOrphan','Regression','SecurityRegression','SocialCatalog','Browser','BuyerReceipts','Responsive','Commerce','ControlCenter','ControlCenterFocus','SourceFlow','SourceAudit','FunctionalRoles','FunctionalActions','Functional','SyncCatalog','PreviewMedia')]
    [string]$Action,
    [ValidatePattern('^[a-z0-9][a-z0-9-]{1,62}$')][string]$RunId,
    [ValidateSet('analytics','seo','page','banner')][string[]]$Only
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$python = Join-Path $root 'backend\.venv\Scripts\python.exe'
$credentials = Join-Path $root 'data\v4-config\qa-native-18015'
function Read-RehearsalKey([string]$Name) {
    $file = Join-Path $credentials "$Name.dpapi"
    if ($Action -eq 'Provision' -and !(Test-Path -LiteralPath $file)) {
        $random = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        $key = ConvertTo-SecureString $random -AsPlainText -Force
        try { ConvertFrom-SecureString $key | Set-Content -LiteralPath $file -Encoding ascii }
        finally { $key.Dispose() }
    }
    $key = ConvertTo-SecureString (Get-Content -LiteralPath $file -Raw).Trim()
    try { return [Net.NetworkCredential]::new('', $key).Password }
    finally { $key.Dispose() }
}
function Invoke-QACommand {
    if ($Action -eq 'Regression') { Write-Host "QA Regression stage: $($args[0])" }
    # Windows venv python.exe is a short redirector process. Calling it through
    # PowerShell's native-argument marshalling can leave the parent waiting
    # without a child process in restricted runners. Start the exact executable
    # with ProcessStartInfo, inherit only this already-guarded QA environment,
    # and wait for its real exit code.
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.FileName = $python
    $start.WorkingDirectory = $root
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.ArgumentList.Add('-B')
    foreach ($argument in $args) { $start.ArgumentList.Add([string]$argument) }
    $process = [Diagnostics.Process]::new()
    $process.StartInfo = $start
    if (!$process.Start()) { throw "QA $Action could not start its verified local worker." }
    $process.WaitForExit()
    $exitCode = $process.ExitCode
    $process.Dispose()
    if ($exitCode -ne 0) { throw "QA $Action stopped (exit $exitCode)" }
}
$restore = @{}
$qaEnvironment = $false
# All local writers share one verified QA cluster and exercise marker. Prevent a
# second runner (including a restart) from invalidating in-flight evidence.
$qaMutex = $null
$qaWriter = $null
$qaOwner = $false
Push-Location -LiteralPath $root
try {
    if ($Action -eq 'RecoverOrphan') {
        # The Python recovery command acquires the QA writer mutex and exclusive
        # lock itself. It needs no DB URL, DPAPI key, or provider configuration.
        foreach ($name in @((Get-ChildItem Env:).Name | Where-Object { $_ -match '^(SOCIAL|PG|TERM24_|PYTHON)' })) {
            $restore[$name] = [Environment]::GetEnvironmentVariable($name)
            [Environment]::SetEnvironmentVariable($name,$null)
        }
        $env:PYTHONPATH = "$root\backend;$root"
        $env:PYTHONUTF8 = '1'
        $qaEnvironment = $true
        Invoke-QACommand scripts/qa_runtime.py recover-orphan
        return
    }
    if ($Action -notin 'Health','VerifyDb') {
        $qaMutex = [Threading.Mutex]::new($false, 'Local\SocialOne-QA-18015-55433')
        try { $qaOwner = $qaMutex.WaitOne(0) }
        catch [Threading.AbandonedMutexException] { $qaOwner = $true }
        if (!$qaOwner) { throw 'SocialOne QA 18015 is busy. Retry when the active operation finishes.' }
        # Local mutexes can be isolated by the Windows runner session. Hold an
        # exclusive handle in the same workspace until the child has exited.
        # An empty lock file left after a crash is harmless. Never delete a peer's lock.
        $lockDirectory = Join-Path $root '.local-tools\qa-runtime'
        [void][IO.Directory]::CreateDirectory($lockDirectory)
        $lockPath = Join-Path $lockDirectory 'writer-18015-55433.lock'
        try {
            $qaWriter = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate,
                [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
        } catch [IO.IOException] {
            throw 'Cannot lock SocialOne QA 18015. Check for an active QA operation before retrying.'
        }
    }
    foreach ($name in @((Get-ChildItem Env:).Name | Where-Object { $_ -match '^(SOCIAL|PG|TERM24_|PYTHON)' })) {
        $restore[$name] = [Environment]::GetEnvironmentVariable($name)
        [Environment]::SetEnvironmentVariable($name,$null)
    }
    $qaEnvironment = $true
    $env:PYTHONPATH = "$root\backend;$root"
    $env:PYTHONUTF8 = '1'
    if ($Action -in 'Health','Stop') {
        Invoke-QACommand scripts/qa_runtime.py $Action.ToLowerInvariant()
        return
    }
    if ($Action -eq 'Provision') {
        if (Test-Path -LiteralPath '.local-tools\v4-postgres\qa-resume-18015') { throw 'Existing QA cluster preserved.' }
        if (!(Test-Path -LiteralPath $credentials)) {
            New-Item -Type Directory -Path $credentials -ErrorAction Stop | Out-Null
        }
    }
    $env:SOCIALONE_REHEARSAL = '1'
    $env:SOCIALONE_FIXTURES = '1'
    $env:SOCIALONE_DEMO = '1'
    $env:SOCIALONE_HTTP_PORT = '18015'
    $env:SOCIAL_API_ENABLED = '0'
    $env:SOCIALONE_24TERM_ENABLED = '0'
    $target = '127.0.0.1:55433/socialone_r2_rehearsal'
    $env:SOCIALONE_MIGRATION_DATABASE_URL = 'postgresql+psycopg://socialone_migrator:' + (Read-RehearsalKey 'postgres') + '@' + $target
    if ($Action -eq 'Snapshot') {
        Invoke-QACommand scripts/native_rehearsal.py snapshot
        return
    }
    $env:SOCIALONE_DATABASE_URL = 'postgresql+psycopg://socialone_app:' + (Read-RehearsalKey 'app') + '@' + $target
    $env:SOCIALONE_SHOP_KEY = Read-RehearsalKey 'shop'
    switch ($Action) {
        Provision {
            $stage = Join-Path $credentials ([Guid]::NewGuid().ToString('N'))
            $access = [Security.AccessControl.DirectorySecurity]::new()
            $access.SetAccessRuleProtection($true,$false)
            $access.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
                [Security.Principal.WindowsIdentity]::GetCurrent().User,'FullControl',
                'ContainerInherit,ObjectInherit','None','Allow'))
            [IO.FileSystemAclExtensions]::Create([IO.DirectoryInfo]::new($stage),$access)
            try {
                $env:QA_INIT_PRIVATE = $stage
                Invoke-QACommand scripts/native_rehearsal.py provision
            } finally {
                Remove-Item Env:QA_INIT_PRIVATE -ErrorAction SilentlyContinue
                [IO.File]::Delete((Join-Path $stage 'init.pw'))
                [IO.Directory]::Delete($stage)
            }
        }
        InitializeDb { Invoke-QACommand scripts/native_rehearsal.py initialize }
        UpgradeDb { Invoke-QACommand scripts/native_rehearsal.py upgrade }
        StartDb { Invoke-QACommand scripts/native_rehearsal.py start }
        StopDb { Invoke-QACommand scripts/native_rehearsal.py stop }
        VerifyDb { Invoke-QACommand scripts/native_rehearsal.py verify }
        PreviewMedia {
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa_game_media.py
        }
        SyncCatalog {
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa_catalog_sync.py
        }
        Start {
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Invoke-QACommand scripts/qa_runtime.py start
        }
        SourceAudit {
            if (!$RunId) { throw 'SourceAudit requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/source_inventory.py --run-id $RunId
        }
        SourceFlow {
            if (!$RunId) { throw 'SourceFlow requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/source_flow.py --run-id $RunId
        }
        ControlCenter {
            if (!$RunId) { throw 'ControlCenter requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/control_center.py --run-id $RunId
        }
        ControlCenterFocus {
            if (!$RunId) { throw 'ControlCenterFocus requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            $focus = if ($Only) { $Only } else { @('analytics','seo') }
            $qaArgs = @('scripts/qa/control_center.py','--run-id',$RunId,'--only') + @($focus)
            Invoke-QACommand @qaArgs
        }
        FunctionalActions {
            if (!$RunId) { throw 'FunctionalActions requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/functional_actions.py --run-id $RunId
        }
        FunctionalRoles {
            if (!$RunId) { throw 'FunctionalRoles requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/functional_roles.py --run-id $RunId
        }
        Functional {
            if (!$RunId) { throw 'Functional requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand scripts/qa/functional.py --run-id $RunId
        }
        Responsive {
            if (!$RunId) { throw 'Responsive requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand tests/e2e/responsive_portal.py --run-id $RunId
        }
        BuyerReceipts {
            if (!$RunId) { throw 'BuyerReceipts requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand tests/e2e/qa_buyer_receipts.py --run-id $RunId
        }
        Commerce {
            if (!$RunId) { throw 'Commerce requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            $env:SOCIALONE_CONFIRM_MARKETPLACE_TEST = '1'
            Invoke-QACommand tests/e2e/v4_commerce.py --run-id $RunId
        }
        Browser {
            if (!$RunId) { throw 'Browser requires a fresh RunId.' }
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            Invoke-QACommand tests/e2e/five_markets.py --run-id $RunId
        }
        Regression {
            if (!$RunId) { throw 'Regression requires a fresh RunId.' }
            Write-Host 'QA Regression stage: verify isolated cluster and credentials'
            Invoke-QACommand scripts/native_rehearsal.py verify
            # Full regression includes HTTP integration tests which require the
            # live QA identity. Keep the isolated launcher active until Browser
            # has its own sequential run and the caller stops it.
            Write-Host 'QA Regression stage: run DB-bound regression suite'
            Invoke-QACommand scripts/qa_regression.py --run-id $RunId
        }
        SecurityRegression {
            Invoke-QACommand scripts/native_rehearsal.py verify
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Remove-Item Env:SOCIALONE_SHOP_KEY
            $env:SOCIALONE_PASSWORD_SCHEME = 'argon2id'
            $env:SOCIALONE_V4_HTTPX = '1'
            $env:COVERAGE_FILE = (Join-Path $root '.local-tools\qa-runtime\security-regression.coverage')
            Invoke-QACommand -B -m pytest -p scripts.qa_regression -p no:cacheprovider -q --tb=no backend/tests/test_security_center.py backend/tests/test_customer_portal.py backend/tests/test_admin_center.py
        }
        SocialCatalog {
            Invoke-QACommand scripts/native_rehearsal.py verify
            Invoke-QACommand -m pytest -p no:cacheprovider -q --tb=short backend/tests/test_social_catalog.py -k social_rejection_forward_migration
            Remove-Item Env:SOCIALONE_MIGRATION_DATABASE_URL
            Invoke-QACommand -m pytest -p no:cacheprovider -q --tb=short backend/tests/test_social_catalog_contract.py backend/tests/test_social_catalog.py -k 'not social_rejection_forward_migration'
            Invoke-QACommand -m pytest -p no:cacheprovider -q --tb=short backend/tests/test_workers.py -k read_only_workers_commit_snapshots_and_failures
        }
    }
} finally {
    if ($null -ne $qaWriter) { $qaWriter.Dispose() }
    if ($qaOwner) { $qaMutex.ReleaseMutex() }
    if ($null -ne $qaMutex) { $qaMutex.Dispose() }
    if ($qaEnvironment) {
        foreach ($name in @((Get-ChildItem Env:).Name | Where-Object { $_ -match '^(SOCIAL|PG|TERM24_|PYTHON)' })) {
            [Environment]::SetEnvironmentVariable($name,$null)
        }
    }
    foreach ($name in $restore.Keys) { [Environment]::SetEnvironmentVariable($name,$restore[$name]) }
    Pop-Location
}
