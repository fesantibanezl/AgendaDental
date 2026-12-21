param([string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Salida) { $Salida = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7/complementarios' }
$carpeta = Join-Path $Salida 'compilacion'
New-Item -ItemType Directory -Path $carpeta -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
Push-Location $raiz
try {
    $registro = Join-Path $carpeta 'release.log'
    "Inicio UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content -LiteralPath $registro -Encoding utf8
    Invoke-HerramientaS7 'npm.cmd' @('run','build','--','--configuration=production') $registro
    Invoke-HerramientaS7 'node.exe' @('node_modules/@capacitor/cli/bin/capacitor','sync','android') $registro
    Invoke-HerramientaS7 (Join-Path $raiz 'android/gradlew.bat') @('-p','android','assembleRelease','--no-daemon','--max-workers=2','--console=plain') $registro
    $apk = Join-Path $raiz 'android/app/build/outputs/apk/release/app-release-unsigned.apk'
    if (-not (Test-Path -LiteralPath $apk)) { throw 'No se generó el APK release sin firmar.' }
    $estado = [ordered]@{ fechaUTC=[DateTime]::UtcNow.ToString('o'); tipo='release'; configuracionWeb='production'; apkSinFirmar=$apk; bytes=(Get-Item -LiteralPath $apk).Length; sha256=(Get-Sha256S7 $apk); resultado='BUILD SUCCESSFUL' }
    $estado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $carpeta 'resultado.json') -Encoding utf8
    Write-Output "APK release generado: $apk"
} finally { Pop-Location }
