param([string]$Salida)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Salida) { $Salida = Join-Path (Split-Path -Parent $raiz) 'SEMANA 8/ARCHIVOS COMPLEMENTARIOS/configuracion' }
New-Item -ItemType Directory -Path $Salida -Force | Out-Null
[xml]$xml = Get-Content -LiteralPath (Join-Path $raiz 'config.xml') -Raw -Encoding utf8
$widget = $xml.DocumentElement
$ns = [Xml.XmlNamespaceManager]::new($xml.NameTable)
$ns.AddNamespace('w', 'http://www.w3.org/ns/widgets')
$nombre = $widget.SelectSingleNode('w:name', $ns).InnerText
$autor = $widget.SelectSingleNode('w:author', $ns)
$id = $widget.GetAttribute('id')
$version = $widget.GetAttribute('version')
$codigo = [int]$widget.GetAttribute('android-versionCode')
$preferencias = @{}
foreach ($p in $widget.SelectNodes('w:preference', $ns)) { $preferencias[$p.name] = [int]$p.value }
$paquete = Get-Content -LiteralPath (Join-Path $raiz 'package.json') -Raw | ConvertFrom-Json
$codigoLock = @'
const fs=require('node:fs');
const p=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
process.stdout.write(JSON.stringify({version:p.version,raiz:p.packages[''].version}));
'@
$lock = $codigoLock | & node.exe - (Join-Path $raiz 'package-lock.json') | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw 'No se pudo leer package-lock.json.' }
$cap = Get-Content -LiteralPath (Join-Path $raiz 'capacitor.config.ts') -Raw
$gradle = Get-Content -LiteralPath (Join-Path $raiz 'android/app/build.gradle') -Raw
$sdk = Get-Content -LiteralPath (Join-Path $raiz 'android/variables.gradle') -Raw
[xml]$recursos = Get-Content -LiteralPath (Join-Path $raiz 'android/app/src/main/res/values/strings.xml') -Raw
$plataformas = Get-Content -LiteralPath (Join-Path $raiz 'src/app/configuracion/plataformas.ts') -Raw
$modulo = Get-Content -LiteralPath (Join-Path $raiz 'src/app/app.module.ts') -Raw
$paginaReserva = Get-Content -LiteralPath (Join-Path $raiz 'src/app/reservar-cita/reservar-cita.page.ts') -Raw -Encoding utf8
$revisionVisible = "$version $([char]0x00B7) revisi$([char]0x00F3)n $codigo"
if (-not $paginaReserva.Contains("revision = '$revisionVisible'")) { throw 'La revision visible no coincide con config.xml.' }
if ($id -notmatch '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$') { throw 'ID de distribución inválido.' }
if ($version -notmatch '^\d+\.\d+\.\d+$' -or $codigo -le 0) { throw 'Versión inválida.' }
if ($autor.email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$' -or -not $autor.InnerText) { throw 'Falta autor o correo válido.' }
if ($paquete.version -ne $version -or $lock.version -ne $version -or $lock.raiz -ne $version) { throw 'Versiones de npm y XML diferentes.' }
if ($cap -notmatch ('appId:\s*' + [regex]::Escape("'$id'")) -or $cap -notmatch ('appName:\s*' + [regex]::Escape("'$nombre'"))) { throw 'Identidad de Capacitor diferente del XML.' }
foreach ($campo in @('id', 'version', 'android-versionCode')) {
    if (-not $gradle.Contains("distribucionXml.getAttribute('$campo')")) { throw "Gradle no consume $campo desde config.xml." }
}
foreach ($campo in @('minSdkVersion', 'targetSdkVersion')) {
    if (-not $gradle.Contains("preferenciasDistribucion['android-$campo']")) { throw "Gradle no consume $campo desde config.xml." }
}
foreach ($campo in @('minSdkVersion', 'targetSdkVersion', 'compileSdkVersion')) {
    $valor = $preferencias["android-$campo"]
    if (-not $valor -or $sdk -notmatch ("(?m)^\s*" + $campo + "\s*=\s*" + $valor + '\s*$')) { throw "SDK diferente o ausente: $campo." }
}
if ($preferencias['android-minSdkVersion'] -gt $preferencias['android-targetSdkVersion']) { throw 'minSdkVersion supera targetSdkVersion.' }
$nombreAndroid = ($recursos.resources.string | Where-Object name -EQ 'app_name').'#text'
if ($nombreAndroid -ne $nombre) { throw 'El nombre Android no coincide con el XML.' }
foreach ($plataforma in @('ios', 'android', 'mobileweb')) {
    if ($plataformas -notmatch ("(?m)^\s*" + $plataforma + ':')) { throw "Falta configuración Ionic: $plataforma." }
}
if (-not $modulo.Contains('IonicModule.forRoot(configuracionPorPlataforma())')) { throw 'AppModule no aplica la configuración de plataforma.' }
$resultado = [ordered]@{
    fechaUTC = [DateTime]::UtcNow.ToString('o'); resultado = 'APROBADO'
    appId = $id; nombre = $nombre; version = $version; versionCode = $codigo
    autor = $autor.InnerText; correo = $autor.email
    minSdkVersion = $preferencias['android-minSdkVersion']; targetSdkVersion = $preferencias['android-targetSdkVersion']; compileSdkVersion = $preferencias['android-compileSdkVersion']
    configXmlConsumidoPorGradle = $true; configuracionIonic = @('ios','android','mobileweb')
    revisionVisible = $revisionVisible; revisionVisibleVerificada = $true
    moduloPrincipalConfigurado = $true; compilacionIOS = $false
    alcance = 'Distribución académica Android. iOS y mobileweb: configuración, sin binario iOS. Backend autenticado con HTTPS; despliegue y URL requeridos para release.'
}
$resultado | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $Salida 'distribucion-verificada.json') -Encoding utf8
Write-Output "Distribución verificada: $id, $version ($codigo), SDK $($preferencias['android-minSdkVersion'])/$($preferencias['android-targetSdkVersion'])."
