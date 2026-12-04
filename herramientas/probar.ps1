# Corre las pruebas con Node y Java portátiles (sin instalar nada global).
# Uso: powershell -ExecutionPolicy Bypass -File herramientas/probar.ps1
$t = "$env:LOCALAPPDATA\nofakebreak-tools"
$node = Get-ChildItem $t -Directory -Filter 'node-*' | Select-Object -First 1
$jdk = Get-ChildItem $t -Directory -Filter 'jdk-*' | Select-Object -First 1
$env:PATH = "$($node.FullName);$($jdk.FullName)\bin;$env:PATH"

# Java en Windows falla ("Unable to establish loopback connection") si su
# carpeta de sockets tiene espacios o ~. Se usa una ruta simple.
$socks = 'C:\Users\Public\nofakebreak-java'
New-Item -ItemType Directory -Force $socks | Out-Null
$env:JAVA_TOOL_OPTIONS = "-Djdk.net.unixdomain.tmpdir=$socks"

Set-Location (Split-Path $PSScriptRoot)
npm test
exit $LASTEXITCODE
