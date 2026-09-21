param(
  [string]$Origin = 'http://127.0.0.1:5174',
  [string]$BrowserPath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$runPath = Join-Path $projectRoot ('.preview-checks/run-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $runPath | Out-Null

foreach ($case in @('regression', 'layout-matrix', 'diagnostic')) {
  $resultFile = Join-Path $runPath "$case.html"
  $browserArgs = @(
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    "--user-data-dir=`"$(Join-Path $runPath "$case-profile")`"",
    '--window-size=1100,950', '--virtual-time-budget=25000',
    "--screenshot=`"$(Join-Path $runPath "$case.png")`"", '--dump-dom'
  )
  if ($case -eq 'layout-matrix') { $browserArgs += '--force-prefers-reduced-motion' }
  $browserArgs += "$Origin/tests/browser/$case.html"
  Start-Process -FilePath $BrowserPath -ArgumentList $browserArgs -WindowStyle Hidden -Wait `
    -RedirectStandardOutput $resultFile -RedirectStandardError (Join-Path $runPath "$case.log")
  $html = Get-Content -LiteralPath $resultFile -Raw
  $expected = switch ($case) {
    'regression' { 'REGRESSION PASSED' }
    'layout-matrix' { 'LAYOUT MATRIX PASSED' }
    'diagnostic' { 'DIAGNOSTIC COMPLETE' }
  }
  if (!$html.Contains("<title>$expected</title>")) {
    throw "$case failed. Inspect $resultFile"
  }
  Write-Output "$case passed ($(([regex]::Matches($html, 'PASS ')).Count) assertions)"
}
Write-Output "Evidence saved in $runPath"
