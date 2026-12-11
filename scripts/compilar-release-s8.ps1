param([string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Salida) { $Salida = Join-Path (Split-Path -Parent $raiz) 'SEMANA 8/ARCHIVOS COMPLEMENTARIOS' }
$carpeta = Join-Path $Salida 'compilacion'
New-Item -ItemType Directory -Path $carpeta -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
$env:NG_BUILD_MAX_WORKERS = '2'
Push-Location $raiz
try {
    $registro = Join-Path $carpeta 'release.log'
    "Inicio UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content -LiteralPath $registro -Encoding utf8
    Invoke-HerramientaS7 'npm.cmd' @('run','build','--','--configuration=production') $registro
    $preparacion = & node.exe (Join-Path $PSScriptRoot 'preparar-android-s8.cjs') | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo preparar la copia nativa limpia.' }
    $env:AGENDADENTAL_ANDROID_DIR = $preparacion.directorioRelativo
    $sincronizacion = @(Invoke-HerramientaS7 'node.exe' @('node_modules/@capacitor/cli/bin/capacitor','sync','android') $registro)
    $sincronizacion | Write-Output
    if (($sincronizacion -join "`n") -match '\[error\]| - failed!') { throw 'Capacitor informó un error de sincronización.' }
    Invoke-HerramientaS7 'node.exe' @((Join-Path $PSScriptRoot 'verificar-recursos-s8.cjs'), $preparacion.directorio, (Join-Path $carpeta 'recursos-sincronizados.json')) $registro
    Invoke-HerramientaS7 (Join-Path $preparacion.directorio 'gradlew.bat') @('-p',$preparacion.directorio,':app:assembleRelease','--no-daemon','--max-workers=2','--console=plain') $registro
    $apk = Join-Path $preparacion.directorio 'app/build/outputs/apk/release/app-release-unsigned.apk'
    if (-not (Test-Path -LiteralPath $apk)) { throw 'No se generó el APK release sin firmar.' }
    $entregables = Join-Path $raiz 'entregas/semana-8'
    New-Item -ItemType Directory -Path $entregables -Force | Out-Null
    $copiaSinFirmar = Join-Path $entregables 'AgendaDental-S8-v1.0.4-unsigned.apk'
    Copy-Item -LiteralPath $apk -Destination $copiaSinFirmar -Force
    $estado = [ordered]@{ fechaUTC=[DateTime]::UtcNow.ToString('o'); tipo='release'; configuracionWeb='production'; proyectoNativo=$preparacion.directorio; recursosVerificados=$true; apkSinFirmar=$copiaSinFirmar; version='1.0.4'; versionCode=5; bytes=(Get-Item -LiteralPath $apk).Length; sha256=(Get-Sha256S7 $apk); resultado='BUILD SUCCESSFUL' }
    $estado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $carpeta 'resultado.json') -Encoding utf8
    Write-Output "APK release generado: $apk"
} finally { Remove-Item Env:AGENDADENTAL_ANDROID_DIR -ErrorAction SilentlyContinue; Pop-Location }
