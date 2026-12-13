$ErrorActionPreference='Stop'
$root=Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$main=Join-Path $root 'scripts/main-local.ps1'
$errors=$null
$tree=[Management.Automation.Language.Parser]::ParseFile($main,[ref]$null,[ref]$errors)
if($errors.Count){throw 'Launcher parse failed'}
function Get-Action([string]$name){
 $clause=@($tree.Find({param($n) $n -is [Management.Automation.Language.SwitchStatementAst]},$true).Clauses | Where-Object {$_.Item1.Extent.Text -eq "'$name'"})
 if($clause.Count -ne 1){throw "Missing $name"}
 $text=$clause[0].Item2.Extent.Text
 [scriptblock]::Create($text.Substring(1,$text.Length-2))
}
$repo=$root; $profileName='socialone-v4'; $languageSwitcherSelector='selector.json'; $languageSwitcherOverlay='compose.language-switcher.yaml'; $languageSwitcherPending='selector.pending'; $authRateLimitArgs=@(); $projectArgs=@(); $languageSwitcherCurrent=$null
$tmp=Join-Path ([IO.Path]::GetTempPath()) ('ls-release-'+[guid]::NewGuid().ToString('N')); New-Item -ItemType Directory $tmp|Out-Null
$root=$tmp
$selectorPath=Join-Path $root $languageSwitcherSelector
Set-Content -LiteralPath $selectorPath -Value '{"candidate_sha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}' -NoNewline
$pre=Join-Path $root 'reports/private/language-switcher-main-hotfix-20261213-r1/runtime-preimage.json'; New-Item -ItemType Directory (Split-Path $pre)|Out-Null; Copy-Item (Join-Path $repo 'reports/private/language-switcher-main-hotfix-20261213-r1/runtime-preimage.json') $pre
function Set-AtomicJson([string]$Path,[object]$Value){$f=Join-Path $root $Path;[IO.File]::WriteAllText($f,(ConvertTo-Json $Value -Depth 8),[Text.UTF8Encoding]::new($false))}
function Invoke-LanguageSwitcherHealth([int]$Port=8000){}
function Assert-LanguageSwitcherRuntime([string]$RendererImage,[string]$NginxImage){}
function Invoke-LanguageSwitcherAssets([string]$ManifestPath){}
$script:calls=0; $script:failAt=2
function Invoke-MainCompose {$script:calls++;if($script:calls -eq $script:failAt){throw 'injected compose failure'}}
try { & (Get-Action 'RollbackLanguageSwitcher'); throw 'expected rollback failure' } catch { if($_.Exception.Message -notmatch 'injected compose failure'){throw} }
if(!(Test-Path $selectorPath) -or !(Test-Path (Join-Path $root $languageSwitcherPending))){throw 'Failed manual rollback must restore selector and keep pending lock.'}
$script:calls=0;$script:failAt=-1
& (Get-Action 'RollbackLanguageSwitcher')
if((Test-Path $selectorPath) -or (Test-Path (Join-Path $root $languageSwitcherPending))){throw 'Successful rollback must retire selector and pending lock.'}
if(!(Test-Path (Join-Path $root "$languageSwitcherPending.rolled-back"))){throw 'Successful rollback receipt missing.'}
Write-Output 'Manual rollback failure keeps recovery lock; successful rollback clears selector/pending (simulated Compose failure)'

# Isolated deploy failure-path simulation. The synthetic protected task state is
# deliberately stored only beneath this unique temp root, never repository .kimmizo.
$testRoot=Join-Path $tmp 'isolated-deploy-root';New-Item -ItemType Directory $testRoot|Out-Null;$root=$testRoot
$languageSwitcherTaskPath='isolated-review/task.json';$languageSwitcherSelector='selector.json';$languageSwitcherOverlay='overlay.yaml';$languageSwitcherPending='selector.pending';$integrated=$true;$refreshed=$true;$languageSwitcherCurrent=$null;$authRateLimitArgs=@();$projectArgs=@()
$report=Join-Path $root 'reports/private/language-switcher-main-hotfix-20261213-r1';New-Item -ItemType Directory $report -Force|Out-Null
$statePath=Join-Path $root $languageSwitcherTaskPath;New-Item -ItemType Directory (Split-Path $statePath)|Out-Null
$attempt='00000000-0000-4000-8000-000000000006';$candidate='a'*64;$renderer='sha256:'+('1'*64);$nginx='sha256:'+('2'*64);$oldRenderer='sha256:'+('3'*64);$oldNginx='sha256:'+('4'*64)
$images=@{renderer=@{tag='renderer:candidate';image=$renderer};nginx=@{tag='nginx:candidate';image=$nginx}}
Set-Content (Join-Path $report 'candidate-r8.json') (ConvertTo-Json @{candidate_sha256=$candidate;images=$images} -Depth 6) -NoNewline
Set-Content (Join-Path $report 'a24-verdict-r8.json') (ConvertTo-Json @{verdict='accept';candidate_sha256=$candidate} -Depth 3) -NoNewline
Set-Content $statePath (ConvertTo-Json @{execution=@{state='complete'};assurance=@{review=@{accepted=$true};review_attempts=@(@{attempt_id=$attempt;candidate_sha256=$candidate})}} -Depth 7) -NoNewline
$preimagePath=Join-Path $report 'runtime-preimage.json';Set-Content $preimagePath (ConvertTo-Json @{container_preimage=@{renderer=@{image=$oldRenderer};nginx=@{image=$oldNginx}}} -Depth 5) -NoNewline
Set-Content (Join-Path $root $languageSwitcherOverlay) 'services: {}' -NoNewline
function Test-MainReady {}
function Invoke-LanguageSwitcherEvidenceVerifier([string]$Candidate,[string]$Task,[string]$Verdict,[string]$Attempt){if($Attempt -ne $script:attempt -or $Task -ne $script:languageSwitcherTaskPath){throw 'Evidence verifier binding mismatch'}}
function Get-Sha256([string]$Path){'b'*64}
function Invoke-LocalDocker {if($args[0] -eq 'image'){if($args[2] -eq 'renderer:candidate'){return $script:renderer};if($args[2] -eq 'nginx:candidate'){return $script:nginx}};if($args[0] -eq 'inspect'){if($args[1] -eq 'socialone-v4-renderer-1'){return $script:oldRenderer};if($args[1] -eq 'socialone-v4-nginx-1'){return $script:oldNginx}};throw 'Unexpected Docker call'}
function Set-AtomicJson([string]$Path,[object]$Value){$f=Join-Path $root $Path;[IO.File]::WriteAllText($f,(ConvertTo-Json $Value -Depth 9),[Text.UTF8Encoding]::new($false))}
$script:failSelectorRemove=$false
function Remove-LanguageSwitcherSelector([string]$Path){if($script:failSelectorRemove){throw 'injected selector deletion failure'};if(Test-Path $Path){Remove-Item -LiteralPath $Path -Force};if(Test-Path $Path){throw 'selector still exists'}}
$script:attempt=$attempt;$script:renderer=$renderer;$script:nginx=$nginx;$script:oldRenderer=$oldRenderer;$script:oldNginx=$oldNginx;$script:languageSwitcherTaskPath=$languageSwitcherTaskPath
$script:composeCalls=0;$script:rollbackFails=$false
function Invoke-MainCompose {$script:composeCalls++;if($script:composeCalls -eq 1 -or ($script:rollbackFails -and $script:composeCalls -eq 2)){throw 'injected Compose failure'}}
function Assert-LanguageSwitcherRuntime([string]$RendererImage,[string]$NginxImage){if($RendererImage -ne $script:oldRenderer -or $NginxImage -ne $script:oldNginx){throw 'Prior image assertion failed'}}
try {& (Get-Action 'DeployLanguageSwitcher');throw 'expected deployment failure'}catch{if($_.Exception.Message -notmatch 'prior renderer/nginx were restored'){throw}}
if((Test-Path (Join-Path $root $languageSwitcherSelector)) -or (Test-Path (Join-Path $root $languageSwitcherPending)) -or !(Test-Path (Join-Path $root "$languageSwitcherPending.rolled-back"))){throw 'Automatic rollback success left the wrong selector/pending state.'}
Remove-Item (Join-Path $root "$languageSwitcherPending.rolled-back") -Force;$script:composeCalls=0;$script:rollbackFails=$true
try {& (Get-Action 'DeployLanguageSwitcher');throw 'expected automatic rollback failure'}catch{if($_.Exception.Message -notmatch 'automatic rollback needs operator recovery'){throw}}
if(!(Test-Path (Join-Path $root $languageSwitcherPending))){throw 'Failed automatic rollback did not retain recovery lock.'}
Remove-Item (Join-Path $root $languageSwitcherPending) -Force;$script:composeCalls=0;$script:rollbackFails=$false;$script:failSelectorRemove=$true
try {& (Get-Action 'DeployLanguageSwitcher');throw 'expected selector deletion failure'}catch{if($_.Exception.Message -notmatch 'automatic rollback needs operator recovery'){throw}}
if(!(Test-Path (Join-Path $root $languageSwitcherPending)) -or !(Test-Path (Join-Path $root $languageSwitcherSelector))){throw 'Selector deletion failure must retain both selector and recovery lock.'}
Write-Output 'Deploy failure restores prior state; failed Compose/selector rollback retains pending lock (isolated temp state, injected failures)'
Remove-Item -LiteralPath $tmp -Recurse -Force
