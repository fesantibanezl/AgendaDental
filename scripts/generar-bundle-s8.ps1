param([string]$Salida, [string]$Entregables, [switch]$OmitirCompilacion)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'SEMANA 8'
if (-not $Salida) { $Salida = Join-Path $baseTrabajo 'ARCHIVOS COMPLEMENTARIOS' }
if (-not $Entregables) { $Entregables = Join-Path $raiz 'entregas/semana-8' }
$carpeta = Join-Path $Salida 'bundle'
New-Item -ItemType Directory -Path $carpeta,$Entregables -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
Add-Type -AssemblyName System.Security
$almacen = Join-Path $raiz '.firma/agendadental-release.p12'
$credenciales = Join-Path $raiz '.firma/agendadental.credenciales.dpapi'
if (-not (Test-Path -LiteralPath $almacen) -or -not (Test-Path -LiteralPath $credenciales)) { throw 'Falta la clave release existente. No se generara otra identidad.' }
$compilacion = Get-Content -LiteralPath (Join-Path $Salida 'compilacion/resultado.json') -Raw | ConvertFrom-Json
$proyectoNativo = [IO.Path]::GetFullPath($compilacion.proyectoNativo)
if (-not $proyectoNativo.StartsWith($raiz + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase) -or -not $compilacion.recursosVerificados) { throw 'Falta una compilación nativa verificada dentro del proyecto.' }
$configPath = Join-Path $proyectoNativo 'app/src/main/assets/capacitor.config.json'
if (-not (Test-Path -LiteralPath $configPath)) { throw 'Primero ejecuta npm run android:release para sincronizar la version de produccion.' }
$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
if ($config.appId -ne 'cl.duoc.agendadental') { throw 'La identidad sincronizada no coincide con la entrega.' }
$registro = Join-Path $carpeta 'bundle-release.log'
"Inicio UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content -LiteralPath $registro -Encoding utf8
Push-Location $raiz
try {
    # Se reutilizan los recursos de produccion ya verificados del paso 5.
    if (-not $OmitirCompilacion) {
    Invoke-HerramientaS7 (Join-Path $proyectoNativo 'gradlew.bat') @('-p',$proyectoNativo,':app:bundleRelease','--no-daemon','--max-workers=2','--console=plain') $registro
    }
    $sinFirmar = Join-Path $proyectoNativo 'app/build/outputs/bundle/release/app-release.aab'
    if (-not (Test-Path -LiteralPath $sinFirmar)) { throw 'No se genero el App Bundle.' }
    $protegidos = [Convert]::FromBase64String([IO.File]::ReadAllText($credenciales).Trim())
    $secretos = [Security.Cryptography.ProtectedData]::Unprotect($protegidos,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
    try { $env:AGENDADENTAL_STORE_PASS = [Text.Encoding]::UTF8.GetString($secretos) }
    finally { [Array]::Clear($secretos,0,$secretos.Length) }
    $env:AGENDADENTAL_KEY_PASS = $env:AGENDADENTAL_STORE_PASS
    $firmado = Join-Path $Entregables 'AgendaDental-S8-v1.0.4-release.aab'
    $jarsigner = Join-Path $env:JAVA_HOME 'bin/jarsigner.exe'
    Invoke-HerramientaS7 $jarsigner @('-keystore',$almacen,'-storetype','PKCS12','-storepass:env','AGENDADENTAL_STORE_PASS','-keypass:env','AGENDADENTAL_KEY_PASS','-sigalg','SHA256withRSA','-digestalg','SHA-256','-signedjar',$firmado,$sinFirmar,'agendadental-release') $registro
    Invoke-HerramientaS7 $jarsigner @('-verify','-strict','-verbose:summary','-certs','-keystore',$almacen,'-storetype','PKCS12','-storepass:env','AGENDADENTAL_STORE_PASS',$firmado) $registro
    $certificado = Join-Path $carpeta 'certificado-bundle.pem'
    $certLines = & (Join-Path $env:JAVA_HOME 'bin/keytool.exe') -printcert -jarfile $firmado -rfc
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo extraer el certificado del bundle.' }
    $certText = ($certLines -join "`n")
    $pem = [regex]::Match($certText,'(?s)-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----').Value
    if (-not $pem) { throw 'No se encontro el certificado firmante.' }
    $pem | Set-Content -LiteralPath $certificado -Encoding ascii
    $expectedCert = [IO.File]::ReadAllText((Join-Path $Salida 'firma/certificado-publico.pem'))
    $limpiar = { param($texto) ([regex]::Replace($texto,'-----[^-]+-----|\s','')) }
    if ((& $limpiar $pem) -ne (& $limpiar $expectedCert)) { throw 'El certificado del AAB no coincide con el APK.' }
    $estado = [ordered]@{ fechaUTC=[DateTime]::UtcNow.ToString('o'); appBundle=$firmado; version='1.0.4'; versionCode=5; appId='cl.duoc.agendadental'; bytes=(Get-Item -LiteralPath $firmado).Length; sha256=(Get-Sha256S7 $firmado); compilacion='BUILD SUCCESSFUL'; firma='JAR VERIFICADA con jarsigner -strict'; algoritmo='SHA256withRSA / SHA-256'; alias='agendadental-release'; mismoCertificadoQueApk=$true; recursos='Produccion del paso 5; validacion adicional mediante bundletool' }
    $estado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $carpeta 'resultado.json') -Encoding utf8
    Write-Output "App Bundle firmado: $firmado"
} finally {
    Remove-Item Env:AGENDADENTAL_STORE_PASS -ErrorAction SilentlyContinue
    Remove-Item Env:AGENDADENTAL_KEY_PASS -ErrorAction SilentlyContinue
    Pop-Location
}
