$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))
$harness = Join-Path $root 'scripts/rollback-v4-isolated.ps1'
$powershellExe = (Get-Process -Id $PID).Path
$parserTokens = $null
$parserErrors = $null
[System.Management.Automation.Language.Parser]::ParseFile($harness, [ref]$parserTokens, [ref]$parserErrors) | Out-Null
if ($parserErrors.Count) { throw "PowerShell parser errors: $($parserErrors.Message -join '; ')" }

$source = Get-Content -Raw -LiteralPath $harness
foreach ($required in @(
    '127.0.0.1:18015:8080', 'internal: true', 'socialone-rb-',
    "SOCIALONE_DEMO: '0'", "SOCIAL_API_ENABLED: '0'", "SOCIALONE_24TERM_ENABLED: '0'",
    "'--no-owner','--no-acl','--single-transaction'", 'SOCIALONE_DATABASE_URL'
)) {
    if (!$source.Contains($required)) { throw "Missing isolation guard: $required" }
}
foreach ($forbidden in @('down -v', 'volume rm', 'alembic ', 'SOCIALONE_REHEARSAL')) {
    if ($source.Contains($forbidden)) { throw "Forbidden destructive/migration behavior present: $forbidden" }
}

$temp = Join-Path $env:TEMP ('rollback-harness-test-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temp | Out-Null
$oldPath = $env:PATH
try {
    $fakeBin = Join-Path $temp 'fake-bin'
    New-Item -ItemType Directory -Path $fakeBin | Out-Null
    $dockerMarker = Join-Path $temp 'docker-was-called'
    "@echo off`r`necho called>$dockerMarker`r`nexit /b 97`r`n" | Set-Content -LiteralPath (Join-Path $fakeBin 'docker.cmd') -Encoding ascii
    $env:PATH = "$fakeBin;$oldPath"
    $dump = Join-Path $temp 'synthetic.dump'
    [IO.File]::WriteAllText($dump, 'non-database fixture bytes')
    $dumpHash = (Get-FileHash -LiteralPath $dump -Algorithm SHA256).Hash
    $manifest = Join-Path $temp 'manifest.json'
    [IO.File]::WriteAllText($manifest, '{"source":"synthetic"}')
    $manifestHash = (Get-FileHash -LiteralPath $manifest -Algorithm SHA256).Hash
    $receipt = Join-Path $temp 'backup.json'
    $financial = Join-Path $temp 'financial.json'
    $proof = @(foreach ($i in 1..7) { [pscustomobject]@{ table="fixture$i"; before=@{rows=1;sha256="hash$i"}; after=@{rows=1;sha256="hash$i"}; unchanged=$true } })
    $proof | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $financial -Encoding utf8
    $receiptData = [pscustomobject]@{ path=$dump; source_revision='0008_international'; sha256=$dumpHash }
    $receiptData | ConvertTo-Json | Set-Content -LiteralPath $receipt -Encoding utf8

    $baseArgs = @(
        '-NoProfile','-NonInteractive','-File',$harness,
        '-DumpPath',$dump,'-DumpSha256',$dumpHash,'-BackupReceiptPath',$receipt,
        '-SourceManifestPath',$manifest,'-SourceManifestSha256',$manifestHash,
        '-FinancialPreservationPath',$financial,
        '-BackendImageId',('sha256:' + ('a' * 64)),'-RendererImageId',('sha256:' + ('b' * 64)),
        '-NginxImageId',('sha256:' + ('c' * 64)),'-PostgresImageId',('sha256:' + ('d' * 64)),
        '-RedisImageId',('sha256:' + ('e' * 64))
    )
    $planOutput = & $powershellExe @baseArgs 2>&1
    if ($LASTEXITCODE -ne 0) { throw "Plan mode failed: $planOutput" }
    $plan = ($planOutput -join "`n") | ConvertFrom-Json
    if ($plan.mode -ne 'PLAN_ONLY' -or $plan.revision -ne '0008_international' -or $plan.bind -ne '127.0.0.1' -or $plan.port -ne 18015) {
        throw 'Plan mode returned the wrong target or scope.'
    }
    if ($plan.migrations -ne 'disabled' -or $plan.provider_access -ne 'disabled' -or $plan.real_spend -ne 'disabled') {
        throw 'Plan mode did not declare the write/provider gates.'
    }
    if ($plan.planned_sequence.Count -lt 7) { throw 'Plan mode omitted rollback operation sequencing.' }
    if (($planOutput -join "`n").Contains($dump)) { throw 'Plan output disclosed the private backup path.' }
    if (Test-Path -LiteralPath $dockerMarker) { throw 'Plan mode invoked the fake Docker command.' }

    $receiptData.source_revision = '0018_package_assets'
    $receiptData | ConvertTo-Json | Set-Content -LiteralPath $receipt -Encoding utf8
    $wrongRevision = & $powershellExe @baseArgs 2>&1
    if ($LASTEXITCODE -eq 0 -or ($wrongRevision -join "`n") -notmatch 'verified 0008') { throw 'Harness did not reject a wrong backup revision.' }
    if (Test-Path -LiteralPath $dockerMarker) { throw 'Preflight failure invoked the fake Docker command.' }

    $receiptData.source_revision = '0008_international'
    $receiptData | ConvertTo-Json | Set-Content -LiteralPath $receipt -Encoding utf8
    [IO.File]::WriteAllText($manifest, '{"source":"changed"}')
    $wrongManifest = & $powershellExe @baseArgs 2>&1
    if ($LASTEXITCODE -eq 0 -or ($wrongManifest -join "`n") -notmatch 'manifest SHA-256') { throw 'Harness did not reject a changed source manifest.' }
    if (Test-Path -LiteralPath $dockerMarker) { throw 'Manifest mismatch invoked the fake Docker command.' }
    Write-Output 'PASS: parser, isolation contract, redacted plan, wrong-revision guard, and manifest hash guard.'
} finally {
    $env:PATH = $oldPath
    $resolvedCleanup = [IO.Path]::GetFullPath($temp)
    $resolvedTempRoot = [IO.Path]::GetFullPath($env:TEMP).TrimEnd('\') + '\'
    if (!$resolvedCleanup.StartsWith($resolvedTempRoot, [StringComparison]::OrdinalIgnoreCase) -or
        [IO.Path]::GetFileName($resolvedCleanup) -notmatch '^rollback-harness-test-[a-f0-9]{32}$') {
        throw 'Refusing cleanup outside the explicitly named temporary test directory.'
    }
    Remove-Item -LiteralPath $temp -Recurse -Force
}
