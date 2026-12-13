$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$source = Join-Path $repo 'scripts/compose-v4-local.ps1'
$parseErrors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($source, [ref]$null, [ref]$parseErrors)
if ($parseErrors) { throw 'The backup script did not parse.' }
# Load the backup/restore functions without running options or the Compose launcher.
foreach ($statement in $ast.EndBlock.Statements) {
    if ($statement -is [Management.Automation.Language.IfStatementAst]) { break }
    if ($statement -is [Management.Automation.Language.FunctionDefinitionAst] -or
        $statement.Extent.Text.StartsWith('$mediaArchiveProgram =')) {
        . ([scriptblock]::Create($statement.Extent.Text))
    }
}

function Assert([bool]$Condition, [string]$Message) { if (!$Condition) { throw $Message } }
function Expect-Failure([scriptblock]$Run, [string]$Message) {
    try { & $Run | Out-Null }
    catch {
        if ($_.Exception.Message -notlike "*$Message*") { throw }
        return
    }
    throw "Expected failure: $Message"
}

$opened = [Collections.Generic.List[string]]::new()
$testFolder = [IO.Directory]::CreateTempSubdirectory('socialone-media-tests-')
$previous = $env:LOCALAPPDATA
$env:LOCALAPPDATA = $testFolder.FullName
$native = Join-Path $testFolder.FullName 'native'
$uploads = Join-Path $native 'data/media'
New-Item -ItemType Directory -Path $uploads | Out-Null
$python = Join-Path $repo 'backend/.venv/Scripts/python.exe'
$file = '0123456789abcdef0123456789abcdef.png'
$image = Join-Path $uploads $file
$project = 'socialone-v4'
$dbId = '1' * 64
$backendId = '2' * 64
$imageId = 'sha256:' + ('3' * 64)
$mediaMount = "volume:${project}_media-assets"
$mediaConfig = 'SOCIALONE_MEDIA_DIR=/var/lib/socialone/media'
$dbName = 'socialone_db'
$assetTable = $true
$assetData = $true
$refs = @("/api/v1/media/$file", 'https://example.test/remote.png')
$changeMedia = $false

function Invoke-OfflinePgRestore {
    if ($args[0] -ceq '--list') {
        ";     dbname: $dbName"
        '1; 0 100 TABLE DATA public users socialone_migrator'
        '2; 0 101 TABLE DATA public ledger socialone_migrator'
        if ($assetTable) { '3; 1259 102 TABLE public media_assets socialone_migrator' }
        if ($assetData) { '4; 0 102 TABLE DATA public media_assets socialone_migrator' }
        return
    }
    Assert (($args[0..3] -join ' ') -ceq '--data-only --schema=public --table=media_assets --file=-') 'Expected an offline media projection.'
    'COPY public.media_assets (id, alt, url) FROM stdin;'
    foreach ($reference in $refs) { "1`tsynthetic\tlabel`t$reference" }
    '\.'
}

function Invoke-BackupDocker {
    [void]$opened.Add($args[0])
    switch ($args[0]) {
        'inspect' {
            if ($args[1] -ceq "$project-postgres-1") { "$dbId|$project|postgres" }
            elseif ($args[1] -ceq $backendId) { "$imageId|$project|backend|$mediaMount|$mediaConfig" }
            else { throw 'Unexpected inspected fixture.' }
        }
        'ps' { $backendId }
        'volume' {
            Assert ($args[1] -ceq 'inspect' -and $args[2] -ceq "${project}_media-assets") 'Unexpected media volume.'
            "$project|media-assets"
        }
        'exec' {
            Assert ($args[1] -ceq $dbId -and $args[2] -cin 'pg_dump','rm') 'Unexpected database file operation.'
        }
        'cp' {
            Assert ($args[1] -clike "${dbId}:/tmp/socialone-*.dump") 'Unexpected backup dump source.'
            [IO.File]::WriteAllText($args[2], 'synthetic PostgreSQL archive')
            if ($changeMedia) { [IO.File]::WriteAllText($image, 'image bytes changed during pg_dump') }
        }
        'run' {
            Assert (($args -ccontains '--network=none') -and ($args -ccontains '--read-only') -and ($args -ccontains '--pull=never')) 'Missing helper isolation.'
            Assert ($args -ccontains "type=volume,source=${project}_media-assets,target=/media,readonly,volume-nocopy") 'Media must be mounted read-only.'
            $output = @($args -clike 'type=bind,source=*,target=/out')
            Assert ($output.Count -eq 1 -and $output[0] -cmatch '^type=bind,source=(.+),target=/out$') 'Unexpected scratch bind.'
            $folder = $Matches[1]
            Assert ((Split-Path -Leaf $folder).StartsWith('socialone-media-')) 'The helper may write only to scratch.'
            $path = Join-Path $folder (Split-Path -Leaf $args[-1])
            & $python -I -B -c $mediaArchiveProgram $uploads $path
            if ($LASTEXITCODE -ne 0) { throw 'Synthetic image capture failed.' }
        }
        default { throw 'Unexpected Docker command in fixture.' }
    }
}

try {
    [IO.File]::WriteAllText($image, 'synthetic image bytes')
    $saved = Invoke-StorageBackup $project $false
    Assert ((Split-Path -Leaf $saved.Path) -ceq 'backup-manifest.json') 'Expected a media manifest receipt.'
    Assert (@($opened -ceq 'run').Count -eq 2) 'Expected shared backup window around the dump.'
    $backupFolder = Split-Path -Parent $saved.Path
    $backupRoot = Split-Path -Parent $backupFolder
    $dump = Join-Path $backupFolder 'socialone_db.dump'
    $zip = Join-Path $backupFolder 'media.zip'
    $receipt = Get-Content -LiteralPath $saved.Path -Raw | ConvertFrom-Json
    Assert ($receipt.files.Count -eq 1 -and $receipt.files[0].name -ceq $file -and $receipt.local_references -eq 1) 'The manifest must bind actual files and local references.'
    $beforeOffline = $opened.Count
    $verified = Invoke-StorageRestoreCheck $saved.Path $saved.Hash
    Assert ($verified.status -ceq 'ok' -and $verified.media_files -eq 1 -and $verified.local_references -eq 1) 'Offline media restore did not match.'
    Assert ($opened.Count -eq $beforeOffline) 'Offline restore contacted Docker.'
    Assert ((Get-FileHash -LiteralPath $saved.Path).Hash -ceq $saved.Hash) 'Offline restore modified its manifest.'
    Expect-Failure { Invoke-StorageRestoreCheck $saved.Path ('0' * 64) } 'SHA-256 mismatch'
    Expect-Failure { Invoke-StorageRestoreCheck '' '' $dump (Get-FileHash -LiteralPath $dump).Hash } 'Provide the completed manifest'
    $zipBytes = [IO.File]::ReadAllBytes($zip)
    [IO.File]::WriteAllText($zip, 'tampered synthetic archive')
    Expect-Failure { Invoke-StorageRestoreCheck $saved.Path $saved.Hash } 'SHA-256 mismatch'
    [IO.File]::WriteAllBytes($zip, $zipBytes)
    $refs = @('/api/v1/media/00000000000000000000000000000000.jpg')
    Expect-Failure { Invoke-StorageBackup $project $false } 'no file in the backup'
    Expect-Failure { Invoke-StorageRestoreCheck $saved.Path $saved.Hash } 'no file in the backup'
    $refs = @('/api/v1/media/../malformed.jpg')
    Expect-Failure { Invoke-StorageBackup $project $false } 'Invalid local media reference'
    $refs = @("/api/v1/media/$file")
    $changeMedia = $true
    Expect-Failure { Invoke-StorageBackup $project $false } 'Media changed during backup'
    $changeMedia = $false
    $mediaConfig = 'SOCIALONE_MEDIA_DIR=/unexpected'
    Expect-Failure { Invoke-StorageBackup $project $false } 'Unexpected backend media mount or directory'
    $mediaConfig = ''
    Assert (@(Get-ChildItem -LiteralPath $backupRoot -Directory).Count -eq 1) 'A failed backup published a folder.'

    $malicious = Join-Path $testFolder.FullName 'traversal.zip'
    $writer = [IO.Compression.ZipFile]::Open($malicious, [IO.Compression.ZipArchiveMode]::Create)
    try { $writer.CreateEntry('../escaped.png').Open().Dispose() } finally { $writer.Dispose() }
    $restore = Join-Path $testFolder.FullName 'restore'
    New-Item -ItemType Directory -Path $restore | Out-Null
    Expect-Failure { Read-MediaArchive $malicious $restore } 'Unsafe media archive entry'
    Assert (!(Test-Path -LiteralPath (Join-Path $testFolder.FullName 'escaped.png'))) 'Archive traversal wrote a file.'

    $mediaMount = ''
    $refs = @()
    $legacy = Invoke-StorageBackup $project $false
    Assert ((Split-Path -Leaf $legacy.Path) -ceq 'socialone_db.dump') 'Legacy Compose backup must return the dump hash.'
    Assert ((Invoke-StorageRestoreCheck '' '' $legacy.Path $legacy.Hash).scope -ceq 'offline dump catalog') 'Legacy dump check did not complete.'
    $assetData = $false
    Expect-Failure { Invoke-StorageBackup $project $false } 'omits media asset rows'
    $assetData = $true

    # Fix only the native archive boundary to use fixture storage. Invoke the same embedded archive producer.
    function New-MediaArchive([string]$Destination, [hashtable]$ComposeSource) {
        Assert (!$ComposeSource) 'Native backup must not select a Compose volume.'
        & $python -I -B -c $mediaArchiveProgram $uploads $Destination
        if ($LASTEXITCODE -ne 0) { throw 'Synthetic native capture failed.' }
    }
    $refs = @("/api/v1/media/$file")
    Expect-Failure { Invoke-StorageBackup $project $true $legacy.Path $legacy.Hash } 'Unexpected PostgreSQL backup identity'
    $dbName = 'socialone_r2_rehearsal'
    $beforeNative = $opened.Count
    $nativeProof = Invoke-StorageBackup $project $true $legacy.Path $legacy.Hash
    Assert ((Invoke-StorageRestoreCheck $nativeProof.Path $nativeProof.Hash).local_references -eq 1) 'Native archive check failed.'
    Assert ($opened.Count -eq $beforeNative) 'Native backup or restore contacted Docker.'
    'PASS: synthetic Compose and native backup, independent hash checks, legacy compatibility, offline restore, and failure guards.'
} finally {
    $env:LOCALAPPDATA = $previous
    Remove-BackupScratch $testFolder
}
