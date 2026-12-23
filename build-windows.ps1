$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    node build.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Web build failed' }
    node icon.cjs
    if ($LASTEXITCODE -ne 0) { throw 'Icon build failed' }
    $version = (Get-Content -Raw -LiteralPath package.json | ConvertFrom-Json).version
    & "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /optimize+ /target:winexe /win32icon:Studio.ico "/out:Cypher-Studio-$version.exe" /resource:Cypher.html,game Studio.cs
    if ($LASTEXITCODE -ne 0) { throw 'Launcher build failed' }
} finally {
    Pop-Location
}
