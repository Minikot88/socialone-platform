# Offline evidence validation for a frontend-only Main release. No runtime entry point.
[CmdletBinding()]
param(
    [ValidateSet('ValidateEvidence')][string]$Action,
    [string]$ManifestPath,
    [ValidatePattern('^[0-9a-f]{64}$')][string]$ManifestSha256,
    [ValidatePattern('^[0-9a-f]{64}$')][string]$CandidateSha256,
    [ValidatePattern('^[0-9a-f-]{36}$')][string]$AttemptId
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if (!$Action) { return }
if (!$ManifestPath -or !$ManifestSha256 -or !$CandidateSha256 -or !$AttemptId) {
    throw 'ValidateEvidence requires manifest path and SHA-256, candidate SHA-256 and review attempt ID.'
}

$root = Split-Path -Parent $PSScriptRoot
$audit = 'reports/private/integration-1212'
$baseline = 'reports/private/integration-1212-final'
$preserve = 'compose.refresh-local.yaml'
$shaPattern = '^[0-9a-f]{64}$'
$uuidPattern = '^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$'

function Resolve-ReleaseFile([string]$RelativePath) {
    $item = Get-Item -LiteralPath $root -Force
    foreach ($part in $RelativePath.Split('/')) {
        if ($part -cnotmatch '\A(?:[A-Za-z0-9_@-](?:[A-Za-z0-9_.@-]*[A-Za-z0-9_@-])?|\.[A-Za-z][A-Za-z0-9_-]*)\z' -or
            $part -match '^(?:CON|PRN|AUX|NUL|COM[0-9]|LPT[0-9])(?:\.|$)') {
            throw 'Invalid repository-relative release path.'
        }
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Release path crosses a reparse point.' }
        if (!$item.PSIsContainer) { throw 'Invalid release path parent.' }
        $item = Get-Item -LiteralPath (Join-Path $item.FullName $part) -Force
        if ($item.Name -cne $part) { throw 'Release path uses a filesystem alias.' }
    }
    if ($item -isnot [IO.FileInfo] -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Release evidence must be a regular file.'
    }
    $item.FullName
}

function Get-BytesSha256([byte[]]$Bytes) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { ([BitConverter]::ToString($sha.ComputeHash($Bytes))).Replace('-', '').ToLowerInvariant() }
    finally { $sha.Dispose() }
}

function Assert-Digest([string]$Path, [string]$Expected) {
    if ($Expected -cnotmatch $shaPattern -or
        (Get-FileHash -LiteralPath (Resolve-ReleaseFile $Path) -Algorithm SHA256).Hash.ToLowerInvariant() -cne $Expected) {
        throw "Release evidence digest mismatch for $Path."
    }
}

# Match the reviewed candidate's sorted, compact UTF-8 JSON. Reject ambiguous keys.
function Get-CanonicalJson([System.Text.Json.JsonElement]$Node, [switch]$CandidateRoot) {
    switch ($Node.ValueKind) {
        Object {
            $names = [string[]]@($Node.EnumerateObject() | ForEach-Object Name)
            $unique = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
            [Array]::Sort($names, [StringComparer]::Ordinal)
            $entries = foreach ($name in $names) {
                if (!$unique.Add($name)) { throw 'Release JSON contains an ambiguous key.' }
                if ($CandidateRoot -and $name -ceq 'candidate_sha256') { continue }
                $key = ConvertTo-Json -InputObject $name -Compress
                $value = Get-CanonicalJson -Node $Node.GetProperty($name)
                '{0}:{1}' -f $key, $value
            }
            return '{' + ($entries -join ',') + '}'
        }
        Array {
            $entries = foreach ($value in $Node.EnumerateArray()) { Get-CanonicalJson -Node $value }
            return '[' + ($entries -join ',') + ']'
        }
        String { return (ConvertTo-Json -InputObject $Node.GetString() -Compress) }
        default { return $Node.GetRawText() }
    }
}

function Read-ReleaseJson([string]$Path, [string]$Sha256, [switch]$Candidate) {
    $file = Resolve-ReleaseFile $Path
    $bytes = [IO.File]::ReadAllBytes($file)
    $raw = [Text.UTF8Encoding]::new($false, $true).GetString($bytes)
    if ($Sha256 -and ($Sha256 -cnotmatch $shaPattern -or
        (Get-BytesSha256 $bytes) -cne $Sha256)) {
        throw "Release evidence digest mismatch for $Path."
    }
    $doc = [System.Text.Json.JsonDocument]::Parse($raw)
    try {
        if ($doc.RootElement.ValueKind -ne [System.Text.Json.JsonValueKind]::Object) { throw 'Expected a JSON object.' }
        $canonical = Get-CanonicalJson -Node $doc.RootElement -CandidateRoot:$Candidate
        if ($Candidate -and (Get-BytesSha256 ([Text.Encoding]::UTF8.GetBytes($canonical))) -cne $CandidateSha256) {
            throw 'Candidate content does not match the requested review SHA-256.'
        }
    } finally { $doc.Dispose() }
    ConvertFrom-Json -InputObject $raw -AsHashtable -Depth 25
}

function Assert-CandidateImage($Record, [string]$Service) {
    if ($Record -isnot [Collections.IDictionary] -or
        $Record.tag -cnotmatch ('^socialone-v4-' + $Service + ':candidate-[0-9a-f]{32}$') -or
        $Record.image -cnotmatch '^sha256:[0-9a-f]{64}$' -or $Record.base -cnotmatch $shaPattern) {
        throw "Invalid immutable $Service image identity."
    }
}

if ($ManifestPath -cnotmatch '^reports/private/.+/frontend-release\.json$' -or
    $ManifestSha256 -cnotmatch $shaPattern -or $CandidateSha256 -cnotmatch $shaPattern -or
    $AttemptId -cnotmatch $uuidPattern) {
    throw 'Invalid release manifest path or requested review identity.'
}
$release = Read-ReleaseJson $ManifestPath $ManifestSha256
if ($release.schema_version -ne 1 -or $release.scope -cne 'main-frontend-only' -or
    $release.candidate_sha256 -cne $CandidateSha256 -or $release.attempt_id -cne $AttemptId -or
    $release.candidate_path -cnotmatch '^reports/private/.+/candidate\.json$' -or
    $release.verdict_path -cnotmatch '^reports/private/.+/[^/]+\.json$' -or
    $release.dist_root -cnotmatch '^frontend/dist-[a-z0-9-]+$' -or
    $release.web_image_manifest_path -cnotmatch '^reports/private/.+/web-image\.json$') {
    throw 'Release manifest scope or candidate identity is invalid.'
}
$candidate = Read-ReleaseJson $release.candidate_path -Candidate
$verdict = Read-ReleaseJson $release.verdict_path
if ($candidate.schema_version -ne 1 -or $candidate.status -cne 'frozen_scoped_candidate' -or
    $candidate.candidate_sha256 -cne $CandidateSha256 -or $verdict.candidate_sha256 -cne $CandidateSha256 -or
    $verdict.candidate_id -cne $candidate.candidate_id -or $verdict.attempt_id -cne $AttemptId -or
    $verdict.task_id -cnotmatch $uuidPattern -or $verdict.policy_version -cne 'protected-review/1.1.0' -or
    $verdict.review_basis_sha256 -cnotmatch $shaPattern -or $verdict.verdict -cne 'accept') {
    throw 'Exact A24 ACCEPT is required for the frozen candidate.'
}
$ledger = Read-ReleaseJson ".kimmizo/runtime/tasks/$($verdict.task_id)/current.json"
$latest = $ledger.assurance.review_attempts | Select-Object -Last 1
if ($ledger.identity.task_id -cne $verdict.task_id -or $ledger.execution.state -cne 'complete' -or
    $ledger.assignments.backend -cnotmatch '^socialone_24_acceptance\b' -or
    $latest.outcome -cne 'accept' -or $latest.state -cne 'closed' -or $latest.reservation_state -cne 'closed' -or
    $latest.policy_version -cne $verdict.policy_version -or $latest.basis_sha256 -cne $verdict.review_basis_sha256 -or
    $latest.attempt_id -cne $AttemptId -or $latest.candidate_sha256 -cne $CandidateSha256 -or
    $latest.evidence -cnotcontains $release.verdict_path -or $ledger.evidence.parent -cnotcontains $release.candidate_path) {
    throw 'Canonical A24 review does not match the requested release.'
}

foreach ($map in @($candidate.source_files, $candidate.evidence_files)) {
    if ($map -isnot [Collections.IDictionary] -or !$map.Count) { throw 'Missing frozen candidate files.' }
    foreach ($path in $map.Keys) { Assert-Digest $path $map[$path] }
}
$buildPath = $release.candidate_path -creplace '/candidate\.json$', '/build-artifact-manifest.json'
if ($candidate.evidence_files[$buildPath] -cne $candidate.build_artifact_manifest_sha256) {
    throw 'Client artifact manifest is missing from frozen evidence.'
}
$build = Read-ReleaseJson $buildPath $candidate.build_artifact_manifest_sha256
$web = Read-ReleaseJson $release.web_image_manifest_path $release.web_image_manifest_sha256
if ($release.web_image_manifest_sha256 -cnotmatch $shaPattern -or $build.build_id -cne $candidate.candidate_id -or
    $build.files -isnot [Collections.IDictionary] -or $build.artifact_count -ne $build.files.Count -or
    $candidate.build_artifact_count -ne $build.files.Count -or !$build.files.Count -or
    !$build.files.Contains("$($release.dist_root)/index.html")) {
    throw 'Reviewed client build or image manifest identity is invalid.'
}
foreach ($source in $candidate.source_files.Keys) {
    if ($source.StartsWith('frontend/src/', [StringComparison]::Ordinal) -and
        $web.source[$source] -cne $candidate.source_files[$source]) {
        throw 'Image build source differs from reviewed frontend source.'
    }
}
foreach ($service in @('renderer', 'nginx')) {
    Assert-CandidateImage $web[$service] $service
    $payload = $web[$service].payload
    if ($payload -isnot [Collections.IDictionary] -or
        @($payload.Keys | Where-Object { $_ -clike 'dist/*' }).Count -ne $build.files.Count) {
        throw "Image client payload inventory mismatch for $service."
    }
    foreach ($path in $build.files.Keys) {
        if (!$path.StartsWith($release.dist_root + '/', [StringComparison]::Ordinal)) {
            throw 'Reviewed asset path is outside the expected distribution.'
        }
        $imagePath = 'dist/' + $path.Substring($release.dist_root.Length + 1)
        if ($payload[$imagePath] -cne $build.files[$path]) { throw "Image asset digest mismatch for $service." }
    }
}
foreach ($path in $build.files.Keys) { Assert-Digest $path $build.files[$path] }
if ($web.renderer.payload['dist-server/entry-server.js'] -cnotmatch $shaPattern -or
    $web.renderer.payload['ssr-server.mjs'] -cnotmatch $shaPattern -or
    $web.nginx.payload['default.conf'] -cnotmatch $shaPattern -or $web.nginx.payload['nginx.conf'] -cnotmatch $shaPattern) {
    throw 'SSR and NGINX payload hashes are required.'
}

# The historical selector is the expected preimage. Docker observations are a separate gate.
if ($release.current_selector_sha256 -cnotmatch $shaPattern) { throw 'Immediate selector digest is required.' }
$current = Read-ReleaseJson "$audit/current-app.json" $release.current_selector_sha256
$prior = Read-ReleaseJson "$audit/refresh2-candidate.json" $current.review
$priorVerdict = Read-ReleaseJson "$audit/refresh2-verdict.json"
if ($current.review -cnotmatch $shaPattern -or $priorVerdict.verdict -cne 'accept' -or
    $priorVerdict.candidate_sha256 -cne $current.review -or
    (Test-Path -LiteralPath (Join-Path $root "$audit/current-app.pending"))) {
    throw 'Immediate Main preimage is unrecognized or an update is pending.'
}
Assert-Digest $preserve $prior.files[$preserve]
$rehearsal = Read-ReleaseJson "$audit/rehearsal.json" $prior.files["$audit/rehearsal.json"]
if ($prior.files["$audit/rehearsal.json"] -cnotmatch $shaPattern -or $rehearsal.candidate -cne $prior.release -or
    $rehearsal.volume -cne 'socialone-v4_main-0025-68f2c068' -or
    $rehearsal.after.revision -cne '0025_affiliate_interests') { throw 'Unexpected Main storage contract.' }
$inverse = [ordered]@{}
foreach ($service in @('backend', 'renderer', 'nginx')) {
    $kind = if ($service -ceq 'backend') { 'backend' } else { 'web' }
    $path = "$baseline/$kind-image.json"
    $expected = $prior.files[$path]
    if ($expected -cnotmatch $shaPattern) { throw 'Prior image manifest digest is required.' }
    $record = (Read-ReleaseJson $path $expected)[$service]
    Assert-CandidateImage $record $service
    if ($record.image -cne $current.images[$service] -or $record.image -cne $prior.images[$service]) {
        throw 'Immediate Main image does not match the current reviewed selector.'
    }
    if ($service -cne 'backend' -and ($web[$service].tag -ceq $record.tag -or
        $current.images.Values -ccontains $web[$service].image -or $web[$service].base -cne $record.base)) {
        throw "Target $service requires a new tag and image ID on the same reviewed base."
    }
    $inverse[$service] = @{ image = $record.image; tag = $record.tag }
}

[ordered]@{
    action = 'ValidateEvidence'
    deployment = 'blocked_pending_guarded_selector_and_runtime_verification'
    manifest_sha256 = $ManifestSha256
    candidate_sha256 = $CandidateSha256
    attempt_id = $AttemptId
    client_artifacts = $build.artifact_count
    expected_main = @{ database = 'socialone_db'; volume = $rehearsal.volume; revision = $rehearsal.after.revision }
    expected_preimage = $inverse
    target = @{
        renderer = @{ image = $web.renderer.image; tag = $web.renderer.tag }
        nginx = @{ image = $web.nginx.image; tag = $web.nginx.tag }
    }
    runtime_verification = 'not_run'
} | ConvertTo-Json -Depth 5
