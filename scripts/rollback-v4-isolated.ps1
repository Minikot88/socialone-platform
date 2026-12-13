[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$DumpPath,
    [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{64}$')][string]$DumpSha256,
    [Parameter(Mandatory=$true)][string]$BackupReceiptPath,
    [Parameter(Mandatory=$true)][string]$SourceManifestPath,
    [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{64}$')][string]$SourceManifestSha256,
    [Parameter(Mandatory=$true)][ValidatePattern('^sha256:[0-9a-fA-F]{64}$')][string]$BackendImageId,
    [Parameter(Mandatory=$true)][ValidatePattern('^sha256:[0-9a-fA-F]{64}$')][string]$RendererImageId,
    [Parameter(Mandatory=$true)][ValidatePattern('^sha256:[0-9a-fA-F]{64}$')][string]$NginxImageId,
    [Parameter(Mandatory=$true)][ValidatePattern('^sha256:[0-9a-fA-F]{64}$')][string]$PostgresImageId,
    [Parameter(Mandatory=$true)][ValidatePattern('^sha256:[0-9a-fA-F]{64}$')][string]$RedisImageId,
    [string]$RollbackTriggerUtc,
    [string]$FinancialPreservationPath = (Join-Path (Split-Path -Parent $PSScriptRoot) 'reports\private\real-game-financial-preservation.json'),
    [string]$SourceLastAcknowledgedWriteUtc,
    [string]$LoginEmail,
    [Security.SecureString]$LoginPassword,
    [string]$SecondLoginEmail,
    [Security.SecureString]$SecondLoginPassword,
    [switch]$Execute
)

$ErrorActionPreference = 'Stop'
$script:ComposeFile = $null
$script:EnvFile = $null
$script:SecretSql = $null
$script:Project = $null

function Assert-Preflight {
    param([bool]$RequireLogin)

    if ($env:OS -ne 'Windows_NT') { throw 'This rehearsal harness is Windows-only.' }
    if (!(Test-Path -LiteralPath $DumpPath -PathType Leaf)) { throw 'The retained dump path is unavailable.' }
    $resolvedDump = (Resolve-Path -LiteralPath $DumpPath).Path
    $actualHash = (Get-FileHash -LiteralPath $resolvedDump -Algorithm SHA256).Hash
    if ($actualHash -ne $DumpSha256.ToUpperInvariant()) { throw 'The retained dump SHA-256 does not match.' }
    if (!(Test-Path -LiteralPath $BackupReceiptPath -PathType Leaf)) { throw 'Backup receipt is unavailable.' }
    $receipt = Get-Content -Raw -LiteralPath $BackupReceiptPath | ConvertFrom-Json
    if ($receipt.source_revision -ne '0008_international' -or $receipt.sha256 -ne $DumpSha256.ToUpperInvariant()) {
        throw 'The receipt is not the verified 0008 backup expected by this rehearsal.'
    }
    $receiptDump = [IO.Path]::GetFullPath([string]$receipt.path)
    if (![string]::Equals($receiptDump, $resolvedDump, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Dump path differs from the recorded backup receipt.'
    }
    if (!(Test-Path -LiteralPath $SourceManifestPath -PathType Leaf)) { throw 'Candidate source manifest is unavailable.' }
    if ((Get-FileHash -LiteralPath $SourceManifestPath -Algorithm SHA256).Hash -ne $SourceManifestSha256.ToUpperInvariant()) {
        throw 'Candidate source manifest SHA-256 does not match.'
    }
    if (!(Test-Path -LiteralPath $FinancialPreservationPath -PathType Leaf)) { throw 'Financial preservation receipt is unavailable.' }
    $financial = @(Get-Content -Raw -LiteralPath $FinancialPreservationPath | ConvertFrom-Json)
    if ($financial.Count -ne 7 -or @($financial | Where-Object { !$_.unchanged -or $_.before.sha256 -ne $_.after.sha256 }).Count -ne 0) {
        throw 'The recorded seven-table financial preservation evidence is incomplete or inconsistent.'
    }
    foreach ($image in @($BackendImageId,$RendererImageId,$NginxImageId,$PostgresImageId,$RedisImageId)) {
        if ($image -notmatch '^sha256:[0-9a-fA-F]{64}$') { throw 'Every image must be pinned by SHA-256 ID.' }
    }
    if ($RequireLogin -and (!$LoginEmail -or !$LoginPassword -or !$SecondLoginEmail -or !$SecondLoginPassword)) { throw 'Account-isolation journey requires two explicit test-account emails and SecureString passwords.' }
    if ($LoginEmail -and $LoginEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') { throw 'Login email format is invalid.' }
    if ($SecondLoginEmail -and ($SecondLoginEmail -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or $SecondLoginEmail -eq $LoginEmail)) { throw 'Second login must be a distinct test account.' }
    $sourceTime = $null
    if ($SourceLastAcknowledgedWriteUtc) {
        $sourceTime = [DateTimeOffset]::MinValue
        if (![DateTimeOffset]::TryParse($SourceLastAcknowledgedWriteUtc, [ref]$sourceTime) -or $sourceTime.Offset -ne [TimeSpan]::Zero) {
            throw 'SourceLastAcknowledgedWriteUtc must be an ISO-8601 UTC timestamp.'
        }
    }
    if ($Execute) {
        if (!$RollbackTriggerUtc) { throw 'Execution requires the declared rollback-trigger UTC timestamp.' }
        $trigger = [DateTimeOffset]::MinValue
        if (![DateTimeOffset]::TryParse($RollbackTriggerUtc, [ref]$trigger) -or $trigger.Offset -ne [TimeSpan]::Zero -or $trigger -gt [DateTimeOffset]::UtcNow) {
            throw 'RollbackTriggerUtc must be a valid UTC timestamp no later than now.'
        }
    }
    return [pscustomobject]@{ DumpPath=$resolvedDump; Receipt=$receipt; Financial=$financial; SourceTime=$sourceTime }
}

function Test-LoopbackPortAvailable {
    param([int]$Port = 18015)
    if ($Port -ne 18015) { throw 'Only the parent-approved QA web port 18015 is allowed.' }
    $listener = $null
    try {
        $listener = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $Port)
        $listener.Start()
        return $true
    } catch { return $false }
    finally { if ($listener) { $listener.Stop() } }
}

function New-PrivateRunDirectory {
    $id = [Guid]::NewGuid().ToString('N').Substring(0,12)
    $script:Project = "socialone-rb-$id"
    $directory = Join-Path $env:TEMP "socialone-rollback-$id"
    New-Item -ItemType Directory -Path $directory | Out-Null
    $acl = Get-Acl -LiteralPath $directory
    $acl.SetAccessRuleProtection($true, $false)
    $user = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $rule = New-Object Security.AccessControl.FileSystemAccessRule($user, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.SetAccessRule($rule)
    Set-Acl -LiteralPath $directory -AclObject $acl
    return $directory
}

function Write-RunFiles {
    param([string]$Directory)

    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $postgresPassword = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $appPassword = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    $databaseUrl = "postgresql+psycopg://socialone_app:$appPassword@postgres:5432/socialone_db"
    $script:EnvFile = Join-Path $Directory 'run.env'
    @(
        "SOCIALONE_RB_POSTGRES_PASSWORD=$postgresPassword"
        "SOCIALONE_RB_APP_PASSWORD=$appPassword"
        "SOCIALONE_RB_DATABASE_URL=$databaseUrl"
    ) | Set-Content -LiteralPath $script:EnvFile -Encoding ascii
    $script:SecretSql = Join-Path $Directory 'grant-app.sql'
    @"
CREATE ROLE socialone_app LOGIN PASSWORD '$appPassword';
GRANT CONNECT ON DATABASE socialone_db TO socialone_app;
GRANT USAGE ON SCHEMA public TO socialone_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO socialone_app;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO socialone_app;
ALTER DEFAULT PRIVILEGES FOR ROLE socialone_migrator IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO socialone_app;
ALTER DEFAULT PRIVILEGES FOR ROLE socialone_migrator IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO socialone_app;
"@ | Set-Content -LiteralPath $script:SecretSql -Encoding ascii
    $script:ComposeFile = Join-Path $Directory 'compose.yaml'
    @"
name: $($script:Project)
services:
  postgres:
    image: $PostgresImageId
    environment:
      POSTGRES_DB: socialone_db
      POSTGRES_USER: socialone_migrator
      POSTGRES_PASSWORD: `${SOCIALONE_RB_POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks: [isolated]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U socialone_migrator -d socialone_db"]
      interval: 5s
      timeout: 3s
      retries: 12
  redis:
    image: $RedisImageId
    command: ["redis-server", "--save", "", "--appendonly", "no", "--maxmemory", "96mb", "--maxmemory-policy", "noeviction"]
    networks: [isolated]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 12
  backend:
    image: $BackendImageId
    command: ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-proxy-headers", "--no-access-log"]
    environment:
      SOCIALONE_DATABASE_URL: `${SOCIALONE_RB_DATABASE_URL}
      SOCIALONE_REDIS_URL: redis://redis:6379/0
      SOCIALONE_HTTP_PORT: '18015'
      SOCIALONE_DEMO: '0'
      SOCIALONE_SHOP_KEY: ''
      SOCIAL_API_ENABLED: '0'
      SOCIALONE_24TERM_ENABLED: '0'
    networks: [isolated]
    depends_on:
      postgres: {condition: service_healthy}
      redis: {condition: service_healthy}
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/ready',timeout=3).close()"]
      interval: 10s
      timeout: 5s
      retries: 6
    read_only: true
    tmpfs: [/tmp]
    security_opt: [no-new-privileges:true]
  renderer:
    image: $RendererImageId
    environment:
      SOCIALONE_SSR_BIND: 0.0.0.0
      SOCIALONE_V4_PORT: '18015'
    networks: [isolated]
    depends_on:
      backend: {condition: service_healthy}
    read_only: true
    tmpfs: [/tmp]
    security_opt: [no-new-privileges:true]
  nginx:
    image: $NginxImageId
    ports: ["127.0.0.1:18015:8080"]
    networks: [isolated]
    depends_on:
      backend: {condition: service_healthy}
      renderer: {condition: service_started}
    security_opt: [no-new-privileges:true]
networks:
  isolated:
    internal: true
volumes:
  pgdata: {}
"@ | Set-Content -LiteralPath $script:ComposeFile -Encoding utf8
}

function Invoke-DockerChecked {
    param([string[]]$Arguments, [string]$Failure)
    $output = & docker @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) { throw $Failure }
    return $output
}

function Invoke-ComposeChecked {
    param([string[]]$Arguments, [string]$Failure)
    $args = @('compose','--project-name',$script:Project,'--env-file',$script:EnvFile,'-f',$script:ComposeFile) + $Arguments
    return Invoke-DockerChecked -Arguments $args -Failure $Failure
}

function Assert-ProjectResourcesAbsent {
    $projects = Invoke-DockerChecked @('compose','ls','--format','json') 'Unable to check existing Compose project names.'
    if (($projects -join "`n") -match [regex]::Escape($script:Project)) { throw 'Generated Compose project name already exists; no resources were started.' }
    $volumes = Invoke-DockerChecked @('volume','ls','--format','{{.Name}}') 'Unable to check Docker volume names.'
    if (@($volumes | Where-Object { $_ -like "$($script:Project)*" }).Count -gt 0) { throw 'Generated project already has a volume; no resources were started.' }
    $networks = Invoke-DockerChecked @('network','ls','--format','{{.Name}}') 'Unable to check Docker network names.'
    if (@($networks | Where-Object { $_ -like "$($script:Project)*" }).Count -gt 0) { throw 'Generated project already has a network; no resources were started.' }
}

function Get-DatabaseProof {
    $query = "SELECT version_num,(SELECT count(*) FROM users),(SELECT count(*) FROM orders),(SELECT count(*) FROM game_orders),(SELECT count(*) FROM ledger),(SELECT count(*) FROM users u LEFT JOIN (SELECT user_id,sum(amount) total FROM ledger GROUP BY user_id) l ON l.user_id=u.id WHERE u.balance<>coalesce(l.total,0)),(SELECT count(*) FROM shop_orders),(SELECT count(*) FROM shop_checkouts),(SELECT count(*) FROM shop_refunds),(SELECT count(*) FROM shop_inventory),(SELECT count(*) FROM shop_checkouts c WHERE c.total<>coalesce((SELECT sum(o.total) FROM shop_orders o WHERE o.checkout_id=c.id),0)),(SELECT count(*) FROM shop_refunds r JOIN shop_orders o ON o.id=r.order_id WHERE r.amount<>o.total OR o.state<>'refunded') FROM alembic_version"
    $result = (Invoke-ComposeChecked @('exec','-T','postgres','psql','-X','-t','-A','-U','socialone_migrator','-d','socialone_db','-v','ON_ERROR_STOP=1','-c',$query) 'Database restore invariant query failed.' | Out-String).Trim()
    if ($result -notmatch '^0008_international\|55\|28\|12\|139\|0\|23\|6\|2\|28\|0\|0$') { throw 'Restored revision, historical financial row counts, wallet-ledger, checkout, or refund invariant did not match.' }
    return $result
}

function Invoke-ReadOnlyJourney {
    param([string]$Email, [Security.SecureString]$Password, [string]$OtherEmail, [Security.SecureString]$OtherPassword)
    $ptr = [IntPtr]::Zero; $otherPtr = [IntPtr]::Zero; $plain = $null; $otherPlain = $null; $payload = $null; $otherPayload = $null
    try {
        $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Password)
        $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
        $web = New-Object Microsoft.PowerShell.Commands.WebRequestSession
        $payload = @{ email=$Email; password=$plain } | ConvertTo-Json -Compress
        $null = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:18015/api/v1/login' -WebSession $web -ContentType 'application/json' -Body $payload -TimeoutSec 15
        $identity = Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:18015/api/v1/me' -WebSession $web -TimeoutSec 15
        if (!$identity.user -or !$identity.user.id) { throw 'Authenticated identity endpoint returned no user identity.' }
        $history = Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:18015/api/v1/customer/history/orders' -WebSession $web -TimeoutSec 15
        $orders = @($history.items)
        if ($orders.Count -eq 0) { throw 'Authenticated customer order history returned no historical orders.' }
        $socialOrder = $orders | Where-Object { $_.kind -eq 'social' } | Select-Object -First 1
        $gameOrder = $orders | Where-Object { $_.kind -eq 'game' } | Select-Object -First 1
        if (!$socialOrder -or !$gameOrder) { throw 'Read-only account history lacks a representative social and game order.' }
        foreach ($item in @($socialOrder,$gameOrder)) {
            $detail = Invoke-RestMethod -Method Get -Uri ("http://127.0.0.1:18015/api/v1/customer/orders/{0}/{1}" -f $item.kind,$item.reference) -WebSession $web -TimeoutSec 15
            if (!$detail.order) { throw 'Historical order detail endpoint returned no order.' }
        }
        $wallet = Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:18015/api/v1/customer/history/wallet' -WebSession $web -TimeoutSec 15
        $dashboard = Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:18015/api/v1/customer/dashboard' -WebSession $web -TimeoutSec 15
        if (!$dashboard) { throw 'Customer dashboard/wallet view returned no data.' }
        $otherPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($OtherPassword)
        $otherPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($otherPtr)
        $otherWeb = New-Object Microsoft.PowerShell.Commands.WebRequestSession
        $otherPayload = @{ email=$OtherEmail; password=$otherPlain } | ConvertTo-Json -Compress
        $otherIdentity = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:18015/api/v1/login' -WebSession $otherWeb -ContentType 'application/json' -Body $otherPayload -TimeoutSec 15
        if (!$otherIdentity.user -or !$otherIdentity.user.id -or $otherIdentity.user.id -eq $identity.user.id) { throw 'Second account did not authenticate as a distinct user.' }
        $foreignAccess = 'ALLOWED'
        try {
            $null = Invoke-RestMethod -Method Get -Uri ("http://127.0.0.1:18015/api/v1/customer/orders/{0}/{1}" -f $socialOrder.kind,$socialOrder.reference) -WebSession $otherWeb -TimeoutSec 15
        } catch {
            $status = 0
            if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
            if ($status -in @(403,404)) { $foreignAccess = 'DENIED' } else { throw 'Cross-account request failed without an expected 403/404 denial.' }
        }
        if ($foreignAccess -ne 'DENIED') { throw 'Second account could read the first account order.' }
        return [pscustomobject]@{ Login='PASS'; Identity='PASS'; History='PASS'; Wallet='PASS'; SocialOrderDetail='PASS'; GameOrderDetail='PASS'; CrossAccount='DENIED'; SocialOrders=@($orders | Where-Object { $_.kind -eq 'social' }).Count; GameOrders=@($orders | Where-Object { $_.kind -eq 'game' }).Count; WalletEntries=@($wallet.items).Count }
    } finally {
        $plain = $null
        if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
        $otherPlain = $null
        if ($otherPtr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($otherPtr) }
        if ($payload) { $payload = $null }
        if ($otherPayload) { $otherPayload = $null }
    }
}

function Invoke-Rehearsal {
    $preflight = Assert-Preflight -RequireLogin $true
    $runStarted = [DateTimeOffset]::Parse($RollbackTriggerUtc).ToUniversalTime()
    if (!(Test-LoopbackPortAvailable)) { throw 'Parent-approved loopback port 18015 is occupied.' }
    $directory = New-PrivateRunDirectory
    Write-RunFiles -Directory $directory
    $script:EnvFile = Join-Path $directory 'run.env'
    $restoreStarted = $null
    $dbReady = $null
    $appReady = $null
    $journey = $null
    $result = 'ABORTED'
    $stage = 'resource-collision-preflight'
    try {
        Assert-ProjectResourcesAbsent
        $stage = 'pinned-image-verification'
        foreach ($image in @($BackendImageId,$RendererImageId,$NginxImageId,$PostgresImageId,$RedisImageId)) {
            $null = Invoke-DockerChecked @('image','inspect',$image,'--format','{{.Id}}') 'A pinned rehearsal image is unavailable locally.'
        }
        $stage = 'compose-validation'
        $null = Invoke-ComposeChecked @('config','--quiet') 'Generated isolated Compose configuration is invalid.'
        $stage = 'isolated-database-start'
        $null = Invoke-ComposeChecked @('up','-d','--wait','--wait-timeout','90','postgres','redis') 'Isolated PostgreSQL/Redis did not become healthy.'
        $restoreStarted = [DateTimeOffset]::UtcNow
        $stage = 'read-only-dump-restore'
        $dumpMount = "$($preflight.DumpPath.Replace('\','/')):/run/restore.dump:ro"
        $null = Invoke-ComposeChecked @('run','--rm','--no-deps','-v',$dumpMount,'postgres','pg_restore','-U','socialone_migrator','--no-owner','--no-acl','--single-transaction','--exit-on-error','-d','socialone_db','/run/restore.dump') 'Restore into the new isolated database failed.'
        $stage = 'least-privilege-role-setup'
        $null = Invoke-ComposeChecked @('cp',$script:SecretSql,'postgres:/tmp/grant-app.sql') 'Unable to stage isolated application-role grants.'
        $null = Invoke-ComposeChecked @('exec','-T','postgres','psql','-X','-v','ON_ERROR_STOP=1','-U','socialone_migrator','-d','socialone_db','-f','/tmp/grant-app.sql') 'Unable to grant least-privilege access to the isolated application role.'
        $stage = 'database-integrity-proof'
        $proof = Get-DatabaseProof
        $dbReady = [DateTimeOffset]::UtcNow
        $stage = 'rollback-app-start'
        $null = Invoke-ComposeChecked @('up','-d','--wait','--wait-timeout','120','backend','renderer','nginx') 'Pinned rollback application stack did not become ready.'
        $stage = 'loopback-readiness'
        $health = $null
        $storefront = $null
        $readyDeadline = [DateTimeOffset]::UtcNow.AddSeconds(90)
        while ([DateTimeOffset]::UtcNow -lt $readyDeadline -and (!$health -or !$storefront)) {
            try { $health = Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:18015/api/v1/ready' -TimeoutSec 5 } catch { $health = $null }
            if ($health) {
                try { $storefront = Invoke-WebRequest -Method Get -Uri 'http://127.0.0.1:18015/v4/' -TimeoutSec 5 } catch { $storefront = $null }
            }
            if (!$health -or !$storefront) { Start-Sleep -Seconds 2 }
        }
        if (!$health) { throw 'Loopback API readiness timed out.' }
        if ($health.PSObject.Properties.Name -contains 'fixtures' -and $health.fixtures) { throw 'Application unexpectedly enabled fixture mode.' }
        if (!$storefront -or $storefront.StatusCode -ne 200) { throw 'Loopback storefront page did not return HTTP 200.' }
        if ($storefront.Headers['X-SocialOne-Fixtures'] -eq '1') { throw 'Storefront unexpectedly exposed fixture mode.' }
        $appReady = [DateTimeOffset]::UtcNow
        $stage = 'two-account-read-only-journey'
        $journey = Invoke-ReadOnlyJourney -Email $LoginEmail -Password $LoginPassword -OtherEmail $SecondLoginEmail -OtherPassword $SecondLoginPassword
        $stage = 'post-journey-invariant-proof'
        $postProof = Get-DatabaseProof
        if ($proof -ne $postProof) { throw 'Read-only application journey changed the protected wallet/order invariant snapshot.' }
        $result = 'RESTORE_AND_READ_ONLY_JOURNEY_PASS'
    } catch {
        $failure = [ordered]@{
            status='ABORTED'; stage=$stage; project=$script:Project; failed_utc=[DateTimeOffset]::UtcNow.ToString('o')
            source_manifest_sha256=$SourceManifestSha256.ToUpperInvariant(); backup_sha256=$DumpSha256.ToUpperInvariant()
            revision='0008_international'; cleanup='NOT_PERFORMED; parent review required'
        }
        $failure | ConvertTo-Json -Compress | Set-Content -LiteralPath (Join-Path $directory 'failure.json') -Encoding utf8
        throw "Rollback rehearsal aborted at $stage. Isolated resources and private run files retained for parent review."
    } finally {
    }
    $finished = [DateTimeOffset]::UtcNow
    $rpo = $null
    $rpoStatus = 'NOT_MEASURED'
    # A backup folder timestamp is not an authoritative transaction cutoff.
    # Keep RPO unmeasured until both cutoffs have independent evidence.
    $receipt = [ordered]@{
        status=$result; acceptance_scope='restore+readiness+read-only-login/history; NOT full business rollback'
        project=$script:Project; loopback_url='http://127.0.0.1:18015'; source_manifest_sha256=$SourceManifestSha256.ToUpperInvariant()
        backup_sha256=$DumpSha256.ToUpperInvariant(); restored_revision='0008_international'
        images=@{ backend=$BackendImageId; renderer=$RendererImageId; nginx=$NginxImageId; postgres=$PostgresImageId; redis=$RedisImageId }
        db_invariants=$proof; post_journey_invariants=$postProof; journey=$journey
        started_utc=$runStarted.ToString('o'); rto_basis='declared rollback trigger to API readiness (login/history tested afterward)'; database_ready_utc=$dbReady; app_ready_utc=$appReady; finished_utc=$finished.ToString('o')
        rto_seconds=if ($appReady) { [Math]::Round(($appReady-$runStarted).TotalSeconds,3) } else { $null }
        rpo_status=$rpoStatus; rpo_seconds=$rpo; rpo_basis='Authoritative backup transaction cutoff unavailable; folder timestamps are not used'; cleanup='NOT_PERFORMED; isolated resources retained for parent review'
        credentials='generated isolated DB credentials; never emitted'
    }
    return $receipt
}

if ($MyInvocation.InvocationName -ne '.') {
    if (!$Execute) {
        $preflight = Assert-Preflight -RequireLogin $false
        [pscustomobject]@{
            mode='PLAN_ONLY'; dump_sha256=$DumpSha256.ToUpperInvariant(); revision='0008_international'
            source_manifest_sha256=$SourceManifestSha256.ToUpperInvariant(); backend_image=$BackendImageId; renderer_image=$RendererImageId; nginx_image=$NginxImageId
            postgres_image=$PostgresImageId; redis_image=$RedisImageId; port=18015; bind='127.0.0.1'; project='generated unique socialone-rb-*'
            network='new isolated internal-only network'; volume='new unique project-scoped PostgreSQL volume'; migrations='disabled'; provider_access='disabled'; real_spend='disabled'
            app_login=if ($LoginEmail -and $LoginPassword -and $SecondLoginEmail -and $SecondLoginPassword) {'requested'} else {'omitted'}
            port_check='NOT_RUN in plan mode; execution rechecks 18015 before any container starts'; commands='none; use -Execute only after parent review'
            planned_sequence=@('verify source/backup/image identities','assert project/volume/network names unused','start isolated postgres and redis','restore 0008 dump read-only','grant isolated app role','verify DB/history invariants','start pinned backend/renderer/nginx','verify loopback readiness and two-account read-only flows')
        } | ConvertTo-Json -Compress
    } else {
        Invoke-Rehearsal | ConvertTo-Json -Depth 8 -Compress
    }
}
