param([string]$Destino)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Destino) { $Destino = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7/entregables/Recursos_Play_Store_AgendaDental_S7' }
New-Item -ItemType Directory -Path $Destino -Force | Out-Null
$diente = New-Object Drawing.Drawing2D.GraphicsPath
$diente.AddBezier(54,30,42,23,32,30,33,43)
$diente.AddBezier(33,43,34,54,39,75,45,78)
$diente.AddBezier(45,78,51,81,48,59,54,59)
$diente.AddBezier(54,59,60,59,57,81,63,78)
$diente.AddBezier(63,78,69,75,74,54,75,43)
$diente.AddBezier(75,43,76,30,66,23,54,30)
$diente.CloseFigure()
$verde = [Drawing.ColorTranslator]::FromHtml('#08756c')
try {
    $icono = New-Object Drawing.Bitmap(512,512,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [Drawing.Graphics]::FromImage($icono)
    try {
        $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $g.Clear($verde)
        $g.ScaleTransform((512/108.0),(512/108.0))
        $g.FillPath([Drawing.Brushes]::White,$diente)
        $icono.Save((Join-Path $Destino 'icono-512.png'),[Drawing.Imaging.ImageFormat]::Png)
    } finally { $g.Dispose(); $icono.Dispose() }

    $grafico = New-Object Drawing.Bitmap(1024,500,[Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [Drawing.Graphics]::FromImage($grafico)
    $blanco = [Drawing.Brushes]::White
    $claro = New-Object Drawing.SolidBrush([Drawing.ColorTranslator]::FromHtml('#cce9e5'))
    $oscuro = New-Object Drawing.SolidBrush([Drawing.ColorTranslator]::FromHtml('#075f58'))
    $titulo = New-Object Drawing.Font('Segoe UI',48,[Drawing.FontStyle]::Bold,[Drawing.GraphicsUnit]::Pixel)
    $subtitulo = New-Object Drawing.Font('Segoe UI',30,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
    $etiqueta = New-Object Drawing.Font('Segoe UI',20,[Drawing.FontStyle]::Regular,[Drawing.GraphicsUnit]::Pixel)
    $borde = New-Object Drawing.Pen($verde,5)
    try {
        $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $g.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
        $g.Clear($verde)
        $g.FillEllipse($oscuro,655,-85,480,650)
        $g.DrawString('AgendaDental',$titulo,$blanco,70,136)
        $g.DrawString('Tus citas, en orden.',$subtitulo,$blanco,73,216)
        $g.DrawString('Demostración académica',$etiqueta,$claro,75,292)
        # Calendario geometrico como extension del icono, sin duplicar su marca.
        $g.FillRectangle($blanco,748,158,180,174)
        $g.FillRectangle($claro,748,158,180,42)
        $g.DrawLine($borde,790,144,790,175)
        $g.DrawLine($borde,885,144,885,175)
        foreach($x in @(778,830,882)) { foreach($y in @(224,268)) { $g.FillRectangle($oscuro,$x,$y,20,20) } }
        $grafico.Save((Join-Path $Destino 'grafico-destacado-1024x500.png'),[Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $g.Dispose(); $grafico.Dispose(); $claro.Dispose(); $oscuro.Dispose();
        $titulo.Dispose(); $subtitulo.Dispose(); $etiqueta.Dispose(); $borde.Dispose()
    }
    Write-Output "Icono 512x512 y grafico 1024x500 generados en $Destino"
} finally { $diente.Dispose() }
