function Invoke-HerramientaS7 {
    param([string]$Archivo, [string[]]$Argumentos, [string]$Registro)
    $preferenciaAnterior = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & $Archivo @Argumentos 2>&1 | ForEach-Object {
            $linea = "$_"
            Add-Content -LiteralPath $Registro -Value $linea -Encoding utf8
            Write-Output $linea
        }
        $resultado = $LASTEXITCODE
    } finally { $ErrorActionPreference = $preferenciaAnterior }
    if ($resultado -ne 0) { throw "Falló $Archivo (código $resultado). Revisa $Registro" }
}

function Get-Sha256S7([string]$Ruta) {
    $flujo = [IO.File]::OpenRead($Ruta)
    $algoritmo = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($algoritmo.ComputeHash($flujo))).Replace('-','') }
    finally { $flujo.Dispose(); $algoritmo.Dispose() }
}
