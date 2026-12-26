#Requires -Version 5.1
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Start', 'Verify')]
    [string]$Action,
    [string]$IdentityFile = $env:SOCIALONE_REXZY_SSH_KEY
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$egress = '139.162.26.11'
$listenAddress = '127.0.0.1'
$port = 1080
$sshDirectory = Join-Path $env:WINDIR 'System32/OpenSSH'
$sshProfile = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.ssh'
$listeners = @([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object Port -eq $port)

if ($Action -eq 'Verify') {
    if ($listeners.Count -ne 1 -or $listeners[0].Address.ToString() -ne $listenAddress) {
        throw 'Expected a single SOCKS listener on 127.0.0.1:1080.'
    }

    $curl = Join-Path $env:WINDIR 'System32/curl.exe'
    $trace = & $curl -q --fail --silent --show-error --proto '=https' --noproxy '127.0.0.1' `
        --proxy "socks5h://${listenAddress}:$port" --connect-timeout 8 --max-time 25 'https://rexzy.app/cdn-cgi/trace'
    if ($LASTEXITCODE -ne 0) { throw 'Rexzy trace failed over the SOCKS tunnel.' }
    $reported = @($trace | Where-Object { $_ -match '^ip=' })
    if ($reported.Count -ne 1 -or $reported[0] -cne "ip=$egress") {
        throw 'Rexzy trace returned an unexpected egress IPv4 address.'
    }
    Write-Output "Rexzy egress verified: $egress"
    return
}

if ($listeners.Count) { throw 'TCP port 1080 is occupied.' }
if (!$IdentityFile) { $IdentityFile = Join-Path $sshProfile 'socialone_linode' }
if (!(Test-Path -LiteralPath $IdentityFile -PathType Leaf)) {
    throw 'The existing Rexzy SSH identity is missing. Restore it or set SOCIALONE_REXZY_SSH_KEY to its path.'
}
$knownHosts = Join-Path $sshProfile 'known_hosts'
if (!(Test-Path -LiteralPath $knownHosts -PathType Leaf)) { throw 'Restore the verified Linode host pin into ~/.ssh/known_hosts.' }
& (Join-Path $sshDirectory 'ssh-keygen.exe') -F $egress -f $knownHosts *> $null
if ($LASTEXITCODE -ne 0) { throw 'The verified Linode host pin is missing from ~/.ssh/known_hosts.' }

$arguments = @(
    '-F', 'none', '-N', '-T', '-D', "${listenAddress}:$port", '-p', '22',
    '-o', 'ExitOnForwardFailure=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'UpdateHostKeys=no',
    '-o', 'GlobalKnownHostsFile=none', '-o', 'UserKnownHostsFile=~/.ssh/known_hosts',
    '-o', 'IdentitiesOnly=yes', '-o', 'PreferredAuthentications=publickey',
    '-o', 'PasswordAuthentication=no', '-o', 'KbdInteractiveAuthentication=no',
    '-o', 'ConnectTimeout=8', '-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=3',
    '-i', (Resolve-Path -LiteralPath $IdentityFile).ProviderPath, "socialone-egress@$egress"
)
Write-Output 'Starting the foreground tunnel. Run Verify in a second terminal and use Ctrl+C here to stop.'
& (Join-Path $sshDirectory 'ssh.exe') @arguments
if ($LASTEXITCODE -ne 0) { throw "Windows OpenSSH exited with code $LASTEXITCODE." }
