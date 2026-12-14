# Installed atomically only while the reviewed game cover successor is selected.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$Action)
$release=Join-Path $PSScriptRoot '../reports/private/game-images/main-cover-detail-repair/release.ps1'
switch ($Action) {
    { $_ -in 'Health','Status','Verify' } { & $release -Action Verify }
    { $_ -in 'RestartFrontend','Resume' } { & $release -Action $Action }
    'RollbackPwaBackport' { & $release -Action Restore }
    default { throw 'The game cover Frontend release is selected. Use Health, Status, Verify, RestartFrontend, Resume, or RollbackPwaBackport.' }
}
