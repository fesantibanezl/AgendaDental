$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$raiz = Split-Path -Parent $PSScriptRoot
$diente = New-Object System.Drawing.Drawing2D.GraphicsPath
$diente.AddBezier(54,30,42,23,32,30,33,43)
$diente.AddBezier(33,43,34,54,39,75,45,78)
$diente.AddBezier(45,78,51,81,48,59,54,59)
$diente.AddBezier(54,59,60,59,57,81,63,78)
$diente.AddBezier(63,78,69,75,74,54,75,43)
$diente.AddBezier(75,43,76,30,66,23,54,30)
$diente.CloseFigure()
$color = [System.Drawing.ColorTranslator]::FromHtml('#08756c')
function Exportar-Icono([int]$Tamano, [string]$Destino, [bool]$Redondo = $false) {
    $imagen = New-Object System.Drawing.Bitmap($Tamano,$Tamano)
    $lienzo = [System.Drawing.Graphics]::FromImage($imagen)
    $fondo = New-Object System.Drawing.SolidBrush($color)
    try {
        $lienzo.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $lienzo.Clear([System.Drawing.Color]::Transparent)
        $lienzo.ScaleTransform(($Tamano / 108.0),($Tamano / 108.0))
        if ($Redondo) { $lienzo.FillEllipse($fondo,0,0,108,108) }
        else { $lienzo.FillRectangle($fondo,0,0,108,108) }
        $lienzo.FillPath([System.Drawing.Brushes]::White,$diente)
        $imagen.Save($Destino,[System.Drawing.Imaging.ImageFormat]::Png)
    } finally { $fondo.Dispose(); $lienzo.Dispose(); $imagen.Dispose() }
}
try {
    $densidades = @{ mdpi=48; hdpi=72; xhdpi=96; xxhdpi=144; xxxhdpi=192 }
    foreach ($densidad in $densidades.Keys) {
        $carpeta = Join-Path $raiz "android/app/src/main/res/mipmap-$densidad"
        Exportar-Icono $densidades[$densidad] (Join-Path $carpeta 'ic_launcher.png')
        Exportar-Icono $densidades[$densidad] (Join-Path $carpeta 'ic_launcher_round.png') $true
    }
    Exportar-Icono 180 (Join-Path $raiz 'src/assets/icon/apple-touch-icon.png')
    Exportar-Icono 64 (Join-Path $raiz 'src/assets/icon/favicon.png')
    Write-Output 'Iconos AgendaDental generados para Android, iOS web y mobileweb.'
} finally { $diente.Dispose() }
