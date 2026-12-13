# Test the actual coordinator switch bodies without docker, DB credentials, or write actions.
# Health uses simulated readiness and read-only page requests on 18014.
$ErrorActionPreference='Stop'
$path=Join-Path $PSScriptRoot 'main-local.ps1'
$errors=$null
$tree=[Management.Automation.Language.Parser]::ParseFile($path,[ref]$null,[ref]$errors)
if ($errors.Count) {throw 'Unparseable main-local.ps1'}
$branches=$tree.Find({param($node) $node -is [Management.Automation.Language.SwitchStatementAst]},$true)
function Invoke-CommandCase([string]$Name) {
    $branch=@($branches.Clauses | Where-Object {$_.Item1.Extent.Text -eq "'$Name'"})
    if ($branch.Count -ne 1) {throw "Missing action $Name"}
    $body=$branch[0].Item2.Extent.Text
    $ast=[Management.Automation.Language.Parser]::ParseInput($body.Substring(1,$body.Length-2),$path,[ref]$null,[ref]$errors)
    if ($errors.Count) {throw 'Invalid branch'}
    & $ast.GetScriptBlock()
}
$record=[Collections.Generic.List[string]]::new()
$previousVolume='socialone-v4-test_postgres-alpine-data'
$rollbackUp=$true
function Confirm-MainStorage { $record.Add('storage') }
function Test-MainReady { $record.Add('main') }
function Invoke-LocalDocker {
    if ($args[0] -ne 'inspect' -or $args[1] -ne 'socialone-v4-test-postgres-1') {throw 'Unexpected Docker call'}
    $record.Add('previous-storage')
    return $previousVolume
}
function Invoke-RestMethod {
    if ($args[0] -ne 'http://127.0.0.1:18014/api/v1/ready') {throw 'Unexpected readiness destination'}
    $record.Add('previous-api')
    return @{status=$(if ($rollbackUp) {'ok'} else {'unavailable'}); database='postgresql'; fixtures=$false; application='SocialOne'}
}
function Confirm-IsolatedQA { $record.Add('qa-down');throw 'Simulated QA outage' }
function Invoke-MainCompose { $record.Add($args -join ' ') }
function Confirm-ReviewedBuild { $record.Add('image') }
$original=$tree.Find({param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] -and $node.Name -eq 'Confirm-Previous'},$true)
. ([scriptblock]::Create($original.Extent.Text))
try { Invoke-CommandCase 'Activate'; throw 'Activation did not stop' }
catch { if ($_.Exception.Message -ne 'Simulated QA outage') {throw} }
if (($record -join ',') -ne 'main,previous-storage,previous-api,qa-down') {throw 'Bad activation guard'}
Write-Output 'QA unavailable -> activation refused before any Compose action'
$record.Clear()
Invoke-CommandCase 'Rollback'
if (($record -join ',') -ne 'storage,previous-storage,previous-api,previous-api,stop nginx scheduler worker renderer backend,previous-api') {throw "Wrong rollback sequence $record"}
Write-Output 'QA unavailable and healthy 18014 -> only main application services stopped in simulation'
$record.Clear()
$rollbackUp=$false
try { Invoke-CommandCase 'Rollback'; throw 'Rollback did not stop' }
catch { if ($_.Exception.Message -ne 'Previous runtime is not ready.') {throw} }
if (($record -join ',') -ne 'storage,previous-storage,previous-api') {throw 'Bad rollback guard'}
Write-Output 'Unavailable 18014 -> rollback refused before any Compose action'

# Offline contract checks for Language Switcher release transitions. These checks
# execute no Docker/DB command and ensure pending state brackets both cutover and rollback.
$deploy=@($branches.Clauses | Where-Object {$_.Item1.Extent.Text -eq "'DeployLanguageSwitcher'"})
$switchRollback=@($branches.Clauses | Where-Object {$_.Item1.Extent.Text -eq "'RollbackLanguageSwitcher'"})
if ($deploy.Count -ne 1 -or $switchRollback.Count -ne 1) {throw 'Missing Language Switcher release actions.'}
$deployBody=$deploy[0].Item2.Extent.Text
$rollbackBody=$switchRollback[0].Item2.Extent.Text
if ($deployBody.IndexOf('Set-AtomicJson $languageSwitcherPending') -lt 0 -or
    $deployBody.IndexOf('Set-AtomicJson $languageSwitcherPending') -gt $deployBody.IndexOf('Set-AtomicJson $languageSwitcherSelector') -or
    $deployBody -notmatch 'Remove-LanguageSwitcherSelector' -or
    $deployBody -notmatch 'Assert-LanguageSwitcherAssets' -or
    $deployBody -notmatch 'Language Switcher deployment failed and automatic rollback needs operator recovery') {
    throw 'Deployment pending/verification failure guard is incomplete.'
}
$rollbackPending=$rollbackBody.IndexOf('Set-AtomicJson $languageSwitcherPending')
$rollbackMove=$rollbackBody.IndexOf('Move-Item -LiteralPath $selectorPath -Destination $saved')
$rollbackCatch=$rollbackBody.IndexOf('} catch {')
if ($rollbackPending -lt 0 -or $rollbackMove -lt $rollbackPending -or $rollbackCatch -lt 0 -or
    $rollbackBody.Substring($rollbackCatch) -match 'Remove-Item[^\r\n]*languageSwitcherPending' -or
    $rollbackBody -notmatch 'Invoke-LanguageSwitcherAssets' -or
    $rollbackBody -notmatch 'Move-Item -LiteralPath \$pendingFile -Destination "\$pendingFile\.rolled-back"') {
    throw 'Manual rollback must retain pending state until prior images and assets are verified.'
}
$candidateRefs=@([regex]::Matches($tree.Extent.Text,'candidate-r(\d+)\.json') | ForEach-Object {$_.Groups[1].Value} | Select-Object -Unique)
$verdictRefs=@([regex]::Matches($tree.Extent.Text,'a24-verdict-r(\d+)\.json') | ForEach-Object {$_.Groups[1].Value} | Select-Object -Unique)
if ($candidateRefs.Count -ne 1 -or $verdictRefs.Count -ne 1 -or $candidateRefs[0] -cne $verdictRefs[0]) {
    throw 'Launcher candidate and A24 verdict versions must be identical.'
}
Write-Output 'Language Switcher deploy/rollback pending-state and exact candidate-version guards PASS (offline AST checks)'
