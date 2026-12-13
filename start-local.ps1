param([switch]$NoBrowser, [switch]$Foreground, [switch]$Restart, [switch]$Legacy)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($Restart -and $Foreground) { throw 'Use -Restart without -Foreground.' }
if (!$Legacy) {
    $action = if ($Restart) { 'Restart' } else { 'Resume' }
    & pwsh -NoProfile -File "$PSScriptRoot/scripts/main-local.ps1" -Action $action
    if ($LASTEXITCODE) { throw 'Main storefront startup failed. Check Docker Desktop and main-local.ps1 -Action Status.' }
    if (!$NoBrowser) { Start-Process 'http://localhost:8000/' }
    if ($Foreground) {
        while ($true) {
            Start-Sleep -Seconds 30
            (Invoke-RestMethod 'http://localhost:8000/api/v1/ready' -TimeoutSec 5).status
        }
    }
    return
}
$projectServer = Join-Path $PSScriptRoot 'server.py'
if (!(Test-Path -LiteralPath $projectServer -PathType Leaf)) { throw 'SocialOne server.py is missing.' }
$port = if ($env:PANEL_PORT) { [int]$env:PANEL_PORT } else { 8014 }
if ($port -in 8000,18014,18015) { throw 'Legacy panel cannot occupy a reserved V4 port.' }
if ($port -lt 1 -or $port -gt 65535) { throw 'PANEL_PORT must be between 1 and 65535.' }
$url = "http://127.0.0.1:$port"
$logDirectory = Join-Path $PSScriptRoot 'data'
$statePath = Join-Path $logDirectory "server-$port.json"

function Get-SocialOneHealth {
    try { Invoke-RestMethod "$url/api/health" -TimeoutSec 1 }
    catch { $null }
}

$pythonPath = $null
$launcher = Get-Command py.exe -ErrorAction SilentlyContinue
if ($launcher) {
    $resolved = & $launcher.Source -3 -c "import sys; print(sys.executable)" 2>$null
    if ($LASTEXITCODE -eq 0 -and $resolved) { $pythonPath = $resolved }
}
if (!$pythonPath) {
    $installed = Get-ChildItem -Path (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python*\python.exe') -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1
    if ($installed) { $pythonPath = $installed.FullName }
    else {
        $found = Get-Command python.exe -ErrorAction SilentlyContinue
        if ($found -and $found.Source -notlike '*\WindowsApps\*') { $pythonPath = $found.Source }
    }
}
if (!$pythonPath) { throw 'Python 3.10+ is required.' }
& $pythonPath -c "import sys, sqlite3; sys.exit(0 if sys.version_info >= (3,10) else 1)"
if ($LASTEXITCODE -ne 0) { throw 'Python 3.10+ with SQLite is required.' }

if ($Restart -and (Test-Path -LiteralPath $statePath -PathType Leaf)) {
    $state = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
    $previous = Get-Process -Id ([int]$state.processId) -ErrorAction SilentlyContinue
    if ($previous) {
        $health = Get-SocialOneHealth
        $started = $previous.StartTime.ToUniversalTime().Ticks.ToString()
        $commandLine = (Get-CimInstance Win32_Process -Filter "ProcessId=$($previous.Id)").CommandLine
        if ($state.project -ne $PSScriptRoot -or $started -ne $state.startedUtcTicks -or
            $health.application -ne 'SocialOne' -or $health.instance_pid -ne $previous.Id -or
            !$commandLine -or $commandLine.IndexOf('"' + $projectServer + '"',[StringComparison]::OrdinalIgnoreCase) -lt 0) {
            throw "Restart refused because the listener identity could not be verified at $url."
        }
        Stop-Process -InputObject $previous
        if (!$previous.WaitForExit(5000)) { throw 'SocialOne did not stop within five seconds.' }
    }
}
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $port)
try { $listener.Start() }
catch { throw "Loopback port $port is occupied. Use -Restart for an instance started by this launcher." }
finally { $listener.Stop() }
if ($Foreground) {
    & $pythonPath $projectServer
    exit $LASTEXITCODE
}
New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
$outLog = Join-Path $logDirectory "server-$port-out.log"
$errorLog = Join-Path $logDirectory "server-$port-error.log"
$process = Start-Process -FilePath $pythonPath -ArgumentList ('"' + $projectServer + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $outLog -RedirectStandardError $errorLog
try {
    $status = $null
    for ($attempt = 0; $attempt -lt 35; $attempt++) {
        if ($process.HasExited) { throw 'Server stopped during startup.' }
        $status = Get-SocialOneHealth
        if ($status.application -eq 'SocialOne' -and $status.status -eq 'ok' -and $status.instance_pid -eq $process.Id) { break }
        Start-Sleep -Milliseconds 300
    }
    if ($status.application -ne 'SocialOne' -or $status.status -ne 'ok' -or $status.instance_pid -ne $process.Id) {
        throw 'Health check failed for the process started by this launcher.'
    }
    [pscustomobject]@{project=$PSScriptRoot;processId=$process.Id;startedUtcTicks=$process.StartTime.ToUniversalTime().Ticks.ToString()} |
        ConvertTo-Json -Compress | Set-Content -LiteralPath $statePath -Encoding UTF8
} catch {
    if (!$process.HasExited) { Stop-Process -InputObject $process }
    throw "$($_.Exception.Message) Check $outLog and $errorLog."
}
Write-Output "SocialOne $url/ (PID $($process.Id))"
if (!$NoBrowser) {
    try { Start-Process $url }
    catch { throw "SocialOne is listening at $url, but Windows could not open the default browser." }
}

