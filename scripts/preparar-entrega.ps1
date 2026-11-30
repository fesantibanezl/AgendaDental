param([Parameter(Mandatory=$true)][string]$Destino)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$raiz = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$salida = [System.IO.Path]::GetFullPath($Destino)
if ($salida.StartsWith($raiz + [System.IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'La entrega debe generarse fuera del árbol del proyecto.'
}
$apkAgenda = Join-Path $raiz 'android/app/build/outputs/apk/debug/app-debug.apk'
$apkPosts = Join-Path $raiz 'proyectos/PublicacionesApi/android/app/build/outputs/apk/debug/app-debug.apk'
foreach ($apk in @($apkAgenda, $apkPosts)) {
    if (-not (Test-Path -LiteralPath $apk -PathType Leaf)) { throw ('Falta el APK: ' + $apk) }
}
New-Item -ItemType Directory -Force -Path $salida | Out-Null
$zip = Join-Path $salida 'E2_FELIPE_SANTIBANEZ_S5.zip'
$omitidas = @('node_modules','e2e','.git','.angular','.gradle','.kotlin','.idea','.vscode','.ionic-local',
    'www','dist','out-tsc','build','coverage','tmp','.history','.nx')
function ArchivosFuente([string]$carpeta) {
    foreach ($elemento in Get-ChildItem -LiteralPath $carpeta -Force) {
        if ($elemento.Attributes -band [System.IO.FileAttributes]::ReparsePoint) { continue }
        if ($elemento.PSIsContainer) {
            if ($elemento.FullName -match '[\\/]android[\\/]app[\\/]src[\\/]main[\\/]assets[\\/]public$') { continue }
            if ($elemento.Name -eq 'evidencias') {
                $actuales = Join-Path $elemento.FullName 'semana-5'
                if (Test-Path -LiteralPath $actuales) { ArchivosFuente $actuales }
                continue
            }
            if ($omitidas -notcontains $elemento.Name) { ArchivosFuente $elemento.FullName }
        } elseif ($elemento.Name -notin @('local.properties','google-services.json','capacitor.config.json','capacitor.plugins.json','.DS_Store','Thumbs.db') -and
                  $elemento.Extension -notin @('.log','.hprof','.apk','.aab','.zip','.jks','.keystore')) {
            if ($elemento.FullName -match '[\\/]src[\\/]assets[\\/]config[\\/]google-maps\.json$') { continue }
            # La Demo Key de prototipado se distribuye con la app para reproducir
            # el mapa; permanece excluida del historial Git y no habilita cobros.
            $elemento
        }
    }
}
$flujo = [System.IO.File]::Open($zip, [System.IO.FileMode]::Create)
$archivo = [System.IO.Compression.ZipArchive]::new($flujo, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($fuente in ArchivosFuente $raiz) {
        $relativa = [System.IO.Path]::GetRelativePath($raiz, $fuente.FullName).Replace([char]92,[char]47)
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archivo, $fuente.FullName,
            ('AgendaDental/' + $relativa), [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally { $archivo.Dispose(); $flujo.Dispose() }
$lectura = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
    $nombres = @($lectura.Entries | ForEach-Object FullName)
    if ($nombres | Where-Object { $_ -match '(^|/)(node_modules|e2e|\.git|www|build|\.gradle|\.angular)/' }) {
        throw 'El ZIP contiene carpetas excluidas.'
    }
    foreach ($obligatorio in @('AgendaDental/package.json','AgendaDental/package-lock.json','AgendaDental/README.md',
        'AgendaDental/api/db.json','AgendaDental/config/google-maps.local.json','AgendaDental/android/gradlew.bat',
        'AgendaDental/proyectos/PublicacionesApi/package.json','AgendaDental/proyectos/PublicacionesApi/android/gradlew.bat')) {
        if ($nombres -notcontains $obligatorio) { throw ('Falta un archivo del proyecto: ' + $obligatorio) }
    }
    Write-Output ('ZIP comprobado: ' + $nombres.Count + ' archivos fuente; sin node_modules ni e2e.')
} finally { $lectura.Dispose() }
Copy-Item -LiteralPath $apkAgenda -Destination (Join-Path $salida 'AgendaDental-S5-debug.apk')
Copy-Item -LiteralPath $apkPosts -Destination (Join-Path $salida 'Publicaciones-S5-debug.apk')
Get-ChildItem -LiteralPath $salida -File | Select-Object Name,Length
