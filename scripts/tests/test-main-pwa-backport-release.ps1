$ErrorActionPreference='Stop'
$launcher=Join-Path (Split-Path -Parent $PSScriptRoot) 'main-local.ps1'
$parseErrors=$null
$tree=[Management.Automation.Language.Parser]::ParseFile($launcher,[ref]$null,[ref]$parseErrors)
if ($parseErrors) { throw ($parseErrors | Out-String) }

# Exercise the real transaction functions without importing the launcher,
# connecting to Docker, or reading/writing canonical review state.
$needed=@('Get-Sha256','Set-AtomicJson','Assert-LanguageSwitcherRuntime','Get-PwaRecord','Assert-PwaRecord',
    'Get-PwaOverlay','Assert-PwaImageTags','Get-PwaProtectedContainers','Assert-PwaRecoveryPreimage',
    'New-PwaPending','Complete-PwaPending','Confirm-PwaRuntime','Set-PwaRuntime','Invoke-PwaDeployment','Invoke-PwaRollback')
$definitions=$tree.FindAll({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -in $needed},$true)
if ($definitions.Count -ne $needed.Count) { throw 'Launcher function selection is incomplete.' }
. ([ScriptBlock]::Create(($definitions.Extent.Text -join "`n")))
$atomicImplementation=(Get-Item Function:Set-AtomicJson).ScriptBlock
$transactions=Join-Path ([IO.Path]::GetTempPath()) "socialone-pwa-test-$([guid]::NewGuid().ToString('N'))"
[void][IO.Directory]::CreateDirectory($transactions)
$pwaReport='pwa'
$pwaSelector='pwa/pwa-selector.json'
$pwaPending='pwa/pwa-selector.pending'
$languageSwitcherSelector='r8-selector.json'
$languageSwitcherCurrent=@{state='active'}
$pwaMainCompose=@('compose','-f','r8.yaml')
$integrated=$true
$refreshed=$true
$successes=0

function New-Image([string]$Name,[string]$Byte) { return @{tag=$Name;image=('sha256:'+($Byte*64))} }
function Reset-Test {
    $script:root=Join-Path $transactions ([guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory((Join-Path $root $pwaReport))
    Set-Content -LiteralPath (Join-Path $root $languageSwitcherSelector) -Value '{"untouched":true}'
    Set-Content -LiteralPath (Join-Path $root 'pwa/compose.pwa.yaml') -Value 'active stub'
    Set-Content -LiteralPath (Join-Path $root 'pwa/compose.retirement.yaml') -Value 'retirement stub'
    $r8=@{renderer=(New-Image 'r8-renderer' '1');nginx=(New-Image 'r8-nginx' '2')}
    $run=@{renderer=(New-Image 'pwa-renderer' '3');nginx=(New-Image 'pwa-nginx' '4')}
    $ret=@{renderer=$r8.renderer;nginx=(New-Image 'retire-nginx' '5')}
    $script:gate=@{
        candidate_sha256='a'*64;
        predecessor=@{images=$r8;candidate_sha256='b'*64;selector_sha256=(Get-Sha256 (Join-Path $root $languageSwitcherSelector))};
        protected_images=@{backend='sha256:'+('6'*64);postgres='sha256:'+('7'*64);redis='sha256:'+('8'*64);
                           worker='sha256:'+('6'*64);scheduler='sha256:'+('6'*64)};
        releases=@{
            active=@{images=$run;overlay_sha256=(Get-Sha256 (Join-Path $root 'pwa/compose.pwa.yaml'))};
            retired=@{images=$ret;overlay_sha256=(Get-Sha256 (Join-Path $root 'pwa/compose.retirement.yaml'))}
        }
    }
    $script:images=@{renderer=$r8.renderer.image;nginx=$r8.nginx.image}
    $script:tags=@{}
    foreach ($set in $r8,$run,$ret) { foreach($item in $set.Values) { $script:tags[$item.tag]=$item.image } }
    $script:protected=@{}
    $digits=@{backend='a';worker='b';scheduler='c';postgres='d';redis='e'}
    foreach ($name in $gate.protected_images.Keys) { $script:protected[$name]="$(($digits[$name]*64))|$($gate.protected_images[$name])|true" }
    $script:upCalls=@()
    $script:assetCalls=@()
    $script:failCompose=@()
    $script:failAssets=@()
    $script:failSelector=@()
    $script:failProtectedAfterUp=$false
}

function Invoke-LocalDocker {
    if ($args[0] -ceq 'image' -and $args[1] -ceq 'inspect') { return $script:tags[$args[2]] }
    if ($args[0] -ceq 'inspect' -and $args[1] -match '^socialone-v4-(\w+)-1$') {
        $name=$Matches[1]
        if ($script:images.ContainsKey($name)) { return $script:images[$name] }
        if ($script:protected.ContainsKey($name)) { return $script:protected[$name] }
    }
    if ($args[0] -ceq 'ps' -and $args[3] -match 'socialone-v4-(\w+)-1') {
        $name=$Matches[1]
        if ($script:images.ContainsKey($name)) { return "socialone-v4-$name-1" }
        return
    }
    throw 'Unexpected Docker test call.'
}
function Invoke-MainCompose {
    if (($args -join ' ') -ceq 'config --quiet') { return }
    if (($args -join ' ') -cne 'up --pull never --no-build --no-deps --force-recreate -d --wait --wait-timeout 110 renderer nginx') {
        throw 'Unexpected Compose mutation plan.'
    }
    if (($projectArgs[-3..-1] -join ' ') -cnotmatch '^r8.yaml -f pwa/compose\.(pwa|retirement)\.yaml$') { throw 'Predecessor or successor Compose role is missing.' }
    $target=if ($projectArgs[-1] -ceq 'pwa/compose.pwa.yaml') { 'active' } else { 'retired' }
    $script:upCalls+=@($target)
    $script:images.renderer=$gate.releases[$target].images.renderer.image
    if ($target -cin $script:failCompose) { throw "Injected Compose failure: $target" }
    $script:images.nginx=$gate.releases[$target].images.nginx.image
    if ($script:failProtectedAfterUp) { $script:protected.backend=('f'*64)+'|'+$gate.protected_images.backend+'|true' }
}
function Invoke-PwaReleaseVerifier([string]$Mode) {
    $script:assetCalls+=@($Mode)
    if ($Mode -cin $script:failAssets) { throw "Injected HTTP verification failure: $Mode" }
}
function Set-AtomicJson([string]$Path,[object]$Value) {
    if ($Path -ceq $pwaSelector -and $Value.state -cin $script:failSelector) { throw "Injected selector write failure: $($Value.state)" }
    & $atomicImplementation $Path $Value
}
function Test-MainReady {}
function Invoke-LanguageSwitcherHealth([int]$Port=8000) {}

function Expect-Failure([string]$Pattern,[scriptblock]$Command) {
    try { & $Command } catch { if ($_.Exception.Message -like $Pattern) { return }; throw }
    throw "Expected failure: $Pattern"
}
function Assert-State([string]$State,[bool]$IsPending,[string]$Operations) {
    $selector=Get-PwaRecord $pwaSelector
    $actual=if ($null -eq $selector) { 'none' } else { $selector.state }
    if ($actual -cne $State -or (Test-Path -LiteralPath (Join-Path $root $pwaPending)) -ne $IsPending -or ($script:upCalls -join ',') -cne $Operations) {
        throw "Unexpected selector, lock or Compose calls: $actual, $IsPending, $($script:upCalls -join ',')"
    }
}
function Assert-Retired {
    if ($script:images.renderer -cne $gate.releases.retired.images.renderer.image -or
        $script:images.nginx -cne $gate.releases.retired.images.nginx.image -or
        $script:assetCalls[-1] -cne 'retired' -or (Get-Sha256 (Join-Path $root $languageSwitcherSelector)) -cne $gate.predecessor.selector_sha256) {
        throw 'Retirement was not verified or changed the r8 selector.'
    }
    $selector=Get-PwaRecord $pwaSelector
    if (!(Test-Path -LiteralPath (Join-Path $root "pwa/pwa-transaction-$($selector.transaction_id)-retired.json"))) { throw 'Recovery receipt missing.' }
}

try {
    Reset-Test
    Invoke-PwaDeployment $gate
    Assert-State 'active' $false 'active'
    if ($script:assetCalls[-1] -cne 'active') { throw 'Missing live asset assertion.' }
    Invoke-PwaRollback $gate
    Assert-State 'retired' $false 'active,retired'
    Assert-Retired
    Expect-Failure '*unused successor selector*' { Invoke-PwaDeployment $gate }
    $successes++

    Reset-Test
    $script:failCompose=@('active')
    Expect-Failure '*retirement is selected and verified*' { Invoke-PwaDeployment $gate }
    Assert-State 'retired' $false 'active,retired'
    Assert-Retired
    $successes++

    Reset-Test
    $script:failAssets=@('active')
    Expect-Failure '*retirement is selected and verified*' { Invoke-PwaDeployment $gate }
    Assert-State 'retired' $false 'active,retired'
    Assert-Retired
    $successes++

    Reset-Test
    $script:failCompose=@('active','retired')
    Expect-Failure '*Pending transaction retained*' { Invoke-PwaDeployment $gate }
    Assert-State 'retired' $true 'active,retired'
    $script:failCompose=@()
    Invoke-PwaRollback $gate
    Assert-State 'retired' $false 'active,retired,retired'
    Assert-Retired
    $successes++

    Reset-Test
    $script:failSelector=@('active','retired')
    Expect-Failure '*Pending transaction retained*' { Invoke-PwaDeployment $gate }
    Assert-State 'none' $true ''
    $script:failSelector=@()
    Invoke-PwaRollback $gate
    Assert-State 'retired' $false 'retired'
    Assert-Retired
    $successes++

    Reset-Test
    Invoke-PwaDeployment $gate
    $script:failSelector=@('retired')
    Expect-Failure '*selector write failure*' { Invoke-PwaRollback $gate }
    Assert-State 'active' $true 'active'
    $script:failSelector=@()
    $script:images.Remove('nginx')
    Invoke-PwaRollback $gate
    Assert-State 'retired' $false 'active,retired'
    Assert-Retired
    $successes++

    Reset-Test
    $script:tags['pwa-renderer']='sha256:'+('f'*64)
    Expect-Failure '*renderer image tag drift*' { Invoke-PwaDeployment $gate }
    Assert-State 'none' $false ''
    $successes++

    Reset-Test
    $script:images.renderer='sha256:'+('f'*64)
    Expect-Failure '*runtime image verification failed*' { Invoke-PwaDeployment $gate }
    Assert-State 'none' $false ''
    $successes++

    Reset-Test
    $script:failSelector=@('active','retired')
    Expect-Failure '*Pending transaction retained*' { Invoke-PwaDeployment $gate }
    $script:failSelector=@()
    Set-Content -LiteralPath (Join-Path $root $languageSwitcherSelector) -Value '{"drifted":true}'
    Expect-Failure '*predecessor selector drift*' { Invoke-PwaRollback $gate }
    Assert-State 'none' $true ''
    $successes++

    Reset-Test
    $script:failSelector=@('active','retired')
    Expect-Failure '*Pending transaction retained*' { Invoke-PwaDeployment $gate }
    $script:failSelector=@()
    Set-Content -LiteralPath (Join-Path $root 'pwa/compose.retirement.yaml') -Value 'drifted'
    Expect-Failure '*PWA Compose or r8 predecessor selector drift*' { Invoke-PwaRollback $gate }
    Assert-State 'none' $true ''
    $successes++

    Reset-Test
    $script:failProtectedAfterUp=$true
    Expect-Failure '*Pending transaction retained*' { Invoke-PwaDeployment $gate }
    Assert-State 'active' $true 'active'
    $successes++

    Reset-Test
    Invoke-PwaDeployment $gate
    $script:failAssets=@('retired')
    Expect-Failure '*HTTP verification failure*' { Invoke-PwaRollback $gate }
    Assert-State 'retired' $true 'active,retired'
    $successes++

    Reset-Test
    Invoke-PwaDeployment $gate
    $drifted=Get-PwaRecord $pwaSelector
    $drifted.candidate_sha256='f'*64
    Set-AtomicJson $pwaSelector $drifted
    Expect-Failure '*PWA runtime record drift*' { Invoke-PwaRollback $gate }
    Assert-State 'active' $false 'active'
    $successes++

    foreach ($needle in ('$pwaInterrupted -and $Action -notin', '$projectArgs+=@(''-f'',(Get-PwaOverlay $pwaCurrent.state))',
                         '$pwaMainCompose=$projectArgs.Clone()', 'Confirm-PwaRuntime $pwaGate $pwaCurrent.state',
                         '$pwaReport=''reports/private/main-pwa-backport-20261213-r1/current-source-pwa-r1''',
                         '$pwaSelector="$pwaReport/pwa-selector.json"', '$pwaPending="$pwaReport/pwa-selector.pending"',
                         '"$pwaReport/verify_pwa_release.py"',
                         '$languageSwitcherSelector=''reports/private/language-switcher-main-hotfix-20261213-r1/current-selector.json''')) {
        if (!$tree.Extent.Text.Contains($needle)) { throw 'Missing persistent overlay or interruption gate.' }
    }
    "$successes isolated PWA release/retirement scenarios passed; no Docker, network or canonical state used."
} finally {
    $expectedParent=[IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd([IO.Path]::DirectorySeparatorChar)
    $resolved=(Resolve-Path -LiteralPath $transactions).Path
    if ((Split-Path -Parent $resolved).TrimEnd([IO.Path]::DirectorySeparatorChar) -ceq $expectedParent -and
        (Split-Path -Leaf $resolved) -cmatch '^socialone-pwa-test-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
