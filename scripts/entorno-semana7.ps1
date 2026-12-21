param(
    [string]$JdkPath,
    [string]$SdkPath
)
$ErrorActionPreference = 'Stop'
# Se aplica a la sesión actual al ejecutar: . ./scripts/entorno-semana7.ps1
# No modifica variables globales ni exige reinstalar herramientas.
if (-not $JdkPath) {
    $jdkCandidates = @($env:JAVA_HOME, "$env:ProgramFiles/Android/Android Studio/jbr")
    if (Test-Path -LiteralPath "$env:USERPROFILE/.jdks") {
        $jdkCandidates += Get-ChildItem -LiteralPath "$env:USERPROFILE/.jdks" -Directory | Sort-Object Name -Descending | ForEach-Object { $_.FullName }
    }
    $JdkPath = $jdkCandidates | Where-Object { $_ -and (Test-Path -LiteralPath "$_/bin/javac.exe") } | Select-Object -First 1
}
if (-not $SdkPath) {
    $sdkCandidates = @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, "$env:LOCALAPPDATA/Android/Sdk", "$env:USERPROFILE/AppData/Local/Android/Sdk")
    $SdkPath = $sdkCandidates | Where-Object { $_ -and (Test-Path -LiteralPath "$_/platform-tools/adb.exe") } | Select-Object -First 1
}
if (-not $JdkPath -or -not (Test-Path -LiteralPath "$JdkPath/bin/javac.exe")) { throw 'No se encontró el JDK. Indica -JdkPath.' }
if (-not $SdkPath -or -not (Test-Path -LiteralPath "$SdkPath/platform-tools/adb.exe")) { throw 'No se encontró el SDK. Indica -SdkPath.' }
$env:JAVA_HOME = (Resolve-Path -LiteralPath $JdkPath).Path
$env:ANDROID_HOME = (Resolve-Path -LiteralPath $SdkPath).Path
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$toolDirectories = @("$env:JAVA_HOME/bin", "$env:ANDROID_HOME/platform-tools")
$latestBuildTools = Get-ChildItem -LiteralPath "$env:ANDROID_HOME/build-tools" -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if ($latestBuildTools) { $toolDirectories += $latestBuildTools.FullName }
$env:Path = ($toolDirectories + $env:Path.Split(';') | Select-Object -Unique) -join ';'
Write-Output "JAVA_HOME=$env:JAVA_HOME"
Write-Output "ANDROID_HOME=$env:ANDROID_HOME"
Write-Output 'Gradle: usar android/gradlew.bat (wrapper del proyecto).'
