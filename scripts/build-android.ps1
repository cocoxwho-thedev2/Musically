<#
.SYNOPSIS
  Build Musically untuk Android: 5 APK (4 ABI sendiri-sendiri + 1 universal semua ABI).
  Hasil di folder dist\ :
    Musically-1.1.7-CxW6-Android-arm64-v8a.apk      (aarch64)
    Musically-1.1.7-CxW6-Android-armeabi-v7a.apk    (armv7)
    Musically-1.1.7-CxW6-Android-x86.apk            (i686)
    Musically-1.1.7-CxW6-Android-x86_64.apk         (x86_64)
    Musically-1.1.7-CxW6-Android-universal.apk      (semua ABI)

  Prasyarat: Rust + target Android, Android SDK + NDK, JDK 17, Node.js.
  Env: ANDROID_HOME (default C:\Android\android-sdk), NDK_HOME (opsional), JAVA_HOME (JDK 17).
  Catatan: APK release tanpa keystore adalah unsigned (-unsigned.apk dari Gradle);
  untuk Play Store buat keystore lalu isi signingConfig di native/gen/android/app/build.gradle
  (atau env TAURI_SIGNING_*), lalu jalankan ulang skrip ini.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$ver  = '1.1.7-CxW6'
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force $dist | Out-Null

if (-not $env:ANDROID_HOME -and -not $env:ANDROID_SDK_ROOT) {
  $env:ANDROID_HOME = 'C:\Android\android-sdk'
  $env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
}
if (-not $env:NDK_HOME) {
  $ndkRoot = Join-Path $env:ANDROID_HOME 'ndk'
  $ndk = Get-ChildItem $ndkRoot -ErrorAction SilentlyContinue | Sort-Object Name | Select-Object -First 1
  if ($ndk) { $env:NDK_HOME = $ndk.FullName }
}
Write-Host "ANDROID_HOME=$env:ANDROID_HOME"
Write-Host "NDK_HOME=$env:NDK_HOME"
Write-Host "JAVA_HOME=$env:JAVA_HOME"

rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android | Out-Null

Push-Location (Join-Path $root 'native')
try {
  if (-not (Test-Path 'gen\android')) {
    Write-Host 'Inisialisasi proyek Android (tauri android init)...'
    npx tauri android init
    if ($LASTEXITCODE -ne 0) { throw 'tauri android init gagal' }
  }

  # WebView memuat backend http://127.0.0.1 lokal -> izinkan cleartext khusus itu
  $manifest = 'gen\android\app\src\main\AndroidManifest.xml'
  if (Test-Path $manifest) {
    $xml = Get-Content $manifest -Raw
    if ($xml -notmatch 'usesCleartextTraffic') {
      $xml = $xml -replace '(<application[^>]*)', '$1 android:usesCleartextTraffic="true"'
      Set-Content -Encoding UTF8 $manifest $xml
      Write-Host 'usesCleartextTraffic ditambahkan ke AndroidManifest.'
    }
  }

  Write-Host "`n=== APK per-ABI (4 macam) ==="
  npx tauri android build --apk --split-per-abi --ci --target aarch64 armv7 i686 x86_64
  if ($LASTEXITCODE -ne 0) { throw 'build APK per-ABI gagal' }

  Write-Host "`n=== APK universal (semua ABI) ==="
  npx tauri android build --apk --ci --target aarch64 armv7 i686 x86_64
  if ($LASTEXITCODE -ne 0) { throw 'build APK universal gagal' }
} finally { Pop-Location }

$apkRoot = Join-Path $root 'native\gen\android\app\build\outputs\apk'
$map = @{
  'arm64'     = 'arm64-v8a'
  'arm'       = 'armeabi-v7a'
  'x86'       = 'x86'
  'x86_64'    = 'x86_64'
  'universal' = 'universal'
}
foreach ($k in $map.Keys) {
  $dir = Join-Path $apkRoot "$k\release"
  $apk = Get-ChildItem $dir -Filter '*.apk' -ErrorAction SilentlyContinue |
         Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $apk) { throw "APK $k tidak ditemukan di $dir" }
  $dest = Join-Path $dist "Musically-$ver-Android-$($map[$k]).apk"
  Copy-Item $apk.FullName $dest -Force
  Write-Host "  APK: dist\Musically-$ver-Android-$($map[$k]).apk  (dari $($apk.Name))"
}
Write-Host "`nSelesai. Semua APK Android ada di dist\." -ForegroundColor Green
