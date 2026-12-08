# Renders the `<m4/>` mark (same geometry as m4rocks/m4code scripts/make-icon.ps1)
# into every tracked brand icon. Windows PowerShell + System.Drawing only.
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot
$bgColor = [System.Drawing.Color]::FromArgb(255, 0x12, 0x12, 0x12)
$fgColor = [System.Drawing.Color]::FromArgb(255, 0xff, 0xff, 0xff)

function Draw-Mark($g, [float]$scale, [float]$dx, [float]$dy) {
  $state = $g.Save()
  $g.TranslateTransform($dx, $dy)
  $g.ScaleTransform($scale, $scale)
  $pen = New-Object System.Drawing.Pen $fgColor, 24.0
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'; $pen.LineJoin = 'Round'
  $P = { param($x, $y) [System.Drawing.PointF]::new($x, $y) }
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((& $P 94 206), (& $P 48 256), (& $P 94 306)))
  $g.DrawLine($pen, 122, 306, 122, 214)
  foreach ($x in 122, 174) {
    $m = New-Object System.Drawing.Drawing2D.GraphicsPath
    $m.AddBezier($x, 246, $x, 222, $x + 13, 214, $x + 26, 214)
    $m.AddBezier($x + 26, 214, $x + 42, 214, $x + 52, 226, $x + 52, 246)
    $m.AddLine($x + 52, 246, $x + 52, 306)
    $g.DrawPath($pen, $m)
  }
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((& $P 308 306), (& $P 308 198), (& $P 254 274), (& $P 324 274)))
  $g.DrawLine($pen, 380, 198, 352, 314)
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((& $P 418 206), (& $P 464 256), (& $P 418 306)))
  $g.Restore($state)
}

# kind: 'tile' = rounded tile filling the canvas, 'square' = full-bleed opaque square,
# 'macos' = rounded 824px body inset 100px on a transparent 1024 canvas
function New-Icon([int]$size, [string]$kind) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $inset = if ($kind -eq 'macos') { $size * 100.0 / 1024.0 } else { 0.0 }
  $body = $size - 2 * $inset
  if ($kind -eq 'square') {
    $g.Clear($bgColor)
  } else {
    $r = [float](112.0 * $body / 512.0)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc($inset, $inset, 2 * $r, 2 * $r, 180, 90)
    $path.AddArc($inset + $body - 2 * $r, $inset, 2 * $r, 2 * $r, 270, 90)
    $path.AddArc($inset + $body - 2 * $r, $inset + $body - 2 * $r, 2 * $r, 2 * $r, 0, 90)
    $path.AddArc($inset, $inset + $body - 2 * $r, 2 * $r, 2 * $r, 90, 90)
    $path.CloseFigure()
    $g.FillPath((New-Object System.Drawing.SolidBrush $bgColor), $path)
  }
  Draw-Mark $g ($body / 512.0) $inset $inset
  $g.Dispose()
  return $bmp
}

function Save-Png([int]$size, [string]$kind, [string]$rel) {
  $bmp = New-Icon $size $kind
  $bmp.Save((Join-Path $root $rel), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function Save-Ico([int[]]$sizes, [string]$rel) {
  $pngs = @()
  foreach ($s in $sizes) {
    $bmp = New-Icon $s 'tile'
    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngs += , $ms.ToArray()
    $bmp.Dispose()
  }
  $out = New-Object System.IO.MemoryStream
  $bw = New-Object System.IO.BinaryWriter $out
  $bw.Write([uint16]0); $bw.Write([uint16]1); $bw.Write([uint16]$sizes.Count)
  $offset = 6 + 16 * $sizes.Count
  for ($i = 0; $i -lt $sizes.Count; $i++) {
    $s = $sizes[$i]
    $b = if ($s -ge 256) { 0 } else { $s }
    $bw.Write([byte]$b); $bw.Write([byte]$b); $bw.Write([byte]0); $bw.Write([byte]0)
    $bw.Write([uint16]1); $bw.Write([uint16]32)
    $bw.Write([uint32]$pngs[$i].Length); $bw.Write([uint32]$offset)
    $offset += $pngs[$i].Length
  }
  foreach ($p in $pngs) { $bw.Write($p) }
  [System.IO.File]::WriteAllBytes((Join-Path $root $rel), $out.ToArray())
}

$markSvg = @'
<svg width="128" height="128" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="scale(0.25)" stroke="#FFFFFF" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <polyline points="94,206 48,256 94,306"/>
    <line x1="122" y1="306" x2="122" y2="214"/>
    <path d="M122 246C122 222 135 214 148 214C164 214 174 226 174 246L174 306"/>
    <path d="M174 246C174 222 187 214 200 214C216 214 226 226 226 246L226 306"/>
    <polyline points="308,306 308,198 254,274 324,274"/>
    <line x1="380" y1="198" x2="352" y2="314"/>
    <polyline points="418,206 464,256 418,306"/>
  </g>
</svg>
'@
$logoSvg = $markSvg.Replace('<g transform', '<rect width="128" height="128" rx="28" fill="#121212"/>' + "`n  <g transform")

$channels = @{ dev = 'blueprint'; nightly = 'nightly'; prod = 'black' }
$webPrefix = @{ dev = 'blueprint'; nightly = 'nightly'; prod = 'm4-black' }
foreach ($ch in $channels.Keys) {
  $p = $channels[$ch]; $w = $webPrefix[$ch]
  Save-Png 1024 'square' "assets/$ch/$p-ios-1024.png"
  Save-Png 1024 'square' "assets/$ch/$p-universal-1024.png"
  Save-Png 1024 'macos' "assets/$ch/$p-macos-1024.png"
  Save-Png 180 'square' "assets/$ch/$w-web-apple-touch-180.png"
  Save-Png 16 'tile' "assets/$ch/$w-web-favicon-16x16.png"
  Save-Png 32 'tile' "assets/$ch/$w-web-favicon-32x32.png"
  Save-Png 192 'tile' "assets/$ch/$w-web-icon-192x192.png"
  Save-Png 512 'tile' "assets/$ch/$w-web-icon-512x512.png"
  Save-Ico @(16, 32, 48) "assets/$ch/$w-web-favicon.ico"
  Save-Ico @(16, 24, 32, 48, 64, 128, 256) "assets/$ch/$w-windows.ico"
  [System.IO.File]::WriteAllText((Join-Path $root "assets/$ch/app-icon.icon/Assets/text.svg"), $markSvg)
}
[System.IO.File]::WriteAllText((Join-Path $root 'assets/prod/logo.svg'), $logoSvg)

Save-Png 180 'square' 'apps/web/public/apple-touch-icon.png'
Save-Png 16 'tile' 'apps/web/public/favicon-16x16.png'
Save-Png 32 'tile' 'apps/web/public/favicon-32x32.png'
Save-Png 192 'tile' 'apps/web/public/icon-192x192.png'
Save-Png 512 'tile' 'apps/web/public/icon-512x512.png'
Save-Ico @(16, 32, 48) 'apps/web/public/favicon.ico'
Write-Output 'Wrote brand icons'
