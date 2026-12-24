# Verifies every OpenStax pdf/cover URL embedded in curatedCatalogue.js.
$src = Get-Content 'src/services/providers/curatedCatalogue.js' -Raw
$files = [regex]::Matches($src, "'([^']+\.(?:pdf|svg))'") | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
$fail = 0; $ok = 0
foreach ($f in $files) {
  $u = "https://assets.openstax.org/oscms-prodcms/media/documents/$f"
  try {
    $r = Invoke-WebRequest -Uri $u -Method Head -UseBasicParsing -TimeoutSec 30
    if ($r.StatusCode -eq 200) { $ok++ } else { Write-Output "BAD $($r.StatusCode) $u"; $fail++ }
  } catch { Write-Output "FAIL $u : $($_.Exception.Message)"; $fail++ }
}
Write-Output "OK: $ok  FAILED: $fail"
