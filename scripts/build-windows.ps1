<#
.SYNOPSIS
  Build Musically untuk Windows: x64 + ARM64, masing-masing Setup (.exe/NSIS) dan Portable.
  Hasil di folder dist\ :
    Musically-1.1.7-CxW6-Windows-x64-Setup.exe
    Musically-1.1.7-CxW6-Windows-x64-Portable\Musically.exe (+ musically-web.exe backend web)
    Musically-1.1.7-CxW6-Windows-arm64-Setup.exe
    Musically-1.1.7-CxW6-Windows-arm64-Portable\Musically.exe (+ musically-web.exe backend web)

  Prasyarat: Rust MSVC + Visual Studio Build Tools (workload C++ & ARM64) + Node.js.
  Contoh:  powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1           (semua)
           powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1 -Arch x64 (satu arch)
#>
param(
  [ValidateSet('x64', 'arm64', 'all')]
  [string]$Arch = 'all'
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ver  = '1.1.7-CxW6'
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null
Set-Location $root

$arches = if ($Arch -eq 'all') { @('x64', 'arm64') } else { @($Arch) }
$tripleOf = @{ x64 = 'x86_64-pc-windows-msvc'; arm64 = 'aarch64-pc-windows-msvc' }

foreach ($a in $arches) {
  $triple = $tripleOf[$a]
  Write-Host "`n=== Windows $a ($triple) ===" -ForegroundColor Cyan

  rustup target add $triple | Out-Null

  # Backend web mandiri (musically.exe) untuk folder portable mode web
  cargo build --release --target $triple
  if ($LASTEXITCODE -ne 0) { throw "cargo build backend $a gagal" }

  # Aplikasi native + installer NSIS (setup.exe)
  Push-Location (Join-Path $root 'native')
  try {
    npx tauri build --target $triple
    if ($LASTEXITCODE -ne 0) { throw "tauri build $a gagal" }
  } finally { Pop-Location }

  $rel = Join-Path $root "native\target\$triple\release"
  $nsisDir = Join-Path $rel 'bundle\nsis'
  $setup = Get-ChildItem $nsisDir -Filter '*setup*.exe' -ErrorAction SilentlyContinue |
           Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $setup) { throw "installer NSIS untuk $a tidak ditemukan di $nsisDir" }
  Copy-Item $setup.FullName (Join-Path $dist "Musically-$ver-Windows-$a-Setup.exe") -Force
  Write-Host "  Setup    : dist\Musically-$ver-Windows-$a-Setup.exe"

  $portDir = Join-Path $dist "Musically-$ver-Windows-$a-Portable"
  New-Item -ItemType Directory -Force $portDir | Out-Null
  Copy-Item (Join-Path $rel 'musically-native.exe') (Join-Path $portDir 'Musically.exe') -Force
  # nama backend HARUS beda kapital dari Musically.exe (Windows case-insensitive!)
  Copy-Item (Join-Path $root "target\$triple\release\musically.exe") (Join-Path $portDir 'musically-web.exe') -Force
  @"
Musically $ver — Portable ($a)
Jalankan Musically.exe. Tidak perlu install, tidak ada jendela terminal.
Data (akun, playlist, cache) tersimpan di folder database\ di samping exe.
musically-web.exe adalah server web yang sama (buka http://127.0.0.1:8080).
Buatan CxW Production.
"@ | Set-Content -Encoding UTF8 (Join-Path $portDir 'BACA-DULU.txt')
  Write-Host "  Portable : dist\Musically-$ver-Windows-$a-Portable\Musically.exe"
}
Write-Host "`nSelesai. Semua artefak Windows ada di dist\." -ForegroundColor Green
