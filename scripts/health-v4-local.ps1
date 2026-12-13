param([ValidateRange(1024,65535)][int]$Port = 8000, [switch]$OpenBrowser)
$ErrorActionPreference = 'Stop'
$url = if ($Port -eq 8000) { 'http://localhost:8000' } else { "http://127.0.0.1:$Port" }
$health = $null
for ($attempt = 0; $attempt -lt 15; $attempt++) {
    try { $health = Invoke-RestMethod "$url/api/v1/ready" -TimeoutSec 5; break }
    catch {
        if ($attempt -eq 14) { throw }
        Start-Sleep -Milliseconds 500
    }
}
if ($health.application -ne 'SocialOne' -or $health.database -ne 'postgresql' -or $health.status -ne 'ok') {
    throw 'SocialOne V4 readiness failed.'
}
$health
$render = Invoke-WebRequest "$url/" -TimeoutSec 20
if ($Port -eq 8000 -and ($health.fixtures -or $render.BaseResponse.RequestMessage.RequestUri.Port -ne 8000)) {
    throw 'Unexpected fixture flag or redirect on the main storefront.'
}
if ($Port -ne 8000) { $render = Invoke-WebRequest "$url/v4/th/" -TimeoutSec 20 }
if ($render.StatusCode -ne 200 -or !$render.Content.Contains('id="__PUBLIC_DATA__"') -or $render.Headers['X-Robots-Tag'] -notmatch 'noindex') {
    throw 'SocialOne public SSR or local indexing boundary failed.'
}
Write-Output 'Public Vue SSR: HTTP 200, PostgreSQL snapshot, Local noindex.'
if ($OpenBrowser) { Start-Process "$url/" }
