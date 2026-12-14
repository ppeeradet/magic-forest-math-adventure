param(
  [Parameter(Mandatory)][ValidateRange(3,20)][int]$World,
  [Parameter(Mandatory)][string]$SheetPath
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$sourceDirectory = Join-Path $root 'planning/art/level-sheets'
$outputDirectory = Join-Path $root 'dist/assets/levels'
New-Item -ItemType Directory -Path $sourceDirectory -Force | Out-Null
$original = Join-Path $sourceDirectory ('world-{0:00}.png' -f $World)
if ((Resolve-Path -LiteralPath $SheetPath).Path -ne $original) {
  Copy-Item -LiteralPath $SheetPath -Destination $original
}

$sheet = [System.Drawing.Bitmap]::new($original)
try {
  if ($sheet.Width % 3 -or $sheet.Height % 2) {
    throw "World $World sheet cannot be divided into a 3-column by 2-row grid."
  }
  $cellWidth = [int]($sheet.Width / 3)
  $cellHeight = [int]($sheet.Height / 2)
  $size = 256
  $scale = [Math]::Min($size / $cellWidth, $size / $cellHeight)
  $width = [int]($cellWidth * $scale)
  $height = [int]($cellHeight * $scale)
  $destination = [System.Drawing.Rectangle]::new(
    [int](($size - $width) / 2), [int](($size - $height) / 2), $width, $height
  )
  for ($index = 0; $index -lt 5; $index++) {
    $level = ($World - 1) * 5 + $index + 1
    $column = $index % 3
    $row = [int][Math]::Floor($index / 3)
    $source = [System.Drawing.Rectangle]::new(
      ($column * $cellWidth), ($row * $cellHeight), $cellWidth, $cellHeight
    )
    $art = [System.Drawing.Bitmap]::new($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($art)
    try {
      $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $graphics.DrawImage($sheet, $destination, $source, [System.Drawing.GraphicsUnit]::Pixel)
      $target = Join-Path $outputDirectory "level-$level-illustration.png"
      $art.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $graphics.Dispose()
      $art.Dispose()
    }
  }
} finally {
  $sheet.Dispose()
}
