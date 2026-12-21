param([string]$Documento, [string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7'
if (-not $Documento) { $Documento = Join-Path $baseTrabajo 'entregables/Ficha_Play_Store_AgendaDental_S7.docx' }
if (-not $Salida) { $Salida = Join-Path $baseTrabajo 'complementarios/ficha-playstore/render' }
New-Item -ItemType Directory -Path $Salida -Force | Out-Null
$Documento = (Resolve-Path -LiteralPath $Documento).Path
$Salida = (Resolve-Path -LiteralPath $Salida).Path
$pdf = Join-Path $Salida 'Ficha_Play_Store_AgendaDental_S7.pdf'
$word = $null
$documentoWord = $null
try {
    $word = New-Object -ComObject Word.Application
    if ($word.Documents.Count -eq 0) { $word.Visible = $false }
    $word.DisplayAlerts = 0
    $documentoWord = $word.Documents.Open($Documento,$false,$true)
    $documentoWord.Repaginate()
    $paginas = $documentoWord.ComputeStatistics(2)
    $documentoWord.ExportAsFixedFormat($pdf,17)
} finally {
    if ($documentoWord) { $documentoWord.Close(0); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($documentoWord) }
    if ($word) { if ($word.Documents.Count -eq 0) { $word.Quit() }; [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word) }
}
& pdftoppm -scale-to 1650 -png -r 150 $pdf (Join-Path $Salida 'pagina')
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron renderizar las paginas.' }
[ordered]@{ fechaUTC=[DateTime]::UtcNow.ToString('o'); documento=$Documento; paginas=$paginas; motor='Word nativo oculto y Poppler; LibreOffice no disponible'; pdfInterno=$pdf } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Salida 'render.json') -Encoding utf8
Write-Output "Ficha renderizada: $paginas paginas."
