param([string]$Serial='127.0.0.1:5563')
$ErrorActionPreference='Stop'
$raiz=Split-Path -Parent $PSScriptRoot
$salida=Join-Path (Split-Path -Parent $raiz) 'SEMANA 8/ARCHIVOS COMPLEMENTARIOS/android'
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
$env:ADB_SERVER_SOCKET='tcp:127.0.0.1:5038'
$adb=Join-Path $env:ANDROID_HOME 'platform-tools/adb.exe'
$propio=Get-Content -LiteralPath (Join-Path $salida 'emulador-propio.json') -Raw|ConvertFrom-Json
$procesos=@(Get-CimInstance Win32_Process|Where-Object {$_.Name -match '^qemu-system' -and $_.CommandLine -and $_.CommandLine.Contains($propio.datos) -and $_.CommandLine -match '-port\s+5562\b'})
if(-not $procesos.Count -or $Serial -ne '127.0.0.1:5563'){throw 'Solo se permite probar y limpiar el emulador aislado de esta tarea.'}
$compilacion=Get-Content -LiteralPath (Join-Path $salida '../compilacion/resultado.json') -Raw|ConvertFrom-Json
$nativo=$compilacion.proyectoNativo
Copy-Item -LiteralPath (Join-Path $raiz 'android/app/src/androidTest/java/cl/duoc/agendadental/Semana8InstrumentedTest.java') -Destination (Join-Path $nativo 'app/src/androidTest/java/cl/duoc/agendadental/Semana8InstrumentedTest.java') -Force
$registro=Join-Path $salida 'compilacion-test.log'
$inicio=[DateTime]::UtcNow.ToString('o')
Add-Type -AssemblyName System.Security
try{
 Invoke-HerramientaS7 (Join-Path $nativo 'gradlew.bat') @('-p',$nativo,':app:assembleReleaseAndroidTest','-Ps7TestBuildType=release','--no-daemon','--max-workers=2','--console=plain') $registro
 $cred=Join-Path $raiz '.firma/agendadental.credenciales.dpapi'
 $secreto=[Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String([IO.File]::ReadAllText($cred).Trim()),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
 try{$env:AGENDADENTAL_STORE_PASS=[Text.Encoding]::UTF8.GetString($secreto)}finally{[Array]::Clear($secreto,0,$secreto.Length)}
 $tools=Get-ChildItem -LiteralPath (Join-Path $env:ANDROID_HOME 'build-tools') -Directory|Sort-Object {[version]$_.Name} -Descending|Select-Object -First 1
 $test=Join-Path $salida 'AgendaDental-S8-instrumentacion.apk'
 $alineado=Join-Path $salida 'instrumentacion-alineada.apk'
 Invoke-HerramientaS7 (Join-Path $tools.FullName 'zipalign.exe') @('-f','-P','16','4',(Join-Path $nativo 'app/build/outputs/apk/androidTest/release/app-release-androidTest.apk'),$alineado) $registro
 Invoke-HerramientaS7 (Join-Path $tools.FullName 'apksigner.bat') @('sign','--ks',(Join-Path $raiz '.firma/agendadental-release.p12'),'--ks-key-alias','agendadental-release','--ks-pass','env:AGENDADENTAL_STORE_PASS','--out',$test,$alineado) $registro
 $apk=Join-Path $raiz 'entregas/semana-8/AgendaDental-S8-v1.0.4-release.apk'
 & $adb -s $Serial shell input keyevent 82
 & $adb -s $Serial shell settings put secure show_ime_with_hard_keyboard 1
 & $adb -s $Serial install -r $apk
 if($LASTEXITCODE -ne 0){throw 'Falló la instalación del APK release.'}
 & $adb -s $Serial install -r $test
 if($LASTEXITCODE -ne 0){throw 'Falló la instalación de instrumentación.'}
 & $adb -s $Serial shell pm clear cl.duoc.agendadental
 if($LASTEXITCODE -ne 0){throw 'No se pudo preparar la app en el emulador propio.'}
 $qaPassword='Qa1!'+[Guid]::NewGuid().ToString('N').Substring(0,12)
 foreach($fase in @('preparar','persistencia')){
  if($fase -eq 'persistencia'){& $adb -s $Serial shell am force-stop cl.duoc.agendadental}
  Invoke-HerramientaS7 $adb @('-s',$Serial,'shell','am','instrument','-w','-r','-e','class','cl.duoc.agendadental.Semana8InstrumentedTest','-e','fase',$fase,'-e','qaPassword',$qaPassword,'cl.duoc.agendadental.test/androidx.test.runner.AndroidJUnitRunner') (Join-Path $salida "instrumentacion-$fase.log")
  & $adb -s $Serial pull '/sdcard/Android/data/cl.duoc.agendadental/files/pruebas-s8/.' $salida
  $r=Get-Content -LiteralPath (Join-Path $salida "resultado-$fase.json") -Raw -Encoding utf8|ConvertFrom-Json
  if(-not $r.aprobado){throw "Falló Android ${fase}: $($r.error)"}
 }
 $webview=& $adb -s $Serial shell dumpsys webviewupdate
 $webview|Set-Content -LiteralPath (Join-Path $salida 'webview.txt') -Encoding utf8
 & $adb -s $Serial shell dumpsys package cl.duoc.agendadental|Set-Content -LiteralPath (Join-Path $salida 'paquete-instalado.txt') -Encoding utf8
 [ordered]@{inicioUTC=$inicio;finUTC=[DateTime]::UtcNow.ToString('o');serial=$Serial;apkSha256=(Get-Sha256S7 $apk);version='1.0.4';versionCode=5;resultado='APROBADO';fases=@('registro, teclado, reserva y SQLite','persistencia tras force-stop y reingreso');camaraProbada=$false;ubicacionProbada=$false;apiPerfilProbada=$false;telefonoFisico='Pendiente de confirmación del usuario';alcance='Instrumentación sobre el APK release firmado del entregable, en un emulador aislado.'}|ConvertTo-Json -Depth 5|Set-Content -LiteralPath (Join-Path $salida 'resultado-s8.json') -Encoding utf8
}finally{Remove-Item Env:AGENDADENTAL_STORE_PASS -ErrorAction SilentlyContinue}
