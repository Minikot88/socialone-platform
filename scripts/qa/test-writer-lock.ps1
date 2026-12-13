# Test the QA launcher lock offline with a disposable copy and a separate pwsh process.
param(
    [ValidateSet('Parent','Blocked','Recovery')][string]$Phase = 'Parent',
    [string]$Skeleton
)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$evidenceRoot = Join-Path $root 'reports/private/visual-1212/a21'
$lockDirectory = '.local-tools/qa-runtime'
$lockFailure = 'Cannot lock SocialOne QA 18015. Check for an active QA operation before retrying.'
$credentialFailure = 'A21 synthetic credential failure'
$runnerFailure = 'A21 synthetic runner failure'

function Assert-ExpectedFailure([string]$Action, [string]$Message) {
    $caught = $null
    try { & $launcher -Action $Action -RunId 'offline-lock' }
    catch { $caught = $_.Exception.Message }
    if ($caught -cne $Message) { throw "$Action did not produce the expected failure. Observed: $caught" }
}

function Assert-LockReleased {
    # Reopen before this child exits so process teardown cannot explain the release.
    $probe = [IO.File]::Open($lockPath, 'Open', 'ReadWrite', 'None')
    $probe.Dispose()
}

if ($Phase -ne 'Parent') {
    if (!$Skeleton) { throw 'A disposable skeleton path is required.' }
    $Skeleton = (Resolve-Path -LiteralPath $Skeleton).ProviderPath
    if ([IO.Path]::GetDirectoryName($Skeleton) -ne $evidenceRoot -or
        [IO.Path]::GetFileName($Skeleton) -cnotmatch '^skeleton-[a-f0-9]{32}$') {
        throw 'The child must use a generated A21 skeleton.'
    }
    $launcher = Join-Path $Skeleton 'scripts/qa-local.ps1'
    $lockPath = Join-Path $Skeleton "$lockDirectory/writer-18015-55433.lock"
    $credentialProbe = Join-Path $Skeleton 'credential-probe.txt'
    $runnerProbe = Join-Path $Skeleton 'runner-probe.txt'
    if ($Phase -eq 'Blocked') {
        Assert-ExpectedFailure 'Browser' $lockFailure
        Assert-ExpectedFailure 'Regression' $lockFailure
        if ((Test-Path -LiteralPath $credentialProbe) -or (Test-Path -LiteralPath $runnerProbe)) {
            throw 'A blocked action reached a credential or runner probe.'
        }
        return
    }

    $env:A21_WRITER_LOCK_FAIL_AT = 'credential'
    Assert-ExpectedFailure 'Browser' $credentialFailure
    Assert-LockReleased
    if (((Get-Content -LiteralPath $credentialProbe) -join ',') -cne 'postgres' -or
        (Test-Path -LiteralPath $runnerProbe)) { throw 'The credential failure reached an unexpected phase.' }

    $env:A21_WRITER_LOCK_FAIL_AT = 'runner'
    Assert-ExpectedFailure 'Regression' $runnerFailure
    Assert-LockReleased
    if (((Get-Content -LiteralPath $credentialProbe) -join ',') -cne 'postgres,postgres,app,shop' -or
        ((Get-Content -LiteralPath $runnerProbe) -join ',') -cne 'scripts/native_rehearsal.py verify') {
        throw 'The runner failure reached an unexpected phase.'
    }
    return
}

function Invoke-Child([string]$ChildPhase) {
    $startup = [Diagnostics.ProcessStartInfo]::new((Join-Path $PSHOME 'pwsh.exe'))
    $startup.UseShellExecute = $false
    $startup.CreateNoWindow = $true
    $startup.RedirectStandardOutput = $true
    $startup.RedirectStandardError = $true
    $startup.Environment.Clear()
    foreach ($name in @('SystemRoot','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA')) {
        $value = [Environment]::GetEnvironmentVariable($name)
        if ($null -ne $value) { $startup.Environment[$name] = $value }
    }
    foreach ($argument in @('-NoLogo','-NoProfile','-NonInteractive','-File',$PSCommandPath,
            '-Phase',$ChildPhase,'-Skeleton',$Skeleton)) {
        $startup.ArgumentList.Add($argument)
    }
    $child = [Diagnostics.Process]::Start($startup)
    try {
        $stdout = $child.StandardOutput.ReadToEndAsync()
        $stderr = $child.StandardError.ReadToEndAsync()
        if (!$child.WaitForExit(20000)) {
            $child.Kill()
            $child.WaitForExit()
            throw "The offline $ChildPhase process timed out."
        }
        if ($child.ExitCode -ne 0) {
            throw "The offline $ChildPhase process failed: $($stderr.GetAwaiter().GetResult())"
        }
        if ($stdout.GetAwaiter().GetResult() -or $stderr.GetAwaiter().GetResult()) {
            throw "The offline $ChildPhase process unexpectedly wrote output."
        }
    } finally { $child.Dispose() }
}

$run = [guid]::NewGuid().ToString('N')
$Skeleton = Join-Path $evidenceRoot "skeleton-$run"
[void][IO.Directory]::CreateDirectory((Join-Path $Skeleton 'scripts'))
try {
    $sourceBytes = [IO.File]::ReadAllBytes((Join-Path $root 'scripts/qa-local.ps1'))
    $sourceHash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($sourceBytes)).ToLowerInvariant()
    $source = [Text.Encoding]::UTF8.GetString($sourceBytes)
    # The copy keeps the launcher gate and finally block. Its two I/O entry points
    # stop before any real credential lookup or child runner execution.
    $edits = [ordered]@{
        "'Local\SocialOne-QA-18015-55433'" = "'Local\SocialOne-A21-$run'"
        'function Read-RehearsalKey([string]$Name) {' = @'
function Read-RehearsalKey([string]$Name) {
    [IO.File]::AppendAllText((Join-Path $root 'credential-probe.txt'), $Name + [Environment]::NewLine)
    if ($env:A21_WRITER_LOCK_FAIL_AT -eq 'credential') { throw 'A21 synthetic credential failure' }
    return 'offline-stub'
'@
        'function Invoke-QACommand {' = @'
function Invoke-QACommand {
    [IO.File]::AppendAllText((Join-Path $root 'runner-probe.txt'), ($args -join ' ') + [Environment]::NewLine)
    throw 'A21 synthetic runner failure'
'@
    }
    foreach ($match in $edits.Keys) {
        $index = $source.IndexOf($match, [StringComparison]::Ordinal)
        if ($index -lt 0 -or $index -ne $source.LastIndexOf($match, [StringComparison]::Ordinal)) {
            throw 'Launcher instrumentation expected exactly one matching definition.'
        }
        $source = $source.Replace($match, $edits[$match])
    }
    [IO.File]::WriteAllText((Join-Path $Skeleton 'scripts/qa-local.ps1'), $source)

    $writerDirectory = Join-Path $Skeleton $lockDirectory
    [void][IO.Directory]::CreateDirectory($writerDirectory)
    $lockPath = Join-Path $writerDirectory 'writer-18015-55433.lock'
    # Holding the file directly models another Windows session with its own Local mutex.
    $holder = [IO.File]::Open($lockPath, 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        Invoke-Child 'Blocked'
        if ($holder.Length -ne 0) { throw 'The lock marker was unexpectedly modified.' }
    } finally { $holder.Dispose() }
    Invoke-Child 'Recovery'
} finally {
    $resolved = (Resolve-Path -LiteralPath $Skeleton).ProviderPath
    if ($resolved -ne $Skeleton -or [IO.Path]::GetDirectoryName($resolved) -ne $evidenceRoot) {
        throw 'Refusing to remove a path outside the generated A21 skeleton.'
    }
    Remove-Item -LiteralPath $resolved -Recurse -Force
}

$reportPath = Join-Path $evidenceRoot "writer-lock-$run.json"
[ordered]@{
    status = 'PASS'
    checked_at_utc = [DateTimeOffset]::UtcNow.ToString('o')
    launcher_sha256 = $sourceHash
    blocked_before_credential_and_runner = @('Browser','Regression')
    lock_reopened_inside_child_after_failure = @('Browser credential','Regression runner')
    used_live_qa = $false
    used_real_credentials = $false
} | ConvertTo-Json | Set-Content -LiteralPath $reportPath -Encoding utf8
Write-Output "PASS $reportPath"
