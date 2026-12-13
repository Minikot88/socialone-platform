# Guarded, local-only storage helper for Main PostgreSQL closure rehearsals.
# This script never starts/stops containers, runs migrations, or replaces a database.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('Snapshot','Restore','RecoveryTest','VerifySnapshot')][string]$Action,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$')][string]$SnapshotId,
    [string]$TargetContainer,
    [string]$TargetProject,
    [ValidateSet('socialone_db','socialone_stage_0025','socialone_recovery_0021')][string]$TargetDatabase = 'socialone_db',
    [switch]$ConfirmWritersQuiesced
)

$ErrorActionPreference = 'Stop'
$script:MainContainer = 'socialone-v4-postgres-1'
$script:PreviousContainer = 'socialone-v4-test-postgres-1'
$script:ExpectedMainProject = 'socialone-v4'
$script:ExpectedPreviousProject = 'socialone-v4-test'
$script:ExpectedPostgresImage = 'socialone-v4-test-postgres:17.12'
$script:SnapshotRoot = '/var/lib/postgresql/data/.socialone-closure'
$script:SnapshotPath = "$($script:SnapshotRoot)/socialone-main-0021-$SnapshotId.dump"
$script:HashPath = "$($script:SnapshotPath).sha256"
$script:RestoreSnapshotPath = "/snapshot/.socialone-closure/socialone-main-0021-$SnapshotId.dump"

function Invoke-DockerChecked {
    param([Parameter(Mandatory)][string[]]$DockerArgs)
    $result = & docker @DockerArgs 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Docker command failed (exit $LASTEXITCODE); output suppressed." }
    return (($result | ForEach-Object { [string]$_ }) -join [Environment]::NewLine).Trim()
}

function Invoke-ContainerShell {
    param(
        [Parameter(Mandatory)][string]$Container,
        [Parameter(Mandatory)][string]$Script,
        [Parameter()][string[]]$ScriptArgs = @(),
        [string]$User = 'postgres'
    )
    $argsList = @('exec','--user',$User,$Container,'sh','-ec',$Script,'_') + $ScriptArgs
    return Invoke-DockerChecked -DockerArgs $argsList
}

function Assert-LocalDockerDesktop {
    if ($env:DOCKER_HOST) { throw 'DOCKER_HOST override is forbidden; use the approved local Docker Desktop context.' }
    $context = Invoke-DockerChecked -DockerArgs @('context','show')
    if ($context -ne 'desktop-linux') { throw 'The active Docker context is not desktop-linux.' }
    $endpoint = Invoke-DockerChecked -DockerArgs @('context','inspect','desktop-linux','--format','{{.Endpoints.docker.Host}}')
    if ($endpoint -notin @('npipe:////./pipe/dockerDesktopLinuxEngine','npipe:////./pipe/docker_engine')) {
        throw 'Docker Desktop local named pipe was not confirmed.'
    }
    $info = Invoke-DockerChecked -DockerArgs @('info','--format','{{.OSType}}|{{.OperatingSystem}}')
    if ($info -notmatch '^linux\|Docker Desktop') { throw 'Docker engine is not local Docker Desktop Linux.' }
}

function Get-ContainerInfo {
    param([Parameter(Mandatory)][string]$Container)
    # Select only non-secret runtime identity fields; never retrieve container environment values.
    $format = '{{.Name}}|{{.State.Running}}|{{.Config.Image}}|{{index .Config.Labels "com.docker.compose.project"}}|{{index .Config.Labels "com.docker.compose.service"}}|{{.Image}}|{{json .NetworkSettings.Ports}}|{{json .Mounts}}|{{json .NetworkSettings.Networks}}'
    $raw = Invoke-DockerChecked -DockerArgs @('inspect','--format',$format,$Container)
    $parts = $raw -split '\|',9
    if ($parts.Count -ne 9) { throw 'Could not parse selected Docker container metadata.' }
    try {
        $ports = $parts[6] | ConvertFrom-Json -ErrorAction Stop
        $mounts = $parts[7] | ConvertFrom-Json -ErrorAction Stop
        $networks = $parts[8] | ConvertFrom-Json -ErrorAction Stop
    } catch { throw 'Could not parse selected Docker container metadata.' }
    return [pscustomobject]@{
        Name=$parts[0]
        State=[pscustomobject]@{ Running=($parts[1] -eq 'true') }
        Config=[pscustomobject]@{
            Image=$parts[2]
            Labels=[pscustomobject]@{ 'com.docker.compose.project'=$parts[3]; 'com.docker.compose.service'=$parts[4] }
        }
        Image=$parts[5]
        NetworkSettings=[pscustomobject]@{ Ports=$ports; Networks=$networks }
        Mounts=@($mounts)
    }
}

function Assert-ClosedContainer {
    param(
        [Parameter(Mandatory)]$Info,
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][string]$Project,
        [switch]$RequireMainVolume
    )
    if ($Info.Name -ne "/$Name" -or !$Info.State.Running) { throw "Expected running container $Name." }
    if ($Info.Config.Image -ne $script:ExpectedPostgresImage) { throw "Unexpected PostgreSQL image on $Name." }
    if ($Info.Config.Labels.'com.docker.compose.project' -ne $Project -or $Info.Config.Labels.'com.docker.compose.service' -ne 'postgres') {
        throw "Unexpected Compose identity for $Name."
    }
    if ($Info.NetworkSettings.Ports.'5432/tcp') { throw "PostgreSQL container $Name publishes a host port." }
    $pgMount = @($Info.Mounts | Where-Object { $_.Destination -eq '/var/lib/postgresql/data' })
    if ($pgMount.Count -ne 1 -or $pgMount[0].Type -ne 'volume') { throw "Unexpected PostgreSQL data mount on $Name." }
    if ($RequireMainVolume) {
        if ($pgMount[0].Name -ne 'socialone-v4_postgres-alpine-data') { throw 'Main PostgreSQL volume identity mismatch.' }
        $owner = Invoke-DockerChecked -DockerArgs @('volume','inspect',$pgMount[0].Name,'--format','{{index .Labels "com.docker.compose.project"}}')
        if ($owner -ne $Project) { throw 'Main PostgreSQL volume owner mismatch.' }
    }
    return $pgMount[0]
}

function Assert-PreviousSeparate {
    $previous = Get-ContainerInfo -Container $script:PreviousContainer
    $mount = Assert-ClosedContainer -Info $previous -Name $script:PreviousContainer -Project $script:ExpectedPreviousProject
    if ($mount.Name -ne 'socialone-v4-test_postgres-alpine-data' -or $mount.Name -eq 'socialone-v4_postgres-alpine-data') {
        throw 'Previous 18014 PostgreSQL volume identity/separation mismatch.'
    }
}

function Invoke-IdentityQuery {
    param([Parameter(Mandatory)][string]$Container,[string]$Database='socialone_db')
    $sql = @'
SELECT current_database() || '|' || current_user || '|' || session_user || '|' ||
       COALESCE((SELECT version_num FROM alembic_version LIMIT 1),'missing') || '|' ||
       (SELECT count(*) FROM users) || '|' || (SELECT count(*) FROM orders) || '|' ||
       (SELECT count(*) FROM game_orders) || '|' || (SELECT count(*) FROM ledger) || '|' ||
       (SELECT count(*) FROM financial_differences) || '|' || (SELECT count(*) FROM sqlite_imports) || '|' ||
       (SELECT count(*) FROM users u LEFT JOIN
          (SELECT user_id,sum(amount) AS total FROM ledger GROUP BY user_id) l ON u.id=l.user_id
          WHERE u.balance<>coalesce(l.total,0)) || '|' ||
       (SELECT count(*) FROM pg_stat_activity WHERE datname=current_database()
          AND pid<>pg_backend_pid() AND xact_start IS NOT NULL)
'@
    $shell = 'set -eu; export PGPASSWORD="${POSTGRES_PASSWORD:?}"; exec psql -X -qAt -v ON_ERROR_STOP=1 -U socialone_migrator -d "$1" -c "$2"'
    return Invoke-ContainerShell -Container $Container -Script $shell -ScriptArgs @($Database,$sql)
}

function Assert-0021Proof {
    param([Parameter(Mandatory)][string]$Proof,[string]$Database='socialone_db')
    $fields = $Proof.Trim() -split '\|'
    if ($fields.Count -ne 12) { throw 'Database proof has an unexpected shape.' }
    if ($fields[0] -ne $Database -or $fields[1] -ne 'socialone_migrator' -or $fields[2] -ne 'socialone_migrator' -or $fields[3] -ne '0021_game_account_listings') {
        throw 'Database identity or expected 0021 revision mismatch.'
    }
    if ($fields[8] -ne '0' -or $fields[10] -ne '0' -or $fields[11] -ne '0') {
        throw 'Financial differences, ledger mismatch, or an active transaction was detected.'
    }
    return [pscustomobject]@{
        database=$fields[0]; role=$fields[1]; revision=$fields[3]
        users=[long]$fields[4]; orders=[long]$fields[5]; game_orders=[long]$fields[6]
        ledger_rows=[long]$fields[7]; financial_differences=[long]$fields[8]
        sqlite_imports=[long]$fields[9]; ledger_mismatches=[long]$fields[10]
        active_transactions=[long]$fields[11]
    }
}

function Get-SnapshotDigest {
    param([Parameter(Mandatory)][string]$Container,[Parameter(Mandatory)][string]$DumpPath)
    $scriptText = 'set -eu; test -f "$1"; test -f "$1.sha256"; owner=$(stat -c %U:%G "$1"); mode=$(stat -c %a "$1"); hash_owner=$(stat -c %U:%G "$1.sha256"); hash_mode=$(stat -c %a "$1.sha256"); [ "$owner" = "postgres:postgres" ]; [ "$mode" = "600" ]; [ "$hash_owner" = "postgres:postgres" ]; [ "$hash_mode" = "600" ]; digest=$(sha256sum "$1" | cut -d " " -f1); expected=$(cut -d " " -f1 "$1.sha256"); [ "$digest" = "$expected" ]; printf "%s" "$digest"'
    return Invoke-ContainerShell -Container $Container -Script $scriptText -ScriptArgs @($DumpPath)
}

function Assert-Target {
    if (!$TargetContainer -or !$TargetProject) { throw 'Restore actions require -TargetContainer and -TargetProject for the isolated PostgreSQL target.' }
    if ($TargetContainer -notmatch '^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$' -or $TargetProject -notmatch '^[A-Za-z0-9][A-Za-z0-9_.-]{0,62}$') {
        throw 'Unsafe target container or project identifier.'
    }
    if ($TargetContainer -in @($script:MainContainer,$script:PreviousContainer)) { throw 'Restore target cannot be main or rollback PostgreSQL.' }
    $source = Get-ContainerInfo -Container $script:MainContainer
    $sourceMount = Assert-ClosedContainer -Info $source -Name $script:MainContainer -Project $script:ExpectedMainProject -RequireMainVolume
    $target = Get-ContainerInfo -Container $TargetContainer
    if ($target.Config.Image -ne $source.Config.Image -or $target.Image -ne $source.Image) { throw 'Isolated target must use the exact main PostgreSQL image ID.' }
    $mount = Assert-ClosedContainer -Info $target -Name $TargetContainer -Project $TargetProject
    if ($mount.Name -eq 'socialone-v4_postgres-alpine-data' -or $mount.Name -eq 'socialone-v4-test_postgres-alpine-data') {
        throw 'Target PostgreSQL must use its own isolated data volume.'
    }
    $recoveryMount = @($target.Mounts | Where-Object { $_.Name -eq $sourceMount.Name -and $_.Destination -eq '/snapshot' -and $_.RW -eq $false })
    if ($recoveryMount.Count -ne 1) { throw 'The source Main data volume must be mounted read-only at /snapshot in the isolated target.' }
    $networkNames = @($target.NetworkSettings.Networks.PSObject.Properties.Name)
    if ($networkNames.Count -lt 1) { throw 'Target PostgreSQL has no isolated Docker network.' }
    foreach ($networkName in $networkNames) {
        $networkJson = Invoke-DockerChecked -DockerArgs @('network','inspect',$networkName)
        $network = (($networkJson | ConvertFrom-Json -ErrorAction Stop)[0])
        if (!$network.Internal) { throw 'Isolated restore target network must be marked internal.' }
    }
    return $target
}

function Test-EmptyDatabase {
    param([Parameter(Mandatory)][string]$Container,[Parameter(Mandatory)][string]$Database)
    $existsSql = "SELECT count(*) FROM pg_database WHERE datname='$Database'"
    $shell = 'set -eu; export PGPASSWORD="${POSTGRES_PASSWORD:?}"; exec psql -X -qAt -v ON_ERROR_STOP=1 -U socialone_migrator -d postgres -c "$1"'
    $exists = (Invoke-ContainerShell -Container $Container -Script $shell -ScriptArgs @($existsSql)).Trim()
    if ($exists -eq '0') { return $false }
    if ($exists -ne '1') { throw "Unexpected database catalog result for $Database." }
    $emptySql = "SELECT (SELECT count(*) FROM information_schema.tables WHERE table_schema='public') || '|' || (SELECT count(*) FROM information_schema.sequences WHERE sequence_schema='public') || '|' || (SELECT count(*) FROM pg_class WHERE relnamespace='public'::regnamespace AND relkind IN ('r','p','v','m','S','f')) || '|' || (SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()) || '|' || (SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid() AND xact_start IS NOT NULL)"
    $targetShell = 'set -eu; export PGPASSWORD="${POSTGRES_PASSWORD:?}"; exec psql -X -qAt -v ON_ERROR_STOP=1 -U socialone_migrator -d "$1" -c "$2"'
    $empty = (Invoke-ContainerShell -Container $Container -Script $targetShell -ScriptArgs @($Database,$emptySql)).Trim() -split '\|'
    if ($empty.Count -ne 5 -or $empty[0] -ne '0' -or $empty[1] -ne '0' -or $empty[2] -ne '0' -or $empty[3] -ne 'socialone_migrator' -or $empty[4] -ne '0') {
        throw "Target database $Database is not empty; refusing restore."
    }
    return $true
}

function Invoke-RestoreIntoEmptyDatabase {
    param([Parameter(Mandatory)][string]$Container,[Parameter(Mandatory)][string]$Database,[Parameter(Mandatory)][string]$DumpPath)
    $exists = Test-EmptyDatabase -Container $Container -Database $Database
    if (!$exists) {
        if ($Database -eq 'socialone_db') { throw 'Expected fresh socialone_db from the isolated PostgreSQL image.' }
        $create = 'set -eu; export PGPASSWORD="${POSTGRES_PASSWORD:?}"; exec createdb -U socialone_migrator -T template0 "$1"'
        $null = Invoke-ContainerShell -Container $Container -Script $create -ScriptArgs @($Database)
    }
    $restore = 'set -eu; export PGPASSWORD="${POSTGRES_PASSWORD:?}"; exec pg_restore --no-password --no-owner --no-acl --exit-on-error --single-transaction -U socialone_migrator -d "$1" "$2"'
    $null = Invoke-ContainerShell -Container $Container -Script $restore -ScriptArgs @($Database,$DumpPath)
    $proof = (Invoke-IdentityQuery -Container $Container -Database $Database).Trim()
    return Assert-0021Proof -Proof $proof -Database $Database
}

try {
    Assert-LocalDockerDesktop

    if ($Action -eq 'Snapshot') {
        if (!$ConfirmWritersQuiesced) { throw 'Snapshot requires -ConfirmWritersQuiesced after the parent has frozen application and worker writes.' }
        $main = Get-ContainerInfo -Container $script:MainContainer
        $null = Assert-ClosedContainer -Info $main -Name $script:MainContainer -Project $script:ExpectedMainProject -RequireMainVolume
        Assert-PreviousSeparate
        $proof = Assert-0021Proof -Proof (Invoke-IdentityQuery -Container $script:MainContainer)
        $shell = @'
set -eu
umask 077
export PGPASSWORD="${POSTGRES_PASSWORD:?}"
install -d -o postgres -g postgres -m 0700 /var/lib/postgresql/data/.socialone-closure
test ! -e "$1" && test ! -e "$1.sha256"
pg_dump --no-password --host=/var/run/postgresql --username=socialone_migrator --dbname=socialone_db --format=custom --file="$1"
chown postgres:postgres "$1"
chmod 0600 "$1"
sha256sum "$1" > "$1.sha256"
chown postgres:postgres "$1.sha256"
chmod 0600 "$1.sha256"
sha256sum -c "$1.sha256" >/dev/null
test "$(stat -c %a /var/lib/postgresql/data/.socialone-closure)" = 700
'@
        $null = Invoke-ContainerShell -Container $script:MainContainer -Script $shell -ScriptArgs @($script:SnapshotPath)
        $digest = Get-SnapshotDigest -Container $script:MainContainer -DumpPath $script:SnapshotPath
        $inventory = Invoke-ContainerShell -Container $script:MainContainer -Script 'set -eu; pg_restore --list "$1" >/dev/null; stat -c %s "$1"' -ScriptArgs @($script:SnapshotPath)
        [pscustomobject]@{ action='Snapshot'; path=$script:SnapshotPath; sha256=$digest; bytes=[long]$inventory; directory_mode='0700'; file_mode='0600'; owner='postgres:postgres'; preimage=$proof }
        exit 0
    }

    if ($Action -eq 'VerifySnapshot') {
        $main = Get-ContainerInfo -Container $script:MainContainer
        $null = Assert-ClosedContainer -Info $main -Name $script:MainContainer -Project $script:ExpectedMainProject -RequireMainVolume
        Assert-PreviousSeparate
        $digest = Get-SnapshotDigest -Container $script:MainContainer -DumpPath $script:SnapshotPath
        $bytes = Invoke-ContainerShell -Container $script:MainContainer -Script 'set -eu; pg_restore --list "$1" >/dev/null; stat -c %s "$1"' -ScriptArgs @($script:SnapshotPath)
        [pscustomobject]@{ action='VerifySnapshot'; path=$script:SnapshotPath; sha256=$digest; bytes=[long]$bytes; verified_inside_container=$true }
        exit 0
    }

    $target = Assert-Target
    $digest = Get-SnapshotDigest -Container $TargetContainer -DumpPath $script:RestoreSnapshotPath
    $null = Invoke-ContainerShell -Container $TargetContainer -Script 'set -eu; pg_restore --list "$1" >/dev/null' -ScriptArgs @($script:RestoreSnapshotPath)

    if ($Action -eq 'Restore') {
        $proof = Invoke-RestoreIntoEmptyDatabase -Container $TargetContainer -Database $TargetDatabase -DumpPath $script:RestoreSnapshotPath
        [pscustomobject]@{ action='Restore'; target_container=$TargetContainer; target_project=$TargetProject; database=$TargetDatabase; revision=$proof.revision; sha256=$digest; financial_differences=$proof.financial_differences; ledger_mismatches=$proof.ledger_mismatches; target_volume_separate=$true }
        exit 0
    }

    if ($Action -eq 'RecoveryTest') {
        if ($TargetDatabase -ne 'socialone_recovery_0021') { throw 'RecoveryTest is pinned to the dedicated socialone_recovery_0021 database.' }
        $proof = Invoke-RestoreIntoEmptyDatabase -Container $TargetContainer -Database $TargetDatabase -DumpPath $script:RestoreSnapshotPath
        [pscustomobject]@{ action='RecoveryTest'; target_container=$TargetContainer; database=$TargetDatabase; revision=$proof.revision; sha256=$digest; financial_differences=$proof.financial_differences; ledger_mismatches=$proof.ledger_mismatches; target_volume_separate=$true }
        exit 0
    }
}
catch {
    [Console]::Error.WriteLine("Guarded storage action stopped: $($_.Exception.Message)")
    exit 1
}
