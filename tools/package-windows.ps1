param(
    [string] $Node = (Get-Command node.exe -ErrorAction Stop).Source,
    [string] $RuntimeLicense,
    [string] $Destination
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (!$Destination) { $Destination = Join-Path $root 'dist/MOBIUS-Windows-x64.zip' }
$Destination = [IO.Path]::GetFullPath($Destination)
$version = (& $Node -p 'process.version').Trim()
if ((& $Node -p 'process.platform + "/" + process.arch') -ne 'win32/x64') {
    throw 'O pacote requer um executável Node.js Windows x64.'
}
& $Node -e "require('node:sqlite').DatabaseSync"
if ($LASTEXITCODE) { throw 'O runtime precisa oferecer node:sqlite.' }
$stage = Join-Path $root ('.work/package-' + [guid]::NewGuid().ToString('N'))
$app = Join-Path $stage 'MOBIUS'
$runtime = Join-Path $app 'runtime'
[IO.Directory]::CreateDirectory($runtime) | Out-Null
foreach ($name in @('web','server','tests','tools','server.mjs','iniciar.cmd','package.json','README.md','LICENCAS.md','LICENSE')) {
    Copy-Item -LiteralPath (Join-Path $root $name) -Destination $app -Recurse
}
foreach ($name in @('package-lock.json','vendor')) {
    if (Test-Path -LiteralPath (Join-Path $root $name)) {
        Copy-Item -LiteralPath (Join-Path $root $name) -Destination $app -Recurse
    }
}
# Instala somente a árvore de produção fixada pelo lockfile no pacote.
$manifest = Get-Content -Raw -LiteralPath (Join-Path $app 'package.json') | ConvertFrom-Json
if ($manifest.dependencies -and $manifest.dependencies.PSObject.Properties.Count -ne 0) {
    Push-Location $app
    try {
        npm.cmd ci --omit=dev --no-audit --no-fund --prefer-offline
        if ($LASTEXITCODE) { throw 'Falha ao preparar dependências de produção.' }
    } finally { Pop-Location }
}
Copy-Item -LiteralPath $Node -Destination (Join-Path $runtime 'node.exe')
if ($RuntimeLicense) {
    Copy-Item -LiteralPath $RuntimeLicense -Destination (Join-Path $runtime 'LICENSE.txt')
} else {
    Invoke-WebRequest "https://raw.githubusercontent.com/nodejs/node/$version/LICENSE" -OutFile (Join-Path $runtime 'LICENSE.txt')
}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Destination)) | Out-Null
$tempZip = "$Destination.$([guid]::NewGuid().ToString('N')).tmp"
[IO.Compression.ZipFile]::CreateFromDirectory($stage, $tempZip, [IO.Compression.CompressionLevel]::Optimal, $false)
Move-Item -LiteralPath $tempZip -Destination $Destination -Force
Write-Output "Pacote: $Destination"
Write-Output "Runtime: $version"
Get-FileHash -Algorithm SHA256 -LiteralPath $Destination
