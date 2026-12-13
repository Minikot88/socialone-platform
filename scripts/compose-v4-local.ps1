param(
    [Parameter(Mandatory=$true)][ValidateSet('Setup','Build','Upgrade','Start','Stop','Restart','RestartFrontend','Health','Backup','RestoreCheck')]
    [string]$Action,
    [switch]$Test,
    [switch]$LiveReadOnly24Term,
    [switch]$LiveReadOnly24Social,
    [ValidateRange(60,86400)][int]$SocialSyncSeconds = 3600,
    [string]$Snapshot,
    [ValidatePattern('^[0-9a-fA-F]{64}$')][string]$SnapshotSha256,
    [string]$DumpPath,
    [ValidatePattern('^[0-9a-fA-F]{64}$')][string]$DumpSha256,
    [switch]$NativeMedia,
    [string]$ManifestPath,
    [ValidatePattern('^[0-9a-fA-F]{64}$')][string]$ManifestSha256
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
function Get-BackupFile([string]$Path) {
    $absolute = [IO.Path]::GetFullPath($Path, (Get-Location).ProviderPath)
    if ($absolute -notmatch '^[A-Za-z]:[\\/][^:\r\n]+$' -or
        [IO.DriveInfo]::new($absolute.Substring(0, 3)).DriveType -ne [IO.DriveType]::Fixed) {
        throw 'Expected a file on a local fixed drive.'
    }
    $item = Get-Item -LiteralPath $absolute -Force
    if ($item -isnot [IO.FileInfo] -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Expected a regular local backup file.'
    }
    for ($parent = $item.Directory; $null -ne $parent; $parent = $parent.Parent) {
        if ($parent.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Backup paths cannot cross reparse points.' }
    }
    $item.FullName
}

function Copy-VerifiedBackupFile([string]$Source, [string]$Destination, [string]$Sha256) {
    [IO.File]::Copy((Get-BackupFile $Source), $Destination, $false)
    if ((Get-FileHash -LiteralPath $Destination -Algorithm SHA256).Hash -ne $Sha256) { throw 'Backup SHA-256 mismatch.' }
}

function Remove-BackupScratch([IO.DirectoryInfo]$Scratch) {
    $path = (Resolve-Path -LiteralPath $Scratch.FullName).Path
    $temp = (Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path.TrimEnd('\','/')
    if ($path -cne $Scratch.FullName -or $Scratch.Parent.FullName.TrimEnd('\','/') -ne $temp -or
        !$Scratch.Name.StartsWith('socialone-media-', [StringComparison]::Ordinal) -or
        ($Scratch.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Unexpected backup scratch directory.' }
    Remove-Item -LiteralPath $path -Recurse -Force
}

function Invoke-OfflinePgRestore {
    $tool = Join-Path $root '.local-tools/v4-postgres/pgsql/bin/pg_restore.exe'
    if (!(Test-Path -LiteralPath $tool -PathType Leaf)) { throw 'The local PostgreSQL archive reader is unavailable.' }
    & $tool @args 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the PostgreSQL archive.' }
}

function Read-BackupDump([string]$Dump, [string]$Database) {
    $catalog = @(Invoke-OfflinePgRestore --list $Dump)
    $identity = @($catalog | Where-Object { $_ -cmatch '^;\s+dbname: [a-z_0-9]+$' })
    if ($identity.Count -ne 1 -or $identity[0] -cnotmatch ('dbname: ' + $Database + '$') -or
        !($catalog -cmatch ' TABLE DATA public users ') -or !($catalog -cmatch ' TABLE DATA public ledger ')) {
        throw 'Unexpected PostgreSQL backup identity or table catalog.'
    }
    if (!($catalog -cmatch ' TABLE DATA public media_assets ')) {
        if ($catalog -cmatch ' TABLE public media_assets ') { throw 'The PostgreSQL archive omits media asset rows.' }
        return
    }
    $copy = @(Invoke-OfflinePgRestore --data-only --schema=public --table=media_assets --file=- $Dump)
    $inside = $false
    $done = $false
    $urlIndex = -1
    $columns = @()
    foreach ($line in $copy) {
        if ($line -cmatch '^COPY public\.media_assets \(([^)]+)\) FROM stdin;$') {
            if ($inside -or $done) { throw 'Unexpected media COPY stream.' }
            $columns = $Matches[1] -split ', '
            $urlIndex = [array]::IndexOf($columns, 'url')
            if ($urlIndex -lt 0) { throw 'The PostgreSQL archive omits the media URL column.' }
            $inside = $true
        } elseif ($inside -and $line -ceq '\.') {
            $inside = $false
            $done = $true
        } elseif ($inside) {
            $fields = $line.Split("`t")
            if ($fields.Count -ne $columns.Count) { throw 'Unexpected media COPY row.' }
            $url = $fields[$urlIndex]
            if ($url.StartsWith('/api/v1/media/', [StringComparison]::Ordinal)) {
                if ($url -cnotmatch '^/api/v1/media/([0-9a-f]{32}\.(?:png|jpg))$') { throw 'Invalid local media reference in backup.' }
                $Matches[1]
            }
        }
    }
    if (!$done) { throw 'The PostgreSQL archive has no complete media COPY stream.' }
}

function Read-MediaArchive([string]$Archive, [string]$RestoreTo) {
    $seen = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    $zip = [IO.Compression.ZipFile]::OpenRead($Archive)
    try {
        foreach ($entry in ($zip.Entries | Sort-Object Name)) {
            $fileType = ($entry.ExternalAttributes -shr 16) -band 0xf000
            if ($entry.FullName -cnotmatch '^[0-9a-f]{32}\.(png|jpg)$' -or !$seen.Add($entry.FullName) -or
                $fileType -notin 0,0x8000 -or $entry.Length -lt 1 -or $entry.Length -gt 1MB) {
                throw 'Unsafe media archive entry.'
            }
            $bytes = [byte[]]::new($entry.Length)
            $content = $entry.Open()
            try {
                $content.ReadExactly($bytes)
                if ($content.ReadByte() -ne -1) { throw 'Media archive entry size mismatch.' }
            } finally { $content.Dispose() }
            if ($RestoreTo) {
                $file = Join-Path $RestoreTo $entry.FullName
                $target = [IO.File]::Open($file, [IO.FileMode]::CreateNew)
                try { $target.Write($bytes, 0, $bytes.Length) } finally { $target.Dispose() }
                $sha = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
            } else { $sha = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)) }
            [ordered]@{ name = $entry.FullName; bytes = $entry.Length; sha256 = $sha }
        }
    } finally { $zip.Dispose() }
}

function Assert-BackupMediaCoverage([object[]]$Files, [string[]]$References) {
    $names = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    foreach ($file in $Files) { [void]$names.Add($file.name) }
    foreach ($reference in $References) {
        if (!$names.Contains($reference)) { throw 'A local media reference has no file in the backup.' }
    }
}

# Both storage sources use the same managed-file rules and exclusive archive creation.
$mediaArchiveProgram = @'
import os, re, stat, sys, zipfile

root, destination = sys.argv[1:]
if os.path.lexists(root) and (os.path.islink(root) or not os.path.isdir(root)):
    raise SystemExit("Invalid media root")
with zipfile.ZipFile(destination, mode="x") as archive:
    if os.path.isdir(root):
        with os.scandir(root) as entries:
            items = sorted(entries, key=lambda entry: entry.name)
        for item in items:
            info = os.stat(item.path, follow_symlinks=False)
            if (not re.fullmatch(r"[0-9a-f]{32}\.(png|jpg)", item.name)
                    or not stat.S_ISREG(info.st_mode) or getattr(info, "st_file_attributes", 0) & 1024
                    or info.st_nlink != 1 or not 0 < info.st_size <= 1048576):
                raise SystemExit("Invalid managed media entry")
            with open(item.path, "rb") as handle:
                data = handle.read(1048577)
            if len(data) != info.st_size:
                raise SystemExit("Managed media changed during capture")
            archive.writestr(item.name, data)
'@

function Invoke-BackupDocker {
    if ($env:DOCKER_CONTEXT -or $env:DOCKER_HOST -or $env:DOCKER_TLS_VERIFY) { throw 'Refuse Docker endpoint overrides for backup.' }
    & docker --host 'npipe:////./pipe/dockerDesktopLinuxEngine' @args 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Local Docker backup command failed.' }
}

function Get-ComposeBackupSource([string]$Project) {
    $postgres = Invoke-BackupDocker inspect "$Project-postgres-1" --format '{{.Id}}|{{index .Config.Labels "com.docker.compose.project"}}|{{index .Config.Labels "com.docker.compose.service"}}'
    if ($postgres -cnotmatch ('^([0-9a-f]{64})\|' + [regex]::Escape($Project) + '\|postgres$')) { throw 'Unexpected backup database container.' }
    $postgresId = $Matches[1]
    $backendIds = @(Invoke-BackupDocker ps --all --no-trunc --filter "label=com.docker.compose.project=$Project" `
        --filter 'label=com.docker.compose.service=backend' --format '{{.ID}}')
    if (!$backendIds.Count) { return @{ postgres = $postgresId } }
    if ($backendIds.Count -ne 1 -or $backendIds[0] -cnotmatch '^[0-9a-f]{64}$') { throw 'Unexpected backup backend identity.' }
    $backend = Invoke-BackupDocker inspect $backendIds[0] --format '{{.Image}}|{{index .Config.Labels "com.docker.compose.project"}}|{{index .Config.Labels "com.docker.compose.service"}}|{{range .Mounts}}{{if eq .Destination "/var/lib/socialone/media"}}{{.Type}}:{{.Name}}{{end}}{{end}}|{{range .Config.Env}}{{if eq (index (split . "=") 0) "SOCIALONE_MEDIA_DIR"}}{{.}}{{end}}{{end}}'
    if ($backend -cnotmatch ('^(sha256:[0-9a-f]{64})\|' + [regex]::Escape($Project) + '\|backend\|([^|]*)\|([^|]*)$')) { throw 'Unexpected backup backend container.' }
    $image, $mount, $mediaConfig = $Matches[1], $Matches[2], $Matches[3]
    $volume = $null
    if ($mount) {
        $volume = "${Project}_media-assets"
        if ($mount -cne "volume:$volume" -or $mediaConfig -cne 'SOCIALONE_MEDIA_DIR=/var/lib/socialone/media') {
            throw 'Unexpected backend media mount or directory.'
        }
        $labels = Invoke-BackupDocker volume inspect $volume --format '{{index .Labels "com.docker.compose.project"}}|{{index .Labels "com.docker.compose.volume"}}'
        if ($labels -cne "$Project|media-assets") { throw 'Unexpected media volume ownership.' }
    }
    @{ postgres = $postgresId; image = $image; volume = $volume }
}

function New-MediaArchive([string]$Destination, [hashtable]$ComposeSource) {
    if ($ComposeSource) {
        $folder = Split-Path -Parent $Destination
        if ($folder.Contains(',')) { throw 'Use a temporary directory without a comma for the media capture.' }
        $out = '/out/' + (Split-Path -Leaf $Destination)
        Invoke-BackupDocker run --rm --pull=never --network=none --read-only --cap-drop=ALL `
            --security-opt=no-new-privileges --user=10001:10001 `
            --mount "type=volume,source=$($ComposeSource.volume),target=/media,readonly,volume-nocopy" `
            --mount "type=bind,source=$folder,target=/out" --entrypoint /usr/local/bin/python `
            $ComposeSource.image -I -B -c $mediaArchiveProgram /media $out
    } else {
        $media = Join-Path $root 'data/media'
        foreach ($directory in @((Join-Path $root 'data'), $media)) {
            if ((Test-Path -LiteralPath $directory) -and
                ((Get-Item -LiteralPath $directory -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw 'Native media paths cannot cross reparse points.'
            }
        }
        $python = Join-Path $root 'backend/.venv/Scripts/python.exe'
        & $python -I -B -c $mediaArchiveProgram $media $Destination 2>$null
        if ($LASTEXITCODE -ne 0) { throw 'Native media capture failed.' }
    }
}

function Save-ComposeDump([hashtable]$Source, [string]$Destination) {
    $workingDump = '/tmp/socialone-' + [Guid]::NewGuid().ToString('N') + '.dump'
    try {
        Invoke-BackupDocker exec $Source.postgres pg_dump -U socialone_migrator --format=custom "--file=$workingDump" socialone_db
        Invoke-BackupDocker cp "$($Source.postgres):$workingDump" $Destination
    } finally { Invoke-BackupDocker exec $Source.postgres rm -f $workingDump }
}

function Invoke-StorageBackup([string]$Project, [bool]$Native, [string]$SourceDump, [string]$SourceSha) {
    $database = if ($Native) { 'socialone_r2_rehearsal' } else { 'socialone_db' }
    $compose = if (!$Native) { Get-ComposeBackupSource $Project } else { $null }
    $withMedia = $Native -or $compose.volume
    $scratch = [IO.Directory]::CreateTempSubdirectory('socialone-media-')
    try {
        $dump = Join-Path $scratch.FullName 'socialone_db.dump'
        $archive = Join-Path $scratch.FullName 'media.zip'
        if ($withMedia) { New-MediaArchive $archive $compose }
        if ($Native) { Copy-VerifiedBackupFile $SourceDump $dump $SourceSha }
        else { Save-ComposeDump $compose $dump }
        $references = @(Read-BackupDump $dump $database | Sort-Object -Unique)
        if ($withMedia) {
            $files = @(Read-MediaArchive $archive)
            $second = Join-Path $scratch.FullName 'media-after.zip'
            New-MediaArchive $second $compose
            $after = @(Read-MediaArchive $second)
            if ((ConvertTo-Json -InputObject $files -Compress) -cne (ConvertTo-Json -InputObject $after -Compress)) {
                throw 'Media changed during backup. Retry during a quiet period.'
            }
            Assert-BackupMediaCoverage $files $references
        } else { Assert-BackupMediaCoverage @() $references }

        $stamp = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfffZ', [Globalization.CultureInfo]::InvariantCulture)
        $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 12)
        $profile = if ($Native) { 'native-18015' } else { $Project }
        $folder = Join-Path $env:LOCALAPPDATA "SocialOne/private-backups/$profile-$stamp-$suffix"
        New-Item -ItemType Directory -Path $folder | Out-Null
        $savedDump = Join-Path $folder 'socialone_db.dump'
        $originalDumpHash = (Get-FileHash -LiteralPath $dump -Algorithm SHA256).Hash
        Copy-VerifiedBackupFile $dump $savedDump $originalDumpHash
        $dumpHash = Get-FileHash -LiteralPath $savedDump -Algorithm SHA256
        if ($withMedia) {
            $savedMedia = Join-Path $folder 'media.zip'
            $mediaHash = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
            Copy-VerifiedBackupFile $archive $savedMedia $mediaHash
            $manifest = [ordered]@{ version = 1; source = $profile; database = $database;
                dump_sha256 = $dumpHash.Hash; media_sha256 = $mediaHash;
                files = $files; local_references = $references.Count }
            $pending = Join-Path $folder 'backup-manifest.pending'
            New-Item -Path $pending -ItemType File -Value ($manifest | ConvertTo-Json -Depth 4) | Out-Null
            $published = Join-Path $folder 'backup-manifest.json'
            [IO.File]::Move($pending, $published, $false)
            Get-FileHash -LiteralPath $published -Algorithm SHA256
        } else { $dumpHash }
    } finally { Remove-BackupScratch $scratch }
}

function Invoke-StorageRestoreCheck([string]$Manifest, [string]$ManifestSha, [string]$SourceDump, [string]$SourceSha) {
    $scratch = [IO.Directory]::CreateTempSubdirectory('socialone-media-')
    try {
        $dump = Join-Path $scratch.FullName 'socialone_db.dump'
        if (!$Manifest) {
            $source = Get-BackupFile $SourceDump
            $folder = Split-Path -Parent $source
            foreach ($companion in 'backup-manifest.json','backup-manifest.pending','media.zip') {
                if (Test-Path -LiteralPath (Join-Path $folder $companion)) {
                    throw 'Provide the completed manifest and its SHA-256 for this media backup.'
                }
            }
            Copy-VerifiedBackupFile $source $dump $SourceSha
            $references = @(Read-BackupDump $dump 'socialone_db')
            Assert-BackupMediaCoverage @() $references
            [pscustomobject]@{ status = 'ok'; scope = 'offline dump catalog'; media_files = 0; local_references = 0 }
            return
        }

        $source = Get-BackupFile $Manifest
        $localManifest = Join-Path $scratch.FullName 'backup-manifest.json'
        Copy-VerifiedBackupFile $source $localManifest $ManifestSha
        $receipt = Get-Content -LiteralPath $localManifest -Raw | ConvertFrom-Json -AsHashtable
        $native = $receipt.source -ceq 'native-18015'
        $database = if ($native) { 'socialone_r2_rehearsal' } else { 'socialone_db' }
        if ($receipt.version -ne 1 -or (!$native -and $receipt.source -cnotin 'socialone-v4','socialone-v4-test') -or
            $receipt.database -cne $database -or $receipt.dump_sha256 -notmatch '^[0-9a-f]{64}$' -or
            $receipt.media_sha256 -notmatch '^[0-9a-f]{64}$' -or $receipt.files -isnot [array] -or
            $receipt.local_references -isnot [long] -or $receipt.local_references -lt 0) { throw 'Invalid media backup manifest.' }
        $folder = Split-Path -Parent $source
        Copy-VerifiedBackupFile (Join-Path $folder 'socialone_db.dump') $dump $receipt.dump_sha256
        $archive = Join-Path $scratch.FullName 'media.zip'
        Copy-VerifiedBackupFile (Join-Path $folder 'media.zip') $archive $receipt.media_sha256
        $restored = Join-Path $scratch.FullName 'restored-media'
        New-Item -ItemType Directory -Path $restored | Out-Null
        $files = @(Read-MediaArchive $archive $restored)
        if ((ConvertTo-Json -InputObject $files -Compress) -cne (ConvertTo-Json -InputObject $receipt.files -Compress)) {
            throw 'Restored media does not match the file manifest.'
        }
        $references = @(Read-BackupDump $dump $database | Sort-Object -Unique)
        Assert-BackupMediaCoverage $files $references
        if ($references.Count -ne $receipt.local_references) { throw 'Restored media reference count does not match the manifest.' }
        [pscustomobject]@{ status = 'ok'; scope = 'offline media and dump references'; media_files = $files.Count; local_references = $references.Count }
    } finally { Remove-BackupScratch $scratch }
}

# -Test is the historical Compose name of the rollback volume. Never use it for write QA.
if ($LiveReadOnly24Term -or $LiveReadOnly24Social) { throw 'Use main-local.ps1 -Action Sync for provider reads.' }
if ($Action -eq 'RestoreCheck') {
    if ($Test -or $NativeMedia -or (($ManifestPath -and $ManifestSha256) -eq ($DumpPath -and $DumpSha256)) -or
        ($ManifestPath -and !$ManifestSha256) -or ($ManifestSha256 -and !$ManifestPath) -or
        ($DumpPath -and !$DumpSha256) -or ($DumpSha256 -and !$DumpPath)) {
        throw 'Provide either a manifest and its SHA-256 or a legacy Compose dump and its SHA-256.'
    }
    Invoke-StorageRestoreCheck $ManifestPath $ManifestSha256 $DumpPath $DumpSha256
    return
}
if ($Action -eq 'Backup') {
    if ($ManifestPath -or $ManifestSha256 -or ($NativeMedia -and ($Test -or !$DumpPath -or !$DumpSha256)) -or
        (!$NativeMedia -and ($DumpPath -or $DumpSha256))) { throw 'Native media backup requires an explicit native dump and its SHA-256.' }
    $profile = if ($Test) { 'socialone-v4-test' } else { 'socialone-v4' }
    Invoke-StorageBackup $profile $NativeMedia.IsPresent $DumpPath $DumpSha256
    return
}
if ($NativeMedia -or $ManifestPath -or $ManifestSha256) { throw 'Use media arguments with Backup or RestoreCheck.' }
if ($Test -and $Action -notin 'Health','Start','Stop') {
    throw 'Preserve the rollback image and database. Use qa-local.ps1 for isolated test actions.'
}
if (!$Test) {
    if ($Action -eq 'Build') {
        foreach ($part in 'backend','web') {
            & "$root/backend/.venv/Scripts/python.exe" -B scripts/build_main_local.py $part
            if ($LASTEXITCODE) { throw "Build failed for $part." }
        }
        return
    }
    $actions = @{Start='Resume'; Stop='Rollback'; Health='Health'; Restart='Restart'; RestartFrontend='RestartFrontend'}
    if (!$actions.ContainsKey($Action)) { throw 'Use main-local.ps1 with an explicit verified snapshot for storage operations.' }
    & pwsh -NoProfile -File "$PSScriptRoot/main-local.ps1" -Action $actions[$Action]
    if ($LASTEXITCODE) { throw "Main $Action failed." }
    return
}
$project = if ($Test) { 'socialone-v4-test' } else { 'socialone-v4' }
$port = if ($Test) { 18014 } else { 8000 }
$configDir = Join-Path $root 'data\v4-config'
$postgresSecret = Join-Path $configDir 'socialone-v4-test-postgres.dpapi'
$appSecret = Join-Path $configDir 'socialone-v4-test-app.dpapi'
$shopSecret = Join-Path $configDir 'socialone-v4-test-shop.dpapi'

function Read-LocalPassword([string]$Path, [bool]$Create) {
    if (!(Test-Path -LiteralPath $Path)) {
        if (!$Create) { throw "Run Setup for $project before $Action." }
        $generated = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
        $secure = ConvertTo-SecureString $generated -AsPlainText -Force
        try { ConvertFrom-SecureString $secure | Set-Content -LiteralPath $Path -Encoding ASCII }
        finally { $secure.Dispose() }
    }
    $credential = ConvertTo-SecureString (Get-Content -Raw -LiteralPath $Path).Trim()
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($credential)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        $credential.Dispose()
    }
}

function Invoke-Compose {
    & docker compose --project-name $project @composeFiles @args
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose exited with $LASTEXITCODE for $project." }
}

$composeFiles = @('-f', (Join-Path $root 'compose.yaml'))
if (!$Test) { $composeFiles += @('-f', (Join-Path $root 'compose.local8000.yaml')) }
if ($Test -and $Action -in 'Start','Stop') {
    $existing = & docker inspect socialone-v4-test-postgres-1 --format '{{range .Mounts}}{{.Name}}{{end}}'
    if ($LASTEXITCODE -or $existing -ne 'socialone-v4-test_postgres-alpine-data') { throw 'Rollback volume not verified.' }
    # Start and stop existing containers only after loading the matching DPAPI profile.
}
if ($LiveReadOnly24Term) {
    if (!$Test) { throw 'Live read-only configuration is limited to -Test.' }
    $keyFile = Join-Path $root 'apikey-24term.md'
    $keyText = (Get-Content -Raw -LiteralPath $keyFile).Trim()
    if ($keyText -cnotmatch '^24t_[0-9a-fA-F]{60}$') { throw 'The file is not a confirmed 24term key.' }
    Remove-Variable keyText
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null
    $override = Join-Path $configDir "$project-read-only.yaml"
    $safePath = $keyFile.Replace('\','/').Replace("'", "''")
    @"
services:
  backend:
    environment:
      SOCIALONE_24TERM_ENABLED: '1'
      SOCIALONE_24TERM_API_KEY_FILE: /run/secrets/term24_key
      SOCIALONE_24TERM_LIVE_ORDER_ENABLED: '0'
    secrets: [term24_key]
    networks: [private, front]
  worker:
    environment:
      SOCIALONE_24TERM_ENABLED: '1'
      SOCIALONE_24TERM_API_KEY_FILE: /run/secrets/term24_key
      SOCIALONE_24TERM_LIVE_ORDER_ENABLED: '0'
      SOCIALONE_24TERM_SYNC_MINUTES: '60'
    secrets: [term24_key]
    networks: [private, front]
secrets:
  term24_key:
    file: '$safePath'
"@ | Set-Content -LiteralPath $override -Encoding utf8
    $composeFiles += @('-f', $override)
}
if ($LiveReadOnly24Social) {
    if (!$Test) { throw 'Live read-only configuration is limited to -Test.' }
    $keyFile = Join-Path $root 'aptkey-24Social.md'
    $keyText = (Get-Content -Raw -LiteralPath $keyFile).Trim()
    if (!$keyText -or $keyText.StartsWith('24t_') -or $keyText -match '\s') { throw 'Invalid 24Social key file.' }
    Remove-Variable keyText
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null
    $override = Join-Path $configDir "$project-social-read-only.yaml"
    $safePath = $keyFile.Replace('\','/').Replace("'", "''")
    @"
services:
  backend:
    environment:
      SOCIAL_API_ENABLED: '1'
      SOCIAL_API_KEY_FILE: /run/secrets/social24_key
      SOCIALONE_SOCIAL_SYNC_SECONDS: '$SocialSyncSeconds'
    secrets: [social24_key]
    networks: [private, front]
  worker:
    environment:
      SOCIAL_API_ENABLED: '1'
      SOCIAL_API_KEY_FILE: /run/secrets/social24_key
      SOCIALONE_SOCIAL_SYNC_SECONDS: '$SocialSyncSeconds'
    secrets: [social24_key]
    networks: [private, front]
  scheduler:
    environment:
      SOCIALONE_SOCIAL_SYNC_SECONDS: '$SocialSyncSeconds'
secrets:
  social24_key:
    file: '$safePath'
"@ | Set-Content -LiteralPath $override -Encoding utf8
    $composeFiles += @('-f', $override)
}

if ($Action -eq 'Health') {
    & (Join-Path $PSScriptRoot 'health-v4-local.ps1') -Port $port
    return
}
if ($Action -eq 'Setup') {
    if (!$Snapshot -or !$SnapshotSha256) { throw 'Provide a verified standalone SQLite backup and its SHA-256.' }
    $source = (Resolve-Path -LiteralPath $Snapshot).Path
    if ((Get-FileHash -LiteralPath $source).Hash -ne $SnapshotSha256) { throw 'SQLite SHA-256 mismatch.' }
    New-Item -ItemType Directory -Path $configDir -Force | Out-Null
}
if (!$env:OS -or $env:OS -ne 'Windows_NT') { throw 'The local Compose launcher uses Windows DPAPI.' }
$previous = @{}
$variables = @('SOCIALONE_DATABASE_URL','SOCIALONE_MIGRATION_DATABASE_URL','SOCIALONE_POSTGRES_PASSWORD','SOCIALONE_V4_PORT','SOCIALONE_DEMO','SOCIALONE_SHOP_KEY')
foreach ($name in $variables) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $postgres = Read-LocalPassword $postgresSecret ($Action -eq 'Setup')
    $runtime = Read-LocalPassword $appSecret ($Action -eq 'Setup')
    $env:SOCIALONE_POSTGRES_PASSWORD = $postgres
    $env:SOCIALONE_DATABASE_URL = "postgresql+psycopg://socialone_app:${runtime}@postgres/socialone_db"
    $env:SOCIALONE_MIGRATION_DATABASE_URL = "postgresql+psycopg://socialone_migrator:${postgres}@postgres/socialone_db"
    $env:SOCIALONE_V4_PORT = [string]$port
    if ($Test) { $env:SOCIALONE_DEMO = '1' }
    if (($Action -in @('Setup','Upgrade')) -or (Test-Path -LiteralPath $shopSecret)) {
        $env:SOCIALONE_SHOP_KEY = Read-LocalPassword $shopSecret ($Action -in @('Setup','Upgrade'))
    }
    switch ($Action) {
        'Build' { Invoke-Compose build backend nginx renderer }
        'Upgrade' {
            if (!$Test) { throw 'Upgrade currently requires the isolated -Test project.' }
            Invoke-Compose up -d --wait --wait-timeout 60 postgres redis
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend alembic -c backend/alembic.ini upgrade head
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend python -B database/scripts/grant_app_role.py
        }
        'Setup' {
            Invoke-Compose build backend nginx renderer postgres redis
            Invoke-Compose up -d --wait --wait-timeout 60 postgres redis
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend alembic -c backend/alembic.ini upgrade 0001_sqlite7
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL --volume "${source}:/tmp/socialone.sqlite3:ro" backend python -B database/scripts/import_sqlite.py /tmp/socialone.sqlite3 --sha256 $SnapshotSha256
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend alembic -c backend/alembic.ini upgrade head
            Invoke-Compose run --rm --no-deps -e SOCIALONE_MIGRATION_DATABASE_URL backend python -B database/scripts/grant_app_role.py
            Invoke-Compose up -d --wait --wait-timeout 90
        }
        'Start' { Invoke-Compose start --wait --wait-timeout 90 }
        'Stop' { Invoke-Compose stop }
        'Restart' {
            Invoke-Compose up -d --no-deps --force-recreate --wait --wait-timeout 90 backend worker scheduler
            if ($Test) {
                # Verify the existing NGINX resolves a recreated backend before refreshing NGINX itself.
                & (Join-Path $PSScriptRoot 'health-v4-local.ps1') -Port $port
                Write-Output 'Verified backend recreation through the existing NGINX instance.'
            }
            Invoke-Compose up -d --no-deps --force-recreate --wait --wait-timeout 90 renderer
            Invoke-Compose up -d --no-deps --force-recreate --wait --wait-timeout 90 nginx
        }
        'RestartFrontend' {
            Invoke-Compose up -d --no-deps --force-recreate --wait --wait-timeout 90 renderer
            Invoke-Compose up -d --no-deps --force-recreate --wait --wait-timeout 90 nginx
        }
    }
    if ($Action -in @('Setup','Start','Restart','RestartFrontend')) {
        & (Join-Path $PSScriptRoot 'health-v4-local.ps1') -Port $port
    }
} finally {
    foreach ($name in $variables) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
}
