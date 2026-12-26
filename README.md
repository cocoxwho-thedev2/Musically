# Musically 1.1.7-CxW6 — CxW Production

**[⬇ Unduh rilis terbaru](https://github.com/cocoxwho-thedev2/Musically/releases/latest)** ·
**[🌐 Halaman web](https://cocoxwho-thedev2.github.io/Musically/)** ·
Windows x64/ARM64 (Setup + Portable) · Android 5 APK (4 ABI + universal, signed) · Linux `.deb` · Web PWA

> Semua artefak dibangun otomatis oleh GitHub Actions (`.github/workflows/build.yml`) setiap push tag `v*`.

Pemutar musik **full-stack native (Rust)** untuk web, Windows, dan Android.
Backend Axum melayani API + UI (`static/`); musik & lirik penuh lewat klien
Spotify native di Rust (`src/spotify_rs.rs`, porting dari `spotify.js`) dengan
fallback Node `spotify.js` otomatis di desktop bila jalur Rust gagal.

Tema **Liquid Glass** ala iOS (blur+saturasi, refraksi tepi SVG per elemen,
specular mengikuti pointer, sudut tumpul di semua permukaan), layout mirip
Spotify: topbar pill, rail navigasi kiri dengan **sistem geser-tahan**
(tahan lalu geser atas/bawah — di ponsel geser kiri/kanan di nav bawah),
sidebar Koleksi, panel kanan, dan player bar penuh. Layar penuh punya
**2 mode**: biasa, atau lirik berjalan di kanan dengan logo/kontrol di kiri.

Fitur: akun email+password, liked, playlist pribadi, artis diikuti, album
disimpan, recent, lirik karaoke tersinkronisasi per kata, antrean, miniplayer,
**Listen Together** (kode room 6 karakter — hanya host yang bisa mengatur lagu,
play/jeda, dan seek untuk semua pendengar; kontrol tamu dikunci), info lagu
sedang diputar di panel notifikasi (+ titik indikator & kontrol media OS
/MediaSession), dan PWA untuk web (Android/iOS/tablet/desktop).

## Rilis resmi (folder `dist\`)

Windows — 4 macam: `Musically-1.1.7-CxW6-Windows-x64-Setup.exe`,
`...-Windows-x64-Portable\Musically.exe`,
`...-Windows-arm64-Setup.exe`, `...-Windows-arm64-Portable\Musically.exe`.

Android — 5 macam (4 ABI sendiri-sendiri + 1 universal):
`Musically-1.1.7-CxW6-Android-arm64-v8a.apk` (aarch64),
`...-Android-armeabi-v7a.apk` (armv7), `...-Android-x86.apk` (i686),
`...-Android-x86_64.apk`, `...-Android-universal.apk` (semua ABI).

Build semuanya sekaligus:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-all.ps1
# atau satu platform:
powershell -ExecutionPolicy Bypass -File scripts\build-windows.ps1   # -Arch x64 | arm64
powershell -ExecutionPolicy Bypass -File scripts\build-android.ps1
```

Aplikasi native membuka **tanpa jendela terminal** (subsistem GUI, backend
jalan in-process di dalam aplikasi — tidak ada proses anak). Artefak setup
adalah installer NSIS; portable adalah satu `Musically.exe` (data tersimpan
di folder `database\` di sampingnya bila bisa ditulis, selain itu di
`%LOCALAPPDATA%\Musically`).

## Web (server lokal)

Prasyarat runtime: tidak ada (backend Rust mandiri); Node.js hanya dipakai
sebagai fallback bila klien Rust gagal.

```powershell
cargo build --release
.\target\release\musically.exe        # buka http://127.0.0.1:8080 (tanpa terminal di release)
```

Env opsional: `PORT` (default 8080), `MUSICALY_HOST` (default `127.0.0.1`),
`MUSICALY_DIR`, `SPOTIFY_COOKIE`/`SPOTIFY_TOKEN` (lirik & kualitas penuh),
`MUSICALY_FORCE_NODE=1` (paksa jalur Node spotify.js).

## Native Windows & Android (Tauri v2)

Prasyarat: Rust (target `x86_64/aarch64-pc-windows-msvc` dan target Android),
Visual Studio Build Tools (workload C++ & ARM64) untuk Windows, Android SDK +
NDK + JDK 17 untuk Android, WebView2 (Windows).

```powershell
cd native
npm install
npx tauri build                                   # Windows host (x64): exe + Setup NSIS
npx tauri build --target aarch64-pc-windows-msvc  # Windows ARM64
npx tauri android init                            # sekali saja (sudah termasuk di scripts/build-android.ps1)
npx tauri android build --apk --split-per-abi --target aarch64 armv7 i686 x86_64
npx tauri android build --apk --target aarch64 armv7 i686 x86_64   # universal
```

APK release tanpa keystore berstatus unsigned; untuk Play Store buat
keystore dan isi signing config di `native/gen/android/app/build.gradle`.

## Tunnel Cloudflare gratis

Quick tunnel (URL acak `*.trycloudflare.com`, aktif selama proses berjalan):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\tunnel.ps1
```

Named tunnel dengan domain sendiri (gratis, akun Cloudflare): lihat `cloudflared.example.yml`,
lalu `scripts\tunnel.ps1 -Tunnel <nama>`.

## Layanan terkait

- Linux/macOS: skrip `scripts/tunnel.sh` sudah disiapkan (target rilis menyusul).
- Web PWA: layout responsif Android, iOS, tablet, dan desktop; bisa diinstall
  dari browser (manifest + service worker; API selalu network-only).
