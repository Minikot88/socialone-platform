[CmdletBinding()]
param(
    [ValidateSet('Start', 'Status', 'Stop')]
    [string] $Action = 'Status'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$release = 'Redis-8.12.2-Windows-x64-msys2'
$archive = Join-Path $root ".local-tools/parallel-agent/blocker-redis/$release.zip"
$runtime = Join-Path $root '.local-tools/redis-runtime'
$bin = Join-Path $runtime 'bin'
$releaseDirectory = Join-Path $bin $release
$server = Join-Path $releaseDirectory 'redis-server.exe'
$config = Join-Path $runtime 'redis.conf'
$pidFile = Join-Path $runtime 'windows-pid'
$address = '127.0.0.1'
$port = 6379

function Get-Listeners {
    @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

function Get-RecordedProcess {
    if (-not (Test-Path -LiteralPath $pidFile -PathType Leaf)) { return $null }
    $record = (Get-Content -LiteralPath $pidFile -Raw).Trim() -split ' '
    $recordedId = 0
    $startedAt = 0L
    if ($record.Count -ne 2 -or -not [int]::TryParse($record[0], [ref] $recordedId) -or
        -not [long]::TryParse($record[1], [ref] $startedAt)) { return $null }
    $process = Get-Process -Id $recordedId -ErrorAction SilentlyContinue
    if ($process -and $process.Path -eq $server -and $process.StartTime.ToUniversalTime().Ticks -eq $startedAt) { $process }
}

function Get-OwnedListener {
    $listeners = @(Get-Listeners)
    if (-not $listeners.Count) { return $null }
    $process = Get-RecordedProcess
    if ($listeners.Count -ne 1 -or $listeners[0].LocalAddress -ne $address -or $listeners[0].OwningProcess -ne $process.Id) {
        throw 'Port 6379 is already in use by a different listener.'
    }
    $process
}

function Invoke-RedisCommand {
    param(
        [ValidateSet('PING', 'SHUTDOWN')]
        [string] $Command,
        [int] $ReplyTimeout,
        [int] $ExpectedProcessId
    )

    $socket = [Net.Sockets.TcpClient]::new()
    try {
        if (-not $socket.ConnectAsync($address, $port).Wait(500)) { throw 'Redis connection timed out.' }
        if ($ExpectedProcessId -and (Get-OwnedListener).Id -ne $ExpectedProcessId) {
            throw 'Redis listener changed before shutdown.'
        }
        $stream = $socket.GetStream()
        $stream.WriteTimeout = 500
        $line = "`r`n"
        $request = [Text.Encoding]::ASCII.GetBytes(('*1{0}${1}{0}{2}{0}' -f $line, $Command.Length, $Command))
        $stream.Write($request, 0, $request.Length)
        $timer = [Diagnostics.Stopwatch]::StartNew()
        $reply = [Collections.Generic.List[byte]]::new()
        while ($reply.Count -lt 128) {
            $remaining = $ReplyTimeout - [int] $timer.ElapsedMilliseconds
            if ($remaining -le 0) { throw 'Redis reply timed out.' }
            $stream.ReadTimeout = $remaining
            $byte = $stream.ReadByte()
            if ($byte -eq 10) { return [Text.Encoding]::ASCII.GetString($reply.ToArray()).TrimEnd("`r") }
            if ($byte -eq -1) {
                if ($reply.Count -eq 0) { return }
                throw 'Redis closed the connection with an incomplete reply.'
            }
            $reply.Add([byte] $byte)
        }
        throw 'Redis reply exceeded the expected size.'
    } finally {
        $socket.Dispose()
    }
}

function Test-RedisReady {
    try { (Invoke-RedisCommand -Command PING -ReplyTimeout 500) -ceq '+PONG' }
    catch { $false }
}

function Write-RedisStatus($instance) {
    if (-not (Test-RedisReady)) { throw 'SocialOne Redis did not return PONG.' }
    Write-Output "SocialOne Redis $($instance.Id) at ${address}:$port returned PONG."
}

function Invoke-RedisAction {
    $instance = Get-OwnedListener
    $starting = if (-not $instance) { Get-RecordedProcess }
    if ($Action -eq 'Status') {
        if ($starting) { throw 'The recorded SocialOne Redis process has no listener yet.' }
        if (-not $instance) { throw 'SocialOne Redis is stopped.' }
        Write-RedisStatus $instance
        return
    }

    if ($Action -eq 'Stop') {
        if ($instance) {
            $reply = Invoke-RedisCommand -Command SHUTDOWN -ReplyTimeout 5000 -ExpectedProcessId $instance.Id
            if ($reply -or -not $instance.WaitForExit(5000)) { throw 'SocialOne Redis did not stop cleanly.' }
        } elseif ($starting) {
            if (Get-OwnedListener) { throw 'Redis finished binding. Run Stop again for graceful shutdown.' }
            $starting.Kill()
            if (-not $starting.WaitForExit(5000)) { throw 'The recorded startup process did not stop.' }
        }
        if (Test-Path -LiteralPath $pidFile -PathType Leaf) { Remove-Item -LiteralPath $pidFile }
        Write-Output 'SocialOne Redis is stopped.'
        return
    }

    if ($instance) {
        Write-RedisStatus $instance
        return
    }
    if ($starting) { throw 'The recorded SocialOne Redis process is still starting. Check Status before retrying Start.' }

    $archiveHash = '885BBE7C561448D65B7330A74B173A215A9003EF6299EAF765D6E0F9F775C16A'
    if (-not (Test-Path -LiteralPath $archive -PathType Leaf) -or (Get-FileHash -LiteralPath $archive).Hash -ne $archiveHash) {
        throw 'The verified Redis for Windows archive is missing or its SHA-256 does not match.'
    }
    New-Item -ItemType Directory -Path $runtime, (Join-Path $runtime 'data') -Force | Out-Null
    Expand-Archive -LiteralPath $archive -DestinationPath $bin -Force
    @'
bind 127.0.0.1
protected-mode yes
port 6379
daemonize no
dir ./data
save ""
appendonly yes
appendfsync always
maxmemory 128mb
maxmemory-policy noeviction
databases 1
'@ | Set-Content -LiteralPath $config -Encoding ascii

    if (@(Get-Listeners).Count) { throw 'Port 6379 became occupied during setup.' }
    $instance = Start-Process -FilePath $server -ArgumentList 'redis.conf' -WorkingDirectory $runtime -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput (Join-Path $runtime 'redis.log') -RedirectStandardError (Join-Path $runtime 'redis-error.log')
    try {
        "$($instance.Id) $($instance.StartTime.ToUniversalTime().Ticks)" | Set-Content -LiteralPath $pidFile -Encoding ascii
        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            if ($instance.HasExited) { throw 'SocialOne Redis exited during startup. See its local runtime logs.' }
            if ((Get-OwnedListener) -and (Test-RedisReady)) {
                Write-Output "SocialOne Redis $($instance.Id) at ${address}:$port returned PONG."
                return
            }
            Start-Sleep -Milliseconds 150
        }
        throw 'SocialOne Redis did not become ready on 127.0.0.1:6379.'
    } catch {
        if (-not $instance.HasExited) {
            $instance.Kill()
            if (-not $instance.WaitForExit(5000)) { throw 'SocialOne Redis could not be stopped after failed startup.' }
        }
        throw
    }
}

New-Item -ItemType Directory -Path $runtime -Force | Out-Null
try {
    $lock = [IO.File]::Open((Join-Path $runtime 'launcher.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
} catch [IO.IOException] {
    throw 'Could not acquire the SocialOne Redis launcher lock. Check for another active operation.'
}
try {
    Invoke-RedisAction
} finally {
    $lock.Dispose()
}
