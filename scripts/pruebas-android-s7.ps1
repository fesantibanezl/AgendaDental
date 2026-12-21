param(
    [string]$Avd = 'Medium_Phone_API_36.1',
    [int]$Puerto = 5560,
    [switch]$SoloCompilar,
    [switch]$OmitirCompilacion,
    [switch]$OmitirTareaGradle
)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7'
$salida = Join-Path $baseTrabajo 'complementarios/android'
$privada = Join-Path $raiz '.firma'
New-Item -ItemType Directory -Path $salida -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
$adb = Join-Path $env:ANDROID_HOME 'platform-tools/adb.exe'
$serial = "emulator-$Puerto"
$registro = Join-Path $salida 'compilacion-test.log'
$apkPrueba = Join-Path $salida 'AgendaDental-S7-pruebas-release.apk'
$procesoApi = $null
Add-Type -AssemblyName System.Security
Push-Location $raiz
try {
    if (-not $OmitirCompilacion) {
        if (-not $OmitirTareaGradle) {
            Invoke-HerramientaS7 (Join-Path $raiz 'android/gradlew.bat') @('-p','android',':app:assembleReleaseAndroidTest','-Ps7TestBuildType=release','--no-daemon','--max-workers=1','--console=plain') $registro
        }
        $sinFirmar = Join-Path $raiz 'android/app/build/outputs/apk/androidTest/release/app-release-androidTest.apk'
        if (-not (Test-Path -LiteralPath $sinFirmar)) { throw 'No se generó el APK de pruebas release.' }
        $protegidos = [Convert]::FromBase64String([IO.File]::ReadAllText((Join-Path $privada 'agendadental.credenciales.dpapi')).Trim())
        $secretos = [Security.Cryptography.ProtectedData]::Unprotect($protegidos,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
        try { $env:AGENDADENTAL_STORE_PASS = [Text.Encoding]::UTF8.GetString($secretos) }
        finally { [Array]::Clear($secretos,0,$secretos.Length) }
        $tools = Get-ChildItem -LiteralPath (Join-Path $env:ANDROID_HOME 'build-tools') -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
        $alineado = Join-Path $salida 'pruebas-alineadas.apk'
        Invoke-HerramientaS7 (Join-Path $tools.FullName 'zipalign.exe') @('-f','-P','16','4',$sinFirmar,$alineado) $registro
        Invoke-HerramientaS7 (Join-Path $tools.FullName 'apksigner.bat') @('sign','--ks',(Join-Path $privada 'agendadental-release.p12'),'--ks-key-alias','agendadental-release','--ks-pass','env:AGENDADENTAL_STORE_PASS','--key-pass','env:AGENDADENTAL_STORE_PASS','--out',$apkPrueba,$alineado) $registro
        Invoke-HerramientaS7 (Join-Path $tools.FullName 'apksigner.bat') @('verify','--verbose',$apkPrueba) $registro
    }
    if ($SoloCompilar) { Write-Output "APK de pruebas preparado: $apkPrueba"; return }
    $apk = Join-Path $baseTrabajo 'entregables/AgendaDental-S7-v1.0.3-release.apk'
    if (-not (Test-Path -LiteralPath $apk)) { throw 'Primero genera y firma el APK release actualizado.' }
    $servidorApi = Join-Path $PSScriptRoot 'servidor-android-prueba.cjs'
    $procesoApi = Start-Process -FilePath 'node.exe' -ArgumentList @(('"'+$servidorApi+'"')) -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $salida 'api-servidor.log') -RedirectStandardError (Join-Path $salida 'api-servidor-error.log')
    Start-Sleep -Seconds 2
    if ($procesoApi.HasExited) { throw 'No se pudo iniciar la API aislada en la IP LAN. No se detuvo ningún servidor existente.' }
    & $adb start-server
    $dispositivos = & $adb devices
    if (($dispositivos -join "`n") -notmatch [regex]::Escape($serial)) {
        $datosAvd = Join-Path $baseTrabajo "android-avd-$Avd-s7"
        New-Item -ItemType Directory -Path $datosAvd -Force | Out-Null
        # Copia los discos de un AVD ya preparado; el original se abre solo para lectura.
        $iniAvd = Join-Path $env:USERPROFILE ".android/avd/$Avd.ini"
        $rutaOriginal = (Get-Content -LiteralPath $iniAvd | Where-Object { $_ -match '^path=' } | Select-Object -First 1) -replace '^path=',''
        foreach ($nombreDisco in @('userdata-qemu.img','userdata-qemu.img.qcow2','encryptionkey.img','encryptionkey.img.qcow2','sdcard.img','sdcard.img.qcow2')) {
            $origenDisco = Join-Path $rutaOriginal $nombreDisco
            $destinoDisco = Join-Path $datosAvd $nombreDisco
            if ((Test-Path -LiteralPath $origenDisco) -and -not (Test-Path -LiteralPath $destinoDisco)) {
                Copy-Item -LiteralPath $origenDisco -Destination $destinoDisco
            }
        }
        $argsEmulador = @('-avd',$Avd,'-port',"$Puerto",'-datadir',('"'+$datosAvd+'"'),'-no-snapshot','-no-window','-no-audio','-no-boot-anim','-memory','2048','-cores','4','-camera-back','emulated','-camera-front','emulated','-gpu','auto')
        Start-Process -FilePath (Join-Path $env:ANDROID_HOME 'emulator/emulator.exe') -ArgumentList $argsEmulador -WindowStyle Hidden -RedirectStandardOutput (Join-Path $salida 'emulador.log') -RedirectStandardError (Join-Path $salida 'emulador-error.log') | Out-Null
    }
    $limite = [DateTime]::UtcNow.AddMinutes(10)
    do {
        Start-Sleep -Seconds 2
        # Antes de que ADB descubra el emulador, su salida de error es esperable.
        try {
            $ErrorActionPreference = 'Continue'
            $listo = & $adb -s $serial shell getprop sys.boot_completed 2>$null
        } finally { $ErrorActionPreference = 'Stop' }
        if ([DateTime]::UtcNow -gt $limite) { throw 'El emulador no terminó de arrancar. Revisa emulador-error.log.' }
    } until (($listo -join '').Trim() -eq '1')
    $rutaTrabajoPropia = [IO.Path]::GetFullPath($baseTrabajo).Replace('/','\').ToLowerInvariant()
    $instanciasPropias = @(Get-CimInstance Win32_Process | Where-Object {
        $_.Name -match '^(emulator|qemu-system-x86_64(-headless)?)\.exe$' -and
        $_.CommandLine -and $_.CommandLine.Replace('/','\').ToLowerInvariant().Contains($rutaTrabajoPropia) -and
        $_.CommandLine -match "-port\s+$Puerto\b"
    })
    if (-not $instanciasPropias.Count) { throw 'El puerto no corresponde a un emulador aislado de esta tarea. No se modificarán sus datos.' }
    $webview = & $adb -s $serial shell dumpsys webviewupdate
    $webview | Set-Content -LiteralPath (Join-Path $salida 'webview-version.txt') -Encoding utf8
    if (($webview -join "`n") -match 'Current WebView package.*?,\s*(\d+)\.') {
        if ([int]$Matches[1] -le 83) { throw 'El WebView del emulador está obsoleto. Actualízalo antes de ejecutar las pruebas de esta app.' }
    }
    & $adb -s $serial shell input keyevent 82
    & $adb -s $serial shell settings put secure show_ime_with_hard_keyboard 1
    & $adb -s $serial install -r $apk
    if ($LASTEXITCODE -ne 0) { throw 'No se instaló el APK release.' }
    & $adb -s $serial install -r $apkPrueba
    if ($LASTEXITCODE -ne 0) { throw 'No se instaló el APK de pruebas.' }
    # El datadir anterior es exclusivo de esta prueba; no contiene datos del teléfono del usuario.
    & $adb -s $serial shell pm clear cl.duoc.agendadental
    $aleatorio = New-Object byte[] 12
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($aleatorio) } finally { $rng.Dispose() }
    $claveQa = 'Qa1!' + ([BitConverter]::ToString($aleatorio)).Replace('-','').Substring(0,12)
    $inicio = [DateTime]::UtcNow.ToString('o')
    foreach ($fase in @('preparar','persistencia','ubicacion')) {
        $resultadoFase = Join-Path $salida "resultado-$fase.json"
        if (Test-Path -LiteralPath $resultadoFase) { Remove-Item -LiteralPath $resultadoFase }
        if ($fase -ne 'preparar') { & $adb -s $serial shell am force-stop cl.duoc.agendadental }
        $argumentosPrueba = @('-s',$serial,'shell','am','instrument','-w','-r','-e','class','cl.duoc.agendadental.Semana7InstrumentedTest','-e','fase',$fase,'-e','qaPassword',$claveQa,'cl.duoc.agendadental.test/androidx.test.runner.AndroidJUnitRunner')
        $stdout = Join-Path $salida "instrumentacion-$fase.log"
        $stderr = Join-Path $salida "instrumentacion-$fase-error.log"
        $proceso = Start-Process -FilePath $adb -ArgumentList $argumentosPrueba -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
        $limiteFase = [DateTime]::UtcNow.AddMinutes(4)
        do {
            if ($fase -eq 'ubicacion') { & $adb -s $serial emu geo fix -70.6506 -33.4372 | Out-Null }
            Start-Sleep -Seconds 2
            $proceso.Refresh()
            if ([DateTime]::UtcNow -gt $limiteFase) { throw "La fase $fase superó el tiempo máximo." }
        } until ($proceso.HasExited)
        & $adb -s $serial pull '/sdcard/Android/data/cl.duoc.agendadental/files/pruebas-s7/.' $salida
        if (-not (Test-Path -LiteralPath $resultadoFase)) { throw "La fase $fase no produjo resultado. Revisa $stdout." }
        $r = Get-Content -LiteralPath $resultadoFase -Raw -Encoding utf8 | ConvertFrom-Json
        if (-not $r.aprobado) { throw "Falló la fase ${fase}: $($r.error)" }
        Write-Output "Android $fase : APROBADO"
    }
    # Mide memoria con la app iniciada normalmente, fuera del proceso de instrumentación.
    & $adb -s $serial shell am force-stop cl.duoc.agendadental
    & $adb -s $serial shell am start -W -n cl.duoc.agendadental/.MainActivity | Set-Content -LiteralPath (Join-Path $salida 'inicio-normal-android.txt') -Encoding utf8
    Start-Sleep -Seconds 8
    & $adb -s $serial shell screencap -p /data/local/tmp/s7-inicio-normal.png
    & $adb -s $serial pull /data/local/tmp/s7-inicio-normal.png (Join-Path $salida '11-inicio-normal-android.png')
    & $adb -s $serial shell dumpsys meminfo cl.duoc.agendadental | Set-Content -LiteralPath (Join-Path $salida 'memoria.txt') -Encoding utf8
    & $adb -s $serial shell dumpsys gfxinfo cl.duoc.agendadental | Set-Content -LiteralPath (Join-Path $salida 'graficos.txt') -Encoding utf8
    & $adb -s $serial shell dumpsys package cl.duoc.agendadental | Set-Content -LiteralPath (Join-Path $salida 'paquete-instalado.txt') -Encoding utf8
    & $adb -s $serial logcat -d -s AndroidRuntime:E Capacitor:W | Set-Content -LiteralPath (Join-Path $salida 'errores-android.log') -Encoding utf8
    [ordered]@{inicioUTC=$inicio;finUTC=[DateTime]::UtcNow.ToString('o');serial=$serial;avd=$Avd;apkSha256=(Get-Sha256S7 $apk);tipo='release firmado, depurable=false';fases=@('preparar','persistencia','ubicacion');datos='Paciente ficticio, cámara emulada y coordenadas GPS sintéticas';resultado='APROBADO';limite='Mediciones de una ejecución en emulador; no representan todos los teléfonos ni un benchmark general'} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $salida 'resultado.json') -Encoding utf8
} finally {
    if ($procesoApi -and -not $procesoApi.HasExited) { Stop-Process -Id $procesoApi.Id }
    Remove-Item Env:AGENDADENTAL_STORE_PASS -ErrorAction SilentlyContinue
    Pop-Location
}
