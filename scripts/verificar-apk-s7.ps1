param([string]$Apk, [string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7'
if (-not $Apk) { $Apk = Join-Path $baseTrabajo 'entregables/AgendaDental-S7-v1.0.3-release.apk' }
if (-not $Salida) { $Salida = Join-Path $baseTrabajo 'complementarios/compilacion' }
New-Item -ItemType Directory -Path $Salida -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
$buildTools = Get-ChildItem -LiteralPath (Join-Path $env:ANDROID_HOME 'build-tools') -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
$aapt = Join-Path $buildTools.FullName 'aapt.exe'
$badging = & $aapt dump badging $Apk
if ($LASTEXITCODE -ne 0) { throw 'No se pudo inspeccionar el APK.' }
$badging | Set-Content -LiteralPath (Join-Path $Salida 'apk-metadatos.txt') -Encoding utf8
$arbol = & $aapt dump xmltree $Apk 'AndroidManifest.xml'
if ($LASTEXITCODE -ne 0) { throw 'No se pudo leer el manifest empaquetado.' }
$arbol | Set-Content -LiteralPath (Join-Path $Salida 'apk-manifest.txt') -Encoding utf8
$manifestTexto = $arbol -join "`n"
$depurable = $manifestTexto -match 'android:debuggable[^\n]*0xffffffff'
if ($depurable) { throw 'El APK permite depuración.' }
if (($badging -join "`n") -notmatch "package: name='cl.duoc.agendadental' versionCode='4' versionName='1.0.3'") { throw 'La identidad o versión del APK no coincide.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Apk).Path)
function Leer-Entrada([string]$Nombre) {
    $entrada = $zip.GetEntry($Nombre)
    if (-not $entrada) { throw "No existe $Nombre en el APK." }
    $lector = New-Object IO.StreamReader($entrada.Open())
    try { return $lector.ReadToEnd() } finally { $lector.Dispose() }
}
try {
    $cap = Leer-Entrada 'assets/capacitor.config.json' | ConvertFrom-Json
    if ($cap.appId -ne 'cl.duoc.agendadental' -or $cap.appName -ne 'AgendaDental') { throw 'Capacitor no coincide con la identidad nativa.' }
    if ($cap.server.url) { throw 'Se empaquetó un servidor de desarrollo.' }
    $index = Leer-Entrada 'assets/public/index.html'
    $scripts = $zip.Entries | Where-Object { $_.FullName -like 'assets/public/*.js' }
    $contieneApi = $false
    foreach ($script in $scripts) {
        $texto = Leer-Entrada $script.FullName
        if ($texto.Contains('http://192.168.1.87:3000')) { $contieneApi = $true }
        if ($texto.Contains('http://127.0.0.1:3177')) { throw 'Se empaquetó la API de las pruebas E2E.' }
        if ($texto.Contains('Turno2026!') -or $texto.Contains('Clinica2026!') -or $texto.Contains('ClaveUnit2026!') -or $texto.Contains('GestionUnit2026!')) { throw 'Se empaquetó una contraseña de demostración o de pruebas.' }
    }
    if (-not $contieneApi) { throw 'No se encontró la API configurada para la evaluación.' }
    $prohibidos = @($zip.Entries | Where-Object { $_.FullName -match '\.(p12|jks|keystore|dpapi|spec\.ts|map)$' })
    if ($prohibidos.Count) { throw 'El APK incluye archivos privados o fuentes de pruebas.' }
    $resultado = [ordered]@{
        fechaUTC=[DateTime]::UtcNow.ToString('o'); apk=(Resolve-Path -LiteralPath $Apk).Path;
        appId=$cap.appId; nombre=$cap.appName; version='1.0.3'; versionCode=4;
        tipo='release'; depurable=$depurable; apiLocalEmpaquetada=$contieneApi;
        servidorDesarrollo=$false; apiE2E=$false; archivosPrivadosOPruebas=$prohibidos.Count;
        iconoWebPropio=$index.Contains('assets/icon/agendadental.svg');
        webViewDebugging=$cap.android.webContentsDebuggingEnabled;
        sha256=(Get-Sha256S7 (Resolve-Path -LiteralPath $Apk).Path);
        ejecucionAndroid='Se verifica por separado con scripts/pruebas-android-s7.ps1';
        resultado='APROBADO'
    }
    $resultado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Salida 'apk-verificacion.json') -Encoding utf8
    Write-Output 'APK verificado: identidad, version, produccion, API, icono y ausencia de archivos privados.'
} finally { $zip.Dispose() }
