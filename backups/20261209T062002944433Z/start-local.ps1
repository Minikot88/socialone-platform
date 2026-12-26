param([switch]$NoBrowser, [switch]$Foreground)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$launcher = Get-Command py -ErrorAction SilentlyContinue
$pythonCommand = @()
if ($launcher) {
    $resolved = & $launcher.Source -3 -c "import sys; print(sys.executable)" 2>$null
    if ($LASTEXITCODE -eq 0) { $pythonCommand = @($resolved) }
}
if (!$pythonCommand) {
    $installed = Get-ChildItem -Path (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python*\python.exe') -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending | Select-Object -First 1
    if ($installed) { $pythonCommand = @($installed.FullName) }
    else {
        $found = Get-Command python -ErrorAction SilentlyContinue
        if ($found -and $found.Source -notlike '*\WindowsApps\*') { $pythonCommand = @($found.Source) }
    }
}
if (!$pythonCommand) { throw 'Python 3.10+ is required.' }
$pythonPath = $pythonCommand[0]
& $pythonPath -c "import sys, sqlite3; sys.exit(0 if sys.version_info >= (3,10) else 1)"
if ($LASTEXITCODE -ne 0) { throw 'Python 3.10+ with SQLite is required.' }
if ($Foreground) {
    & $pythonPath 'server.py'
    exit $LASTEXITCODE
}
$port = if ($env:PANEL_PORT) { [int]$env:PANEL_PORT } else { 8000 }
$localUrl = "http://127.0.0.1:$port"
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $port)
try { $listener.Start() } catch { throw "Loopback port $port is already in use." }
finally { $listener.Stop() }
$logDirectory = Join-Path $PSScriptRoot 'data'
New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
$process = Start-Process -FilePath $pythonPath -ArgumentList 'server.py' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDirectory 'server-out.log') -RedirectStandardError (Join-Path $logDirectory 'server-error.log')
try {
    $status = $null
    for ($attempt = 0; $attempt -lt 35; $attempt++) {
        if ($process.HasExited) { throw 'Server stopped during startup.' }
        try { $status = Invoke-RestMethod "$localUrl/api/health" -TimeoutSec 1 } catch { $status = $null }
        if ($status.application -eq 'SocialOne' -and $status.status -eq 'ok') { break }
        Start-Sleep -Milliseconds 300
    }
    if ($status.application -ne 'SocialOne' -or $status.status -ne 'ok') { throw 'Health check failed.' }
} catch {
    if (!$process.HasExited) { Stop-Process -Id $process.Id }
    throw "$($_.Exception.Message) Check data\server-out.log and data\server-error.log."
}
Write-Output "SocialOne $localUrl/ (PID $($process.Id))"
if (!$NoBrowser) { Start-Process $localUrl }

