<#
.SYNOPSIS
  Build semua rilis Musically 1.1.7-CxW6 ke folder dist\ :
  Windows (x64+arm64 setup & portable) lalu Android (5 APK).
#>
$ErrorActionPreference = 'Stop'
& (Join-Path $PSScriptRoot 'build-windows.ps1')
& (Join-Path $PSScriptRoot 'build-android.ps1')
Write-Host "`n=== Semua artefak selesai di dist\ ===" -ForegroundColor Green
Get-ChildItem (Join-Path (Split-Path -Parent $PSScriptRoot) 'dist') -Recurse -File |
  Select-Object @{n='File';e={$_.FullName.Replace((Split-Path -Parent $PSScriptRoot), '.')}}, @{n='MB';e={[math]::Round($_.Length/1MB,2)}} |
  Format-Table -AutoSize | Out-String | Write-Host
