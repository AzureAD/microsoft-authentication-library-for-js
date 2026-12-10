# Copyright (c) Microsoft Corporation. Licensed under the MIT License.
param(
    [Parameter(Mandatory)][ValidateSet("Produce", "Consume")][string]$Phase,
    [Parameter(Mandatory)][ValidateSet("ubuntu-24.04", "windows-2022", "windows-2025")][string]$Image
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$repo = (Resolve-Path $env:GITHUB_WORKSPACE).Path
$stage = Join-Path (Split-Path $repo) "packed-$env:GITHUB_RUN_ID-$env:GITHUB_RUN_ATTEMPT"
$packs = Join-Path $stage 'packages'
$seed = Join-Path $stage 'seed'
$consumer = Join-Path $stage 'consumer'
$node = (Get-Command node).Source
$npm = if ($IsWindows) { Join-Path (Split-Path $node) 'node_modules/npm/bin/npm-cli.js' }
       else { Join-Path (Split-Path $node) '../lib/node_modules/npm/bin/npm-cli.js' }
$env:MSAL_MLDSA_JAVA = (Get-Command java).Source
$env:npm_config_cache = Join-Path $stage 'npm-cache'
if ((& $node -p 'process.arch') -ne 'x64') { throw 'Expected an x64 Node runtime' }
if ($IsWindows) {
    $build = [Environment]::OSVersion.Version.Build
    if (@{'windows-2022'=20348; 'windows-2025'=26100}[$Image] -ne $build) { throw "Unexpected Windows build $build" }
} elseif ($Image -ne 'ubuntu-24.04' -or !(Select-String '^VERSION_ID="24.04"$' /etc/os-release -Quiet)) {
    throw 'Expected Ubuntu 24.04'
}

if ($Phase -eq 'Produce') {
    New-Item -ItemType Directory $packs, $seed | Out-Null
    $archive = if ($IsWindows) { 'symcrypt-windows-amd64-release-103.13.0-286762b7.zip' }
               else { 'symcrypt-linux-generic-amd64-release-103.13.0-286762b.tar.gz' }
    $file = Join-Path $stage $archive
    curl --fail --silent --show-error --retry 3 --location --proto '=https' "https://github.com/microsoft/SymCrypt/releases/download/v103.13.0/$archive" -o $file
    $builder = Join-Path $PSScriptRoot 'build-validation.py'
    if ($IsWindows) {
        $sdk = 'https://nodejs.org/dist/v20.19.5'
        $headers = Join-Path $stage 'node-headers.tgz'
        $nodeLib = Join-Path $stage 'node.lib'
        curl --fail --silent --show-error --retry 3 "$sdk/node-v20.19.5-headers.tar.gz" -o $headers
        curl --fail --silent --show-error --retry 3 "$sdk/win-x64/node.lib" -o $nodeLib
        if ((Get-FileHash $headers).Hash -ne '4ea2f359a9b0c592732ee0fda5eed25ff63d81ed8d4834236131b04c945d8d71' -or
            (Get-FileHash $nodeLib).Hash -ne '7d545cfcf38456553e83f419c72e91bf9bc80500bf8c0f3f838a7be020e88def') { throw 'Node SDK checksum mismatch' }
        tar -xzf $headers -C $stage
        $vs = & "${env:ProgramFiles(x86)}/Microsoft Visual Studio/Installer/vswhere.exe" -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
        & "$vs/Common7/Tools/Launch-VsDevShell.ps1" -Arch amd64 -HostArch amd64 -SkipAutomaticLocation
        python $builder $file "$stage/node-v20.19.5/include/node" --node-lib $nodeLib
    } else {
        python3 $builder $file "$(Split-Path (Split-Path $env:MSAL_BASELINE_NODE))/include/node"
    }
    Set-Location $repo
    & $node $npm pack --workspace=lib/msal-common --workspace=lib/msal-node --ignore-scripts --pack-destination $packs --silent
    & $node $npm pack $PSScriptRoot --ignore-scripts --pack-destination $packs --silent
    Set-Location $seed
    '{"private":true,"type":"module"}' | Set-Content package.json
    $public = Get-ChildItem "$packs/*.tgz" | Where-Object Name -NotMatch 'symcrypt' | ForEach-Object { "../packages/$($_.Name)" }
    & $node $npm install --ignore-scripts --no-audit --no-fund @public
    Get-FileHash "$packs/*.tgz" | Format-Table Hash, Path
    return
}

New-Item -ItemType Directory $consumer | Out-Null
Set-Location $consumer
Copy-Item "$seed/package*.json" .
Copy-Item "$repo/lib/msal-node/test/integration/packed*.mjs", "$repo/lib/msal-node/test/client/EcCertificateFixtures.ts", "$repo/lib/msal-node/test/client/VerifyMlDsa.java" .
$env:PATH = (New-Item -ItemType Directory 'empty-path').FullName
Remove-Item Env:NODE_PATH, Env:LD_LIBRARY_PATH, Env:LD_PRELOAD -ErrorAction SilentlyContinue
& $node $npm ci --offline --ignore-scripts --no-audit --no-fund
& $node --test --test-reporter=tap packed-mldsa.mjs | Tee-Object native.tap
$companion = (Get-ChildItem "$packs/*-symcrypt-*.tgz").FullName
& $node $npm install --offline --ignore-scripts --no-audit --no-fund $companion
& $node packed-companion.mjs | Tee-Object companion.tap
"$Image x64; runner image $env:ImageVersion; JDK 25; native $(& $node -v), companion $(& $env:MSAL_BASELINE_NODE -v) and $(& $env:MSAL_NODE22 -v), floor $(& $env:MSAL_FLOOR_NODE -v)" >> $env:GITHUB_STEP_SUMMARY
Select-String -Path native.tap,companion.tap -Pattern '^# (tests|pass|fail|skipped) ' |
    ForEach-Object { "$($_.Filename): $($_.Line)" >> $env:GITHUB_STEP_SUMMARY }
