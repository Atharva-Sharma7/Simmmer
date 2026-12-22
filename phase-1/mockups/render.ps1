# Renders every mockup in src\ to a PNG beside this script, using headless Chrome.
# Usage:  powershell -ExecutionPolicy Bypass -File render.ps1
#         powershell -ExecutionPolicy Bypass -File render.ps1 -Only system_diagram

param([string]$Only = "")

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$here   = Split-Path -Parent $MyInvocation.MyCommand.Path
$tmp    = Join-Path $env:TEMP "gsc-heat-render-profile"

# name, width, height (CSS pixels). Output is 2x for sharp slides.
$jobs = @(
  @{ name = "system_diagram";   w = 1920; h = 1080; query = "" },
  @{ name = "alert_mockup";     w = 1920; h = 1080; query = "" },
  @{ name = "alert_phone_only"; w = 620;  h = 1080; query = ""; src = "alert_mockup"; hash = "phone" },
  @{ name = "logger_sketch";    w = 1920; h = 1080; query = "" }
)

foreach ($j in $jobs) {
  if ($Only -and $j.name -ne $Only) { continue }
  $srcName = if ($j.src) { $j.src } else { $j.name }
  $src = Join-Path $here "src\$srcName.html"
  if (-not (Test-Path $src)) { Write-Output "skip $($j.name): no source"; continue }
  $url = "file:///" + ($src -replace "\\", "/") -replace " ", "%20"
  if ($j.hash) { $url = "$url#$($j.hash)" }
  $out = Join-Path $here "$($j.name).png"
  $chromeArgs = @(
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--user-data-dir=$tmp", "--force-device-scale-factor=2",
    "--window-size=$($j.w),$($j.h)", "--virtual-time-budget=3000",
    "--screenshot=$out", $url
  )
  $p = Start-Process -FilePath $chrome -ArgumentList $chromeArgs -Wait -PassThru -WindowStyle Hidden
  if (Test-Path $out) {
    $kb = [math]::Round((Get-Item $out).Length / 1KB)
    Write-Output "ok   $($j.name).png  ($kb KB)"
  } else {
    Write-Output "FAIL $($j.name) (exit $($p.ExitCode))"
  }
}
