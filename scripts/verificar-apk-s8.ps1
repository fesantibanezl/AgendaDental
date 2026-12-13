param([string]$Apk, [string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'SEMANA 8'
if (-not $Apk) { $Apk = Join-Path $raiz 'entregas/semana-8/AgendaDental-S8-v1.1.0-release.apk' }
if (-not $Salida) { $Salida = Join-Path $baseTrabajo 'ARCHIVOS COMPLEMENTARIOS/compilacion' }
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
if (($badging -join "`n") -notmatch "package: name='cl.duoc.agendadental' versionCode='7' versionName='1.1.0'") { throw 'La identidad o versión del APK no coincide.' }
if (($badging -join "`n") -notmatch "(?m)^sdkVersion:'24'" -or ($badging -join "`n") -notmatch "(?m)^targetSdkVersion:'36'") { throw 'Los SDK empaquetados no coinciden con config.xml.' }
$sinFirmar = Join-Path $raiz 'entregas/semana-8/AgendaDental-S8-v1.1.0-unsigned.apk'
$preferenciaAnterior = $ErrorActionPreference
try {
    $ErrorActionPreference = 'Continue'
    $firmaSinFirmar = & (Join-Path $buildTools.FullName 'apksigner.bat') verify --verbose $sinFirmar 2>&1
    $codigoSinFirmar = $LASTEXITCODE
} finally { $ErrorActionPreference = $preferenciaAnterior }
$firmaSinFirmar | ForEach-Object { "$_" } | Set-Content -LiteralPath (Join-Path $Salida 'apk-sin-firmar-verificacion.txt') -Encoding utf8
if ($codigoSinFirmar -ne 1 -or ($firmaSinFirmar -join "`n") -notmatch 'DOES NOT VERIFY|Missing META-INF/MANIFEST.MF|No signatures') { throw 'No se ha confirmado que el APK intermedio carezca de firma.' }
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
    if ($cap.android.webContentsDebuggingEnabled -ne $false) { throw 'WebView permite depuración en release.' }
    if ($cap.android.allowMixedContent -ne $false) { throw 'El APK permite contenido HTTP mixto.' }
    $configApi = Leer-Entrada 'assets/public/assets/config/api.json' | ConvertFrom-Json
    $uriApi = [Uri]$configApi.apiUrl
    if ($uriApi.Scheme -ne 'https' -or $uriApi.IsLoopback) { throw 'El APK no contiene una dirección HTTPS remota.' }
    $web = (Resolve-Path -LiteralPath (Join-Path $raiz 'www/semana-8')).Path
    $comparados = 0
    foreach ($archivoWeb in (Get-ChildItem -LiteralPath $web -File -Recurse)) {
        $relativo = $archivoWeb.FullName.Substring($web.Length + 1).Replace('\', '/')
        $entradaWeb = $zip.GetEntry('assets/public/' + $relativo)
        if (-not $entradaWeb) { throw "El APK no contiene el recurso web: $relativo" }
        $flujoWeb = $entradaWeb.Open()
        $shaWeb = [Security.Cryptography.SHA256]::Create()
        try { $hashWeb = ([BitConverter]::ToString($shaWeb.ComputeHash($flujoWeb))).Replace('-', '') }
        finally { $flujoWeb.Dispose(); $shaWeb.Dispose() }
        if ($hashWeb -ne (Get-Sha256S7 $archivoWeb.FullName)) { throw "El APK contiene otro contenido web: $relativo" }
        $comparados++
    }
    $index = Leer-Entrada 'assets/public/index.html'
    $scripts = $zip.Entries | Where-Object { $_.FullName -like 'assets/public/*.js' }
    $contieneApi = $false
    foreach ($script in $scripts) {
        $texto = Leer-Entrada $script.FullName
        if ($texto.Contains('http://192.168.1.87:3000')) { $contieneApi = $true }
        if ($texto.Contains('http://127.0.0.1:3177')) { throw 'Se empaquetó la API de las pruebas E2E.' }
        if ($texto.Contains('Turno2026!') -or $texto.Contains('Clinica2026!') -or $texto.Contains('ClaveUnit2026!') -or $texto.Contains('GestionUnit2026!')) { throw 'Se empaquetó una contraseña de demostración o de pruebas.' }
    }
    if ($contieneApi) { throw 'Se empaquetó la antigua API HTTP local.' }
    $prohibidos = @($zip.Entries | Where-Object { $_.FullName -match '\.(p12|jks|keystore|dpapi|spec\.ts|map)$' })
    if ($prohibidos.Count) { throw 'El APK incluye archivos privados o fuentes de pruebas.' }
    $resultado = [ordered]@{
        fechaUTC=[DateTime]::UtcNow.ToString('o'); apk=(Resolve-Path -LiteralPath $Apk).Path;
        appId=$cap.appId; nombre=$cap.appName; version='1.1.0'; versionCode=7;
        tipo='release'; minSdkVersion=24; targetSdkVersion=36; depurable=$depurable; apiLocalEmpaquetada=$false; apiHttps=$configApi.apiUrl;
        apkSinFirmarConservado=$true; apkSinFirmarSha256=(Get-Sha256S7 $sinFirmar); ausenciaFirmaIntermedioVerificada=$true;
        archivosWebComparados=$comparados; archivosWebDiferentes=0;
        servidorDesarrollo=$false; apiE2E=$false; archivosPrivadosOPruebas=$prohibidos.Count;
        iconoWebPropio=$index.Contains('assets/icon/agendadental.svg');
        webViewDebugging=$cap.android.webContentsDebuggingEnabled;
        sha256=(Get-Sha256S7 (Resolve-Path -LiteralPath $Apk).Path);
        ejecucionAndroid='No ejecutada en los pasos 1 a 6; corresponde al paso 7.';
        resultado='APROBADO'
    }
    $resultado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Salida 'apk-verificacion.json') -Encoding utf8
    Write-Output 'APK verificado: identidad, version, produccion, API, icono y ausencia de archivos privados.'
} finally { $zip.Dispose() }
