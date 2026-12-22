# Exports the proposal deck to PDF (and optional PNG previews) through PowerPoint.
# Usage:  powershell -ExecutionPolicy Bypass -File export_pdf.ps1 [-Png]
# Leaves any presentation you already have open in PowerPoint untouched.
param([switch]$Png)

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$pptx = Join-Path $here "out\SiteHeat_Phase1_Proposal.pptx"
$pdf  = Join-Path $here "out\SiteHeat_Phase1_Proposal.pdf"
$pngDir = Join-Path $here "out\preview"
if (-not (Test-Path $pptx)) { Write-Output "No deck found: run build_deck.py first"; exit 1 }

$app = New-Object -ComObject PowerPoint.Application
$alreadyOpen = $app.Presentations.Count
$pres = $app.Presentations.Open($pptx, -1, 0, 0)   # read-only, no window
try {
  $pres.SaveAs($pdf, 32)                               # 32 = PDF
  if ($Png) {
    New-Item -ItemType Directory -Force $pngDir | Out-Null
    $i = 1
    foreach ($s in $pres.Slides) { $s.Export((Join-Path $pngDir ("slide{0:D2}.png" -f $i)), "PNG", 1920, 1080); $i++ }
  }
} finally {
  $pres.Close()
  if ($alreadyOpen -eq 0) { $app.Quit() }
  [System.Runtime.Interopservices.Marshal]::ReleaseComObject($app) | Out-Null
}
$kb = [math]::Round((Get-Item $pdf).Length / 1KB)
Write-Output "PDF: $pdf ($kb KB, $($pres.Slides.Count) pages)"
