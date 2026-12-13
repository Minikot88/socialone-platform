# Local only. Reuse the protected previous profile credentials, never its PG data directory.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('Prepare','Migrate','Stage','Sync','Activate','Health','Rollback','Resume','Restart','RestartFrontend','DeployLanguageSwitcher','RollbackLanguageSwitcher','DeployPwaBackport','RollbackPwaBackport','Status','Verify','ReviewIntegration','RehearseIntegration','ActivateIntegration','RecoverIntegration','RefreshIntegration','RevertRefreshIntegration')][string]$Action,
    [string]$DumpPath,
    [ValidatePattern('^[0-9a-fA-F]{64}$')][string]$DumpSha256
)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$profileName='socialone-v4'
$volume='socialone-v4_postgres-alpine-data'
$integratedVolume='socialone-v4_main-0025-68f2c068'
$integrated=$false
$refreshed=$false
$previousVolume='socialone-v4-test_postgres-alpine-data'
$languageSwitcherSelector='reports/private/language-switcher-main-hotfix-20261213-r1/current-selector.json'
$languageSwitcherOverlay='reports/private/language-switcher-main-hotfix-20261213-r1/compose.language-switcher.yaml'
$languageSwitcherPending='reports/private/language-switcher-main-hotfix-20261213-r1/current-selector.pending'
$languageSwitcherTaskPath='.kimmizo/runtime/tasks/6911b9b5-805b-4912-a55f-a298e1430257/current.json'
$pwaReport='reports/private/main-pwa-backport-20261213-r1/current-source-pwa-r1'
$pwaSelector="$pwaReport/pwa-selector.json"
$pwaPending="$pwaReport/pwa-selector.pending"
$projectArgs=@('compose','--project-name',$profileName,'-f','compose.yaml','-f','compose.local8000.yaml')
function Invoke-LocalDocker {
    & docker @args
    if ($LASTEXITCODE -ne 0) { throw "Docker command failed ($LASTEXITCODE)." }
}
function Invoke-MainCompose { Invoke-LocalDocker @projectArgs @args }
function Get-Sha256([string]$Path) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }
function Set-AtomicJson([string]$Path,[object]$Value) {
    $target=Join-Path $root $Path; $temp="$target.$([guid]::NewGuid().ToString('N')).tmp"
    $json=ConvertTo-Json -InputObject $Value -Depth 12
    [IO.File]::WriteAllText($temp,$json+"`n",[Text.UTF8Encoding]::new($false))
    [IO.File]::Move($temp,$target,$true)
}
function Remove-LanguageSwitcherSelector([string]$Path) {
    if (Test-Path -LiteralPath $Path) { Remove-Item -LiteralPath $Path -Force -ErrorAction Stop }
    if (Test-Path -LiteralPath $Path) { throw 'Language Switcher selector removal was not confirmed.' }
}
function Get-LanguageSwitcherSelector([switch]$SkipArtifactCheck) {
    $path=Join-Path $root $languageSwitcherSelector
    if (!(Test-Path -LiteralPath $path -PathType Leaf)) { return $null }
    $selector=Get-Content -LiteralPath $path -Raw | ConvertFrom-Json
    if ($selector.schema_version -ne 1 -or $selector.state -cne 'active' -or
        $selector.candidate_sha256 -cnotmatch '^[0-9a-f]{64}$' -or
        $selector.overlay_sha256 -cnotmatch '^[0-9a-f]{64}$') { throw 'Language Switcher selector is invalid.' }
    if (!$SkipArtifactCheck) {
        $overlay=Join-Path $root $languageSwitcherOverlay
        if ((Get-Sha256 $overlay) -cne $selector.overlay_sha256) { throw 'Language Switcher overlay digest mismatch.' }
        foreach ($service in 'renderer','nginx') {
            $image=Invoke-LocalDocker image inspect $selector.images.$service.tag --format '{{.Id}}'
            if ($image -cne $selector.images.$service.image) { throw "Language Switcher $service image identity mismatch." }
        }
    }
    return $selector
}
function Assert-LanguageSwitcherRuntime([string]$RendererImage,[string]$NginxImage) {
    $actualRenderer=Invoke-LocalDocker inspect socialone-v4-renderer-1 --format '{{.Image}}'
    $actualNginx=Invoke-LocalDocker inspect socialone-v4-nginx-1 --format '{{.Image}}'
    if ($actualRenderer -cne $RendererImage -or $actualNginx -cne $NginxImage) {
        throw 'Language Switcher runtime image verification failed.'
    }
}
function Assert-LanguageSwitcherAssets {
    & "$root\backend\.venv\Scripts\python.exe" -B scripts/verify_language_switcher_release.py assets
    if ($LASTEXITCODE -ne 0) { throw 'Main static asset hash verification failed.' }
}
function Invoke-LanguageSwitcherHealth([int]$Port=8000) {
    & "$PSScriptRoot/health-v4-local.ps1" -Port $Port
    if ($LASTEXITCODE -ne 0) { throw 'Language Switcher health check failed.' }
}
function Invoke-LanguageSwitcherAssets([string]$ManifestPath) {
    & "$root\backend\.venv\Scripts\python.exe" -B scripts/verify_language_switcher_release.py assets --build-manifest $ManifestPath
    if ($LASTEXITCODE -ne 0) { throw 'Language Switcher asset verification failed.' }
}
function Invoke-LanguageSwitcherEvidenceVerifier([string]$Candidate,[string]$Task,[string]$Verdict,[string]$Attempt) {
    & "$root\backend\.venv\Scripts\python.exe" -B scripts/verify_language_switcher_release.py verify --candidate $Candidate --task $Task --verdict $Verdict --attempt $Attempt
    if ($LASTEXITCODE -ne 0) { throw 'Language Switcher evidence verification failed.' }
}
function Invoke-PwaReleaseVerifier([ValidateSet('gate','active','retired')][string]$Mode) {
    $result=& "$root\backend\.venv\Scripts\python.exe" -B "$pwaReport/verify_pwa_release.py" $Mode
    if ($LASTEXITCODE -ne 0) { throw "Protected PWA verification failed ($Mode)." }
    return ($result | ConvertFrom-Json -AsHashtable)
}
function Get-PwaRecord([string]$Path) {
    $target=Join-Path $root $Path
    if (!(Test-Path -LiteralPath $target)) { return $null }
    $item=Get-Item -LiteralPath $target -Force
    if ($item -isnot [IO.FileInfo] -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Invalid PWA runtime record path.'
    }
    return (Get-Content -LiteralPath $target -Raw | ConvertFrom-Json -AsHashtable)
}
function Assert-PwaRecord($Record,$Gate,[switch]$Pending) {
    if ($null -eq $Record -or $Record.schema_version -ne 1 -or
        $Record.candidate_sha256 -cne $Gate.candidate_sha256 -or
        $Record.predecessor_sha256 -cne $Gate.predecessor.candidate_sha256 -or
        $Record.predecessor_selector_sha256 -cne $Gate.predecessor.selector_sha256 -or
        $Record.transaction_id -cnotmatch '^[a-f0-9]{32}$') { throw 'PWA runtime record drift.' }
    if ($Pending) {
        if ($Record.operation -cnotin 'deploy','retire' -or
            $Record.protected_containers -isnot [Collections.IDictionary] -or
            $Record.protected_containers.Count -ne $Gate.protected_images.Count) {
            throw 'Invalid PWA pending transaction.'
        }
        foreach ($name in $Gate.protected_images.Keys) {
            if ($Record.protected_containers[$name] -cnotmatch '^[a-f0-9]{64}$') { throw 'Invalid PWA pending service snapshot.' }
        }
    } elseif ($Record.state -cnotin 'active','retired') { throw 'Invalid PWA selector state.' }
}
function Get-PwaOverlay([ValidateSet('active','retired')][string]$State) {
    if ($State -ceq 'active') { return "$pwaReport/compose.pwa.yaml" }
    return "$pwaReport/compose.retirement.yaml"
}
function Assert-PwaImageTags($Images) {
    foreach ($name in 'renderer','nginx') {
        $actual=Invoke-LocalDocker image inspect $Images[$name].tag --format '{{.Id}}'
        if ($actual -cne $Images[$name].image) { throw "PWA $name image tag drift." }
    }
}
function Get-PwaProtectedContainers($Gate,$Expected) {
    $snapshot=@{}
    foreach ($name in $Gate.protected_images.Keys) {
        $actual=Invoke-LocalDocker inspect "socialone-v4-$name-1" --format '{{.Id}}|{{.Image}}|{{.State.Running}}'
        $id,$image,$running=($actual -split '\|')
        if ($id -cnotmatch '^[a-f0-9]{64}$' -or $image -cne $Gate.protected_images[$name] -or $running -cne 'true' -or
            ($null -ne $Expected -and $id -cne $Expected[$name])) { throw "Protected Main $name service drift." }
        $snapshot[$name]=$id
    }
    return $snapshot
}
function Assert-PwaRecoveryPreimage($Gate) {
    # Compose may have removed one target before interruption. Any surviving
    # target must match a predecessor, candidate, or retirement image.
    foreach ($name in 'renderer','nginx') {
        $container="socialone-v4-$name-1"
        $names=@(Invoke-LocalDocker ps -a --filter "name=^/$container`$" --format '{{.Names}}')
        if (!$names.Count) { continue }
        if ($names.Count -ne 1 -or $names[0] -cne $container) { throw 'Unexpected PWA recovery container identity.' }
        $image=Invoke-LocalDocker inspect $container --format '{{.Image}}'
        $permitted=@($Gate.predecessor.images[$name].image,$Gate.releases.active.images[$name].image,$Gate.releases.retired.images[$name].image)
        if ($image -cnotin $permitted) { throw "PWA recovery refuses unrelated $name image." }
    }
}
function New-PwaPending($Gate,[ValidateSet('deploy','retire')][string]$Operation) {
    return @{
        schema_version=1; operation=$Operation; transaction_id=[guid]::NewGuid().ToString('N');
        candidate_sha256=$Gate.candidate_sha256; predecessor_sha256=$Gate.predecessor.candidate_sha256;
        predecessor_selector_sha256=$Gate.predecessor.selector_sha256;
        protected_containers=(Get-PwaProtectedContainers $Gate $null)
    }
}
function Complete-PwaPending($Pending,[ValidateSet('active','retired')][string]$State,$Verification) {
    $receipt=Join-Path $root "$pwaReport/pwa-transaction-$($Pending.transaction_id)-$State.json"
    $Pending.completed_utc=[DateTime]::UtcNow.ToString('o')
    $Pending.completed_state=$State
    $Pending.http_verification=$Verification
    Set-AtomicJson $pwaPending $Pending
    [IO.File]::Move((Join-Path $root $pwaPending),$receipt)
}
function Confirm-PwaRuntime($Gate,[ValidateSet('active','retired')][string]$State) {
    $images=$Gate.releases[$State].images
    Assert-LanguageSwitcherRuntime $images.renderer.image $images.nginx.image
    Invoke-PwaReleaseVerifier $State
}
function Set-PwaRuntime($Gate,$Pending,[ValidateSet('active','retired')][string]$State) {
    Assert-PwaRecord $Pending $Gate -Pending
    $null=Get-PwaProtectedContainers $Gate $Pending.protected_containers
    $images=$Gate.releases[$State].images
    Assert-PwaImageTags $images
    $overlay=Get-PwaOverlay $State
    if ((Get-Sha256 (Join-Path $root $overlay)) -cne $Gate.releases[$State].overlay_sha256 -or
        (Get-Sha256 (Join-Path $root $languageSwitcherSelector)) -cne $Gate.predecessor.selector_sha256) {
        throw 'PWA Compose or r8 predecessor selector drift.'
    }
    foreach ($path in $Gate.compose_base_sha256.Keys) {
        if ((Get-Sha256 (Join-Path $root $path)) -cne $Gate.compose_base_sha256[$path]) { throw 'Main Compose base drift.' }
    }
    $projectArgs=$pwaMainCompose+@('-f',$overlay)
    Invoke-MainCompose config --quiet
    Set-AtomicJson $pwaSelector @{
        schema_version=1; state=$State; transaction_id=$Pending.transaction_id;
        candidate_sha256=$Gate.candidate_sha256; predecessor_sha256=$Gate.predecessor.candidate_sha256;
        predecessor_selector_sha256=$Gate.predecessor.selector_sha256
    }
    Invoke-MainCompose up --pull never --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 renderer nginx
    Test-MainReady
    Invoke-LanguageSwitcherHealth -Port 8000
    $verification=Confirm-PwaRuntime $Gate $State
    $null=Get-PwaProtectedContainers $Gate $Pending.protected_containers
    Complete-PwaPending $Pending $State $verification
    $verification
}
function Invoke-PwaDeployment($Gate) {
    if (!( $integrated -and $refreshed -and $null -ne $languageSwitcherCurrent )) { throw 'PWA backport requires the active integrated r8 profile.' }
    if ((Test-Path -LiteralPath (Join-Path $root $pwaPending)) -or (Test-Path -LiteralPath (Join-Path $root $pwaSelector))) {
        throw 'PWA deployment requires an unused successor selector and no pending transaction.'
    }
    Assert-LanguageSwitcherRuntime $Gate.predecessor.images.renderer.image $Gate.predecessor.images.nginx.image
    Assert-PwaImageTags $Gate.releases.active.images
    Assert-PwaImageTags $Gate.releases.retired.images
    Test-MainReady
    $pending=New-PwaPending $Gate 'deploy'
    Set-AtomicJson $pwaPending $pending
    try {
        Set-PwaRuntime $Gate $pending 'active'
    } catch {
        Write-Warning "PWA deployment failed. Applying the reviewed retirement rollback. $($_.Exception.Message)"
        try {
            Assert-PwaRecoveryPreimage $Gate
            Set-PwaRuntime $Gate $pending 'retired'
        } catch {
            throw "PWA automatic retirement needs recovery. Pending transaction retained. $($_.Exception.Message)"
        }
        throw 'PWA deployment failed; reviewed retirement is selected and verified.'
    }
}
function Invoke-PwaRollback($Gate) {
    if (!( $integrated -and $refreshed -and $null -ne $languageSwitcherCurrent )) { throw 'PWA retirement requires the integrated r8 profile.' }
    $pending=Get-PwaRecord $pwaPending
    $active=Get-PwaRecord $pwaSelector
    if ($null -ne $active) { Assert-PwaRecord $active $Gate }
    if ($null -ne $pending) {
        Assert-PwaRecord $pending $Gate -Pending
        if ($null -ne $active -and $active.transaction_id -cne $pending.transaction_id -and
            !($active.state -ceq 'active' -and $pending.operation -ceq 'retire')) { throw 'PWA recovery transaction identity drift.' }
        Assert-PwaRecoveryPreimage $Gate
    } else {
        if ($null -eq $active -or $active.state -cne 'active') { throw 'No active or interrupted PWA backport to retire.' }
        $images=$Gate.releases.active.images
        Assert-LanguageSwitcherRuntime $images.renderer.image $images.nginx.image
        Assert-PwaImageTags $Gate.releases.retired.images
        Test-MainReady
        $pending=New-PwaPending $Gate 'retire'
        Set-AtomicJson $pwaPending $pending
    }
    Set-PwaRuntime $Gate $pending 'retired'
}
function Get-AuthRateLimitComposeArguments([string]$Action,[string]$KeySource) {
    # Only these actions create or recreate the backend container. Resume
    # restarts the existing container with its existing mounts.
    if ($Action -notin 'Stage','Activate','Restart' -or [string]::IsNullOrEmpty($KeySource)) { return }
    if ($KeySource -notmatch '^[a-zA-Z]:[\\/][^:\r\n]+$') {
        throw 'SOCIALONE_RATE_LIMIT_KEY_SOURCE must name an absolute local file.'
    }
    try { $source = Get-Item -LiteralPath $KeySource -Force -ErrorAction Stop }
    catch { throw 'The configured auth rate limit key file is unavailable.' }
    if ($source -isnot [IO.FileInfo] -or ($source.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'The configured auth rate limit key must be a regular local file.'
    }
    '-f','compose.auth-rate-limits-local.yaml'
}
function Read-MainDPAPI([string]$Kind) {
    $file=Join-Path $root "data\v4-config\socialone-v4-test-$Kind.dpapi"
    $protected=ConvertTo-SecureString (Get-Content -LiteralPath $file -Raw).Trim()
    try { return [Net.NetworkCredential]::new('',$protected).Password } finally { $protected.Dispose() }
}
function Confirm-ReviewedBuild {
    $dir=Join-Path $root 'reports/private/local8000-1212'
    if ($integrated) { $dir=Join-Path $root 'reports/private/delivery-1212-rc3' }
    if ($refreshed) { $dir=Join-Path $root 'reports/private/integration-1212-final' }
    foreach ($part in 'backend','web') {
        $manifest=Get-Content -Raw -LiteralPath "$dir/$part-image.json" | ConvertFrom-Json
        $names=if ($part -eq 'backend') { 'backend' } else { 'renderer','nginx' }
        foreach ($name in $names) {
            $tag=if ($integrated) { $manifest.$name.tag } else { 'socialone-v4-'+$name+':0.4.0' }
            $active=Invoke-LocalDocker image inspect $tag --format '{{.Id}}'
            if ($active -cne $manifest.$name.image) {throw "Local image mismatch for $name. Complete a verified build first."}
        }
    }
}
function Confirm-MainStorage {
    $mounted=Invoke-LocalDocker inspect socialone-v4-postgres-1 --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
    if ($mounted -cne $volume) {throw 'Unexpected main volume.'}
    $owner=Invoke-LocalDocker volume inspect $volume --format '{{index .Labels "com.docker.compose.project"}}'
    if ($owner -cne $profileName) {throw 'Unexpected main volume owner.'}
}
function Get-MainSql([string]$Sql) {
    Invoke-MainCompose exec -T postgres psql -X -qAt -v ON_ERROR_STOP=1 -U socialone_migrator -d socialone_db -c "BEGIN READ ONLY; $Sql; COMMIT;"
}
function Test-MainReady {
    Confirm-MainStorage
    $state=Get-MainSql 'SELECT current_database(),version_num,(SELECT count(*) FROM sqlite_imports),(SELECT count(*) FROM financial_differences) FROM alembic_version'
    if ((Get-MainSql 'SELECT count(*) FROM users u LEFT JOIN (SELECT user_id,sum(amount) AS total FROM ledger GROUP BY user_id) l ON u.id=l.user_id WHERE u.balance<>coalesce(l.total,0)') -cne '0') {throw 'Wallet reconciliation mismatch.'}
    $head=if ($integrated) { '0025_affiliate_interests' } else { '0021_game_account_listings' }
    if ($state -cne "socialone_db|$head|1|0") {throw 'Main identity, migration or reconciliation mismatch.'}
    $state
}
function Confirm-Previous {
    $mount=Invoke-LocalDocker inspect socialone-v4-test-postgres-1 --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
    if ($mount -cne $previousVolume) {throw 'Previous volume mismatch.'}
    $old=Invoke-RestMethod 'http://127.0.0.1:18014/api/v1/ready' -TimeoutSec 6
    if ($old.status -ne 'ok' -or $old.database -ne 'postgresql' -or $old.fixtures -ne $false) {throw 'Previous runtime is not ready.'}
}
function Confirm-IsolatedQA {
    & $root\backend\.venv\Scripts\python.exe -B scripts/qa_runtime.py health
    if ($LASTEXITCODE -ne 0) {throw 'QA identity not verified.'}
}
$vars=@('SOCIALONE_DATABASE_URL','SOCIALONE_MIGRATION_DATABASE_URL','SOCIALONE_POSTGRES_PASSWORD','SOCIALONE_V4_PORT','SOCIALONE_DEMO','SOCIALONE_SHOP_KEY','COMPOSE_PROFILES')
$prior=@{}
foreach ($k in $vars) { $prior[$k]=[Environment]::GetEnvironmentVariable($k,'Process') }
$exclusive=$null
Push-Location -LiteralPath $root
try {
    $authRateLimitArgs=@(Get-AuthRateLimitComposeArguments $Action $env:SOCIALONE_RATE_LIMIT_KEY_SOURCE)
    if ($Action -notin 'Status','Verify','Health') {
        $exclusive=[IO.File]::Open((Join-Path $root 'data/main-local.lock'),[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
    }
    if ($Action -notin 'RevertRefreshIntegration','RollbackLanguageSwitcher','Status','Health','Verify','ReviewIntegration' -and
        (Test-Path -LiteralPath "$root/reports/private/integration-1212/current-app.pending")) {
        throw 'Interrupted application update. Run RevertRefreshIntegration before another mutation.'
    }
    if ((Test-Path -LiteralPath (Join-Path $root $languageSwitcherPending)) -and
        $Action -notin 'RollbackLanguageSwitcher','Status','Health','Verify','ReviewIntegration') {
        throw 'Interrupted Language Switcher release. Run RollbackLanguageSwitcher before another mutation.'
    }
    $pwaInterrupted=Test-Path -LiteralPath (Join-Path $root $pwaPending)
    $pwaSelected=Test-Path -LiteralPath (Join-Path $root $pwaSelector)
    if ($pwaInterrupted -and $Action -notin 'RollbackPwaBackport','Status','Health') {
        throw 'Interrupted PWA release. Run RollbackPwaBackport before another mutation.'
    }
    if ($pwaSelected -and $Action -notin 'RollbackPwaBackport','Status','Health','Verify','Resume','Restart','RestartFrontend','ReviewIntegration') {
        throw 'PWA selector is active. This action is unavailable with the selected frontend release.'
    }
    $dockerHost=Invoke-LocalDocker context inspect --format '{{.Endpoints.docker.Host}}'
    if ($env:DOCKER_HOST -or $dockerHost -notin @('npipe:////./pipe/dockerDesktopLinuxEngine','npipe:////./pipe/docker_engine')) {throw 'Local Docker Desktop required.'}
    $env:SOCIALONE_V4_PORT='8000'
    $env:SOCIALONE_DEMO='0'
    $env:COMPOSE_PROFILES=''
    $env:SOCIALONE_POSTGRES_PASSWORD=Read-MainDPAPI 'postgres'
    $appPassword=Read-MainDPAPI 'app'
    $env:SOCIALONE_DATABASE_URL="postgresql+psycopg://socialone_app:$appPassword@postgres/socialone_db"
    $env:SOCIALONE_MIGRATION_DATABASE_URL="postgresql+psycopg://socialone_migrator:$env:SOCIALONE_POSTGRES_PASSWORD@postgres/socialone_db"
    $env:SOCIALONE_SHOP_KEY=Read-MainDPAPI 'shop'
    if ($Action -like '*Integration') {
        if ($Action -notin 'RecoverIntegration','RevertRefreshIntegration') { Confirm-IsolatedQA }
        & $root\backend\.venv\Scripts\python.exe -B scripts/integrated_local.py $Action
        if ($LASTEXITCODE -ne 0) {throw "Integration action failed: $Action"}
        return
    }
    if ($Action -notin 'Prepare','Status') {
        $mount=Invoke-LocalDocker inspect socialone-v4-postgres-1 --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}'
        if ($mount -ceq $integratedVolume) {
            $integrated=$true
            $volume=$integratedVolume
            $projectArgs+=@('-f','compose.integrated-local.yaml')
            if (Test-Path -LiteralPath "$root/reports/private/integration-1212/current-app.json") {
                $refreshed=$true
                $projectArgs+=@('-f','compose.refresh-local.yaml')
            }
        }
        if ($Action -eq 'Migrate' -and !$integrated -and (Get-MainSql 'SELECT version_num FROM alembic_version') -ceq '0021_game_account_listings') {
            throw 'Use the reviewed restore rehearsal for forward-only migration from the previous main database.'
        }
    }
    $projectArgs+=$authRateLimitArgs
    $languageSwitcherCurrent=Get-LanguageSwitcherSelector -SkipArtifactCheck:($Action -eq 'RollbackLanguageSwitcher')
    if ($null -ne $languageSwitcherCurrent -and $Action -ne 'RollbackLanguageSwitcher') { $projectArgs+=@('-f',$languageSwitcherOverlay) }
    $pwaMainCompose=$projectArgs.Clone()
    $pwaGate=$null
    $pwaCurrent=$null
    if ($Action -in 'DeployPwaBackport','RollbackPwaBackport' -or
        ($pwaSelected -and (!$pwaInterrupted -or $Action -notin 'Status','Health'))) {
        $pwaGate=Invoke-PwaReleaseVerifier 'gate'
        if (!$integrated -or !$refreshed -or $null -eq $languageSwitcherCurrent) { throw 'PWA selector requires the exact integrated r8 profile.' }
        if ($pwaSelected -and $Action -ne 'RollbackPwaBackport') {
            $pwaCurrent=Get-PwaRecord $pwaSelector
            Assert-PwaRecord $pwaCurrent $pwaGate
            Assert-PwaImageTags $pwaGate.releases[$pwaCurrent.state].images
            $projectArgs+=@('-f',(Get-PwaOverlay $pwaCurrent.state))
        }
    }
    Invoke-MainCompose config --quiet
    switch ($Action) {
        'Prepare' {
            if (!$DumpPath -or !$DumpSha256) {throw 'A checksummed main backup is required.'}
            $file=(Resolve-Path -LiteralPath $DumpPath).Path
            if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $DumpSha256) {throw 'Dump digest mismatch.'}
            Confirm-Previous
            Confirm-IsolatedQA
            if ((Invoke-LocalDocker volume ls --format '{{.Name}}') -contains $volume) {throw 'Main storage already present. No restore over an existing volume.'}
            Invoke-MainCompose up --no-build -d --wait --wait-timeout 110 postgres redis
            Confirm-MainStorage
            if ((Get-MainSql "SELECT count(*) FROM pg_tables WHERE schemaname='public'") -ne '0') {throw 'Non-empty main schema.'}
            $temp='/tmp/socialone-restore-'+[guid]::NewGuid().ToString('N')+'.dump'
            Invoke-MainCompose cp $file "postgres:$temp"
            try {
                $remote=(Invoke-MainCompose exec -T postgres sha256sum $temp).Split(' ')[0]
                if ($remote -ne $DumpSha256) { throw 'Unexpected backup bytes.' }
                Invoke-MainCompose exec -T postgres pg_restore -U socialone_migrator --no-owner --no-acl --exit-on-error --single-transaction -d socialone_db $temp
            } finally { Invoke-MainCompose exec -T --user 0 postgres unlink $temp }
            Get-MainSql 'SELECT version_num,(SELECT count(*) FROM users),(SELECT count(*) FROM orders),(SELECT count(*) FROM game_orders),(SELECT count(*) FROM ledger),(SELECT count(*) FROM financial_differences),(SELECT count(*) FROM sqlite_imports) FROM alembic_version'
        }
        'Migrate' {
            Confirm-MainStorage
            if ((Get-MainSql 'SELECT count(*) FROM sqlite_imports') -ne '1') {throw 'No restored main snapshot.'}
            Invoke-MainCompose run --pull never --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend alembic -c backend/alembic.ini upgrade head
            Invoke-MainCompose run --pull never --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend python -B database/scripts/grant_app_role.py
            Test-MainReady
        }
        'Stage' {
            Test-MainReady
            Invoke-MainCompose up --no-build -d --wait --wait-timeout 110 backend renderer
        }
        'Sync' {
            Test-MainReady
            Invoke-MainCompose exec -T backend python -B -m app.providers.sync_local
            Invoke-MainCompose exec -T backend python -B -m app.providers.social_sync
        }
        'Activate' {
            Test-MainReady
            Confirm-Previous
            Confirm-IsolatedQA
            Confirm-ReviewedBuild
            Invoke-MainCompose up --no-build -d --wait --wait-timeout 110 backend renderer worker scheduler nginx
            Invoke-LanguageSwitcherHealth -Port 8000
        }
        'Resume' {
            if ($null -ne $pwaCurrent) {
                $images=$pwaGate.releases[$pwaCurrent.state].images
                Assert-LanguageSwitcherRuntime $images.renderer.image $images.nginx.image
            }
            Confirm-MainStorage
            Invoke-MainCompose start --wait --wait-timeout 110 postgres redis
            Test-MainReady
            Invoke-MainCompose start --wait --wait-timeout 110 backend renderer worker scheduler nginx
            Invoke-LanguageSwitcherHealth -Port 8000
            if ($null -ne $pwaCurrent) { Confirm-PwaRuntime $pwaGate $pwaCurrent.state }
        }
        'DeployPwaBackport' { Invoke-PwaDeployment $pwaGate }
        'RollbackPwaBackport' { Invoke-PwaRollback $pwaGate }
        'DeployLanguageSwitcher' {
            if (!$integrated -or !$refreshed) { throw 'Language Switcher release requires the integrated Main profile.' }
            if ($null -ne $languageSwitcherCurrent) { throw 'Language Switcher candidate is already selected.' }
            if (Test-Path -LiteralPath (Join-Path $root $languageSwitcherPending)) { throw 'A Language Switcher release is already pending.' }
            Test-MainReady
            $report=Join-Path $root 'reports/private/language-switcher-main-hotfix-20261213-r1'
            $candidate=Get-Content -LiteralPath (Join-Path $report 'candidate-r8.json') -Raw | ConvertFrom-Json
            $verdict=Get-Content -LiteralPath (Join-Path $report 'a24-verdict-r8.json') -Raw | ConvertFrom-Json
            $task=Get-Content -LiteralPath (Join-Path $root $languageSwitcherTaskPath) -Raw | ConvertFrom-Json
            if ($candidate.candidate_sha256 -notmatch '^[0-9a-f]{64}$' -or $verdict.verdict -cne 'accept' -or
                $verdict.candidate_sha256 -cne $candidate.candidate_sha256 -or $task.execution.state -cne 'complete' -or
                !$task.assurance.review.accepted -or $task.assurance.review_attempts[-1].candidate_sha256 -cne $candidate.candidate_sha256) {
                throw 'Exact A24 acceptance and completed protected task are required.'
            }
            Invoke-LanguageSwitcherEvidenceVerifier `
                -Candidate 'reports/private/language-switcher-main-hotfix-20261213-r1/candidate-r8.json' `
                -Task $languageSwitcherTaskPath `
                -Verdict 'reports/private/language-switcher-main-hotfix-20261213-r1/a24-verdict-r8.json' `
                -Attempt $task.assurance.review_attempts[-1].attempt_id
            $preimage=Get-Content -LiteralPath (Join-Path $report 'runtime-preimage.json') -Raw | ConvertFrom-Json
            foreach ($service in 'renderer','nginx') {
                $running=Invoke-LocalDocker inspect "socialone-v4-$service-1" --format '{{.Image}}'
                if ($running -cne $preimage.container_preimage.$service.image) { throw "Main $service preimage drifted; deployment refused." }
            }
            $overlay=Join-Path $root $languageSwitcherOverlay
            $images=$candidate.images
            foreach ($service in 'renderer','nginx') {
                $actual=Invoke-LocalDocker image inspect $images.$service.tag --format '{{.Id}}'
                if ($actual -cne $images.$service.image) { throw "Candidate $service image changed." }
            }
            $before=@{renderer=(Invoke-LocalDocker inspect socialone-v4-renderer-1 --format '{{.Image}}');nginx=(Invoke-LocalDocker inspect socialone-v4-nginx-1 --format '{{.Image}}')}
            $selector=@{schema_version=1;state='active';candidate_sha256=$candidate.candidate_sha256;overlay_sha256=(Get-Sha256 $overlay);images=$images;preimage=$before}
            Set-AtomicJson $languageSwitcherPending @{candidate_sha256=$candidate.candidate_sha256;selector=$selector;preimage=$before}
            try {
                Set-AtomicJson $languageSwitcherSelector $selector
                $projectArgs+=@('-f',$languageSwitcherOverlay)
                Invoke-MainCompose up --pull never --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 renderer nginx
                Invoke-LanguageSwitcherHealth -Port 8000
                Assert-LanguageSwitcherRuntime $images.renderer.image $images.nginx.image
                Assert-LanguageSwitcherAssets
                Remove-Item -LiteralPath (Join-Path $root $languageSwitcherPending) -Force
            } catch {
                try {
                    Remove-LanguageSwitcherSelector (Join-Path $root $languageSwitcherSelector)
                    $projectArgs=@('compose','--project-name',$profileName,'-f','compose.yaml','-f','compose.local8000.yaml','-f','compose.integrated-local.yaml','-f','compose.refresh-local.yaml')
                    $projectArgs+=$authRateLimitArgs
                    Invoke-MainCompose up --pull never --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 renderer nginx
                    Invoke-LanguageSwitcherHealth -Port 8000
                    Assert-LanguageSwitcherRuntime $preimage.container_preimage.renderer.image $preimage.container_preimage.nginx.image
                    Invoke-LanguageSwitcherAssets -ManifestPath 'reports/private/integration-1212-final/web-image.json'
                    Move-Item -LiteralPath (Join-Path $root $languageSwitcherPending) -Destination (Join-Path $root "$languageSwitcherPending.rolled-back") -Force
                } catch { throw 'Language Switcher deployment failed and automatic rollback needs operator recovery; pending record retained.' }
                throw 'Language Switcher deployment failed; prior renderer/nginx were restored.'
            }
        }
        'RollbackLanguageSwitcher' {
            $selectorFile=Join-Path $root $languageSwitcherSelector
            $pendingFile=Join-Path $root $languageSwitcherPending
            if (!(Test-Path -LiteralPath $selectorFile) -and !(Test-Path -LiteralPath $pendingFile)) { throw 'No Language Switcher selector or interrupted release exists.' }
            $selectorPath=Join-Path $root $languageSwitcherSelector
            $saved="$selectorPath.rollback-$([guid]::NewGuid().ToString('N'))"
            $hadSelector=Test-Path -LiteralPath $selectorPath
            if (!(Test-Path -LiteralPath $pendingFile)) {
                $active=Get-Content -LiteralPath $selectorPath -Raw | ConvertFrom-Json
                Set-AtomicJson $languageSwitcherPending @{candidate_sha256=$active.candidate_sha256;operation='rollback';selector=$active}
            }
            if ($hadSelector) { Move-Item -LiteralPath $selectorPath -Destination $saved }
            try {
                $projectArgs=@('compose','--project-name',$profileName,'-f','compose.yaml','-f','compose.local8000.yaml','-f','compose.integrated-local.yaml','-f','compose.refresh-local.yaml')
                $projectArgs+=$authRateLimitArgs
                Invoke-MainCompose config --quiet
                Invoke-MainCompose up --pull never --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 renderer nginx
                Invoke-LanguageSwitcherHealth -Port 8000
                $preimage=Get-Content -LiteralPath (Join-Path $root 'reports/private/language-switcher-main-hotfix-20261213-r1/runtime-preimage.json') -Raw | ConvertFrom-Json
                Assert-LanguageSwitcherRuntime $preimage.container_preimage.renderer.image $preimage.container_preimage.nginx.image
                Invoke-LanguageSwitcherAssets -ManifestPath 'reports/private/integration-1212-final/web-image.json'
                if ($hadSelector) { Move-Item -LiteralPath $saved -Destination "$saved.rolled-back" -Force }
                if (Test-Path -LiteralPath $pendingFile) { Move-Item -LiteralPath $pendingFile -Destination "$pendingFile.rolled-back" -Force }
            } catch {
                if ($hadSelector) { Move-Item -LiteralPath $saved -Destination $selectorPath -Force }
                throw
            }
        }
        { $_ -in 'Restart','RestartFrontend' } {
            Test-MainReady
            Confirm-Previous
            Confirm-IsolatedQA
            Confirm-ReviewedBuild
            $services = if ($Action -eq 'RestartFrontend') { @('renderer','nginx') } else { @('backend','renderer','worker','scheduler','nginx') }
            Invoke-MainCompose up --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 @services
            Invoke-LanguageSwitcherHealth -Port 8000
            if ($null -ne $pwaCurrent) { Confirm-PwaRuntime $pwaGate $pwaCurrent.state }
        }
        'Rollback' {
            Confirm-MainStorage
            Confirm-Previous
            # An unavailable QA service must never block recovery of the storefront.
            & "$PSScriptRoot/health-v4-local.ps1" -Port 18014
            Invoke-MainCompose stop nginx scheduler worker renderer backend
            & "$PSScriptRoot/health-v4-local.ps1" -Port 18014
        }
        'Health' {
            Test-MainReady
            Invoke-LanguageSwitcherHealth -Port 8000
            if ($null -ne $pwaCurrent) { Confirm-PwaRuntime $pwaGate $pwaCurrent.state }
        }
        'Verify' { Test-MainReady; Confirm-Previous; Confirm-IsolatedQA }
        'Status' { Invoke-MainCompose ps --format '{{.Name}} {{.State}} {{.Health}} {{.Ports}}' }
    }
} finally {
    if ($null -ne $exclusive) { $exclusive.Dispose() }
    Pop-Location
    foreach ($k in $vars) { [Environment]::SetEnvironmentVariable($k,$prior[$k],'Process') }
}
