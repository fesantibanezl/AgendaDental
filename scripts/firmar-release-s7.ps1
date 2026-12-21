param([string]$Salida, [string]$Entregables)
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$baseTrabajo = Join-Path (Split-Path -Parent $raiz) 'tmp/semana-7'
if (-not $Salida) { $Salida = Join-Path $baseTrabajo 'complementarios' }
if (-not $Entregables) { $Entregables = Join-Path $baseTrabajo 'entregables' }
$carpeta = Join-Path $Salida 'firma'
$privada = Join-Path $raiz '.firma'
$temporales = Join-Path $raiz 'tmp/firma-s7'
New-Item -ItemType Directory -Path $carpeta,$privada,$temporales,$Entregables -Force | Out-Null
. (Join-Path $PSScriptRoot 'entorno-semana7.ps1')
. (Join-Path $PSScriptRoot 'herramientas-s7.ps1')
Add-Type -AssemblyName System.Security
$almacen = Join-Path $privada 'agendadental-release.p12'
$credenciales = Join-Path $privada 'agendadental.credenciales.dpapi'
$registro = Join-Path $carpeta 'firma.log'
$alias = 'agendadental-release'
$apk = Join-Path $raiz 'android/app/build/outputs/apk/release/app-release-unsigned.apk'
if (-not (Test-Path -LiteralPath $apk)) { throw 'Primero ejecuta npm run android:release.' }
if ((Test-Path -LiteralPath $almacen) -ne (Test-Path -LiteralPath $credenciales)) { throw 'Respaldo de firma incompleto. No se reemplazará la clave existente.' }
"Inicio UTC: $([DateTime]::UtcNow.ToString('o'))" | Set-Content -LiteralPath $registro -Encoding utf8
try {
    if (-not (Test-Path -LiteralPath $almacen)) {
        $aleatorio = New-Object byte[] 32
        $generador = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $generador.GetBytes($aleatorio) } finally { $generador.Dispose() }
        $env:AGENDADENTAL_STORE_PASS = ([BitConverter]::ToString($aleatorio)).Replace('-','')
        $env:AGENDADENTAL_KEY_PASS = $env:AGENDADENTAL_STORE_PASS
        $bytesSecreto = [Text.Encoding]::UTF8.GetBytes($env:AGENDADENTAL_STORE_PASS)
        try {
            $bytesProtegidos = [Security.Cryptography.ProtectedData]::Protect($bytesSecreto,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
            $protegido = [Convert]::ToBase64String($bytesProtegidos)
        } finally { [Array]::Clear($bytesSecreto,0,$bytesSecreto.Length) }
        # DPAPI protege la contraseña con la cuenta Windows actual; nunca se imprime.
        $protegido | Set-Content -LiteralPath $credenciales -Encoding ascii
        Invoke-HerramientaS7 (Join-Path $env:JAVA_HOME 'bin/keytool.exe') @('-genkeypair','-noprompt','-keystore',$almacen,'-storetype','PKCS12','-alias',$alias,'-keyalg','RSA','-keysize','3072','-sigalg','SHA256withRSA','-validity','10000','-dname','CN=AgendaDental, OU=PGY4221, O=Proyecto Academico, C=CL','-storepass:env','AGENDADENTAL_STORE_PASS','-keypass:env','AGENDADENTAL_KEY_PASS') $registro
    } else {
        $bytesProtegidos = [Convert]::FromBase64String([IO.File]::ReadAllText($credenciales).Trim())
        $bytesSecreto = [Security.Cryptography.ProtectedData]::Unprotect($bytesProtegidos,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
        try { $env:AGENDADENTAL_STORE_PASS = [Text.Encoding]::UTF8.GetString($bytesSecreto) }
        finally { [Array]::Clear($bytesSecreto,0,$bytesSecreto.Length) }
        $env:AGENDADENTAL_KEY_PASS = $env:AGENDADENTAL_STORE_PASS
    }
    $buildTools = Get-ChildItem -LiteralPath (Join-Path $env:ANDROID_HOME 'build-tools') -Directory | Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
    $zipalign = Join-Path $buildTools.FullName 'zipalign.exe'
    $apksigner = Join-Path $buildTools.FullName 'apksigner.bat'
    $alineado = Join-Path $temporales 'agendadental-alineado.apk'
    $firmado = Join-Path $Entregables 'AgendaDental-S7-v1.0.3-release.apk'
    Invoke-HerramientaS7 $zipalign @('-P','16','-f','4',$apk,$alineado) $registro
    Invoke-HerramientaS7 $apksigner @('sign','--ks',$almacen,'--ks-key-alias',$alias,'--ks-pass','env:AGENDADENTAL_STORE_PASS','--key-pass','env:AGENDADENTAL_KEY_PASS','--v1-signing-enabled','true','--v2-signing-enabled','true','--v3-signing-enabled','true','--v4-signing-enabled','false','--out',$firmado,$alineado) $registro
    $verificacionFirma = @(Invoke-HerramientaS7 $apksigner @('verify','--verbose','--print-certs',$firmado) $registro)
    $verificacionFirma | Write-Output
    $esquemas = @($verificacionFirma | ForEach-Object {
        if ($_ -match '^Verified using (v[\d.]+) scheme[^:]*:\s*true$') { $Matches[1] }
    })
    Invoke-HerramientaS7 $zipalign @('-c','-P','16','4',$firmado) $registro
    Invoke-HerramientaS7 (Join-Path $env:JAVA_HOME 'bin/keytool.exe') @('-exportcert','-rfc','-keystore',$almacen,'-alias',$alias,'-storepass:env','AGENDADENTAL_STORE_PASS','-file',(Join-Path $carpeta 'certificado-publico.pem')) $registro
    $estado = [ordered]@{ fechaUTC=[DateTime]::UtcNow.ToString('o'); apk=$firmado; bytes=(Get-Item -LiteralPath $firmado).Length; sha256=(Get-Sha256S7 $firmado); alias=$alias; algoritmo='RSA 3072 / SHA256withRSA'; validezDias=10000; esquemasVerificados=$esquemas; alineacion='16 KiB para bibliotecas nativas, 4 bytes para otros datos'; firma='VERIFICADA'; clavePrivada=$almacen; credenciales='Protegidas por DPAPI; solo la cuenta Windows que las creó puede descifrarlas'; certificadoPublico='certificado-publico.pem' }
    $estado | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $carpeta 'resultado.json') -Encoding utf8
    Write-Output "APK firmado y verificado: $firmado"
} finally {
    Remove-Item Env:AGENDADENTAL_STORE_PASS -ErrorAction SilentlyContinue
    Remove-Item Env:AGENDADENTAL_KEY_PASS -ErrorAction SilentlyContinue
}
