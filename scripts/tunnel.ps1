# Musically 1.0.9-CxW6 - tunnel Cloudflare gratis (Quick Tunnel, tanpa daftar/domain)
# Pakai:  powershell -ExecutionPolicy Bypass -File scripts\tunnel.ps1 [-Port 8080] [-Tunnel <nama>] [-Config <path config.yml>]
# Quick tunnel memberi URL acak https://xxxx.trycloudflare.com yang aktif selama proses berjalan.
param(
  [int]$Port = 8080,
  [string]$Tunnel = "",
  [string]$Config = ""
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Test-Backend {
  try {
    $r = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/api/health" -TimeoutSec 2
    return $r.StatusCode -eq 200
  } catch { return $false }
}

if (-not (Test-Backend)) {
  $exe = Join-Path $root "target\release\musically.exe"
  if (-not (Test-Path $exe)) { $exe = Join-Path $root "musically.exe" }
  if (-not (Test-Path $exe)) {
    throw "musically.exe tidak ditemukan. Build dulu: cargo build --release"
  }
  Write-Host "Backend belum jalan - memulai $exe di port $Port ..."
  $env:PORT = "$Port"
  $env:MUSICALY_HOST = "127.0.0.1"
  Start-Process -FilePath $exe -WorkingDirectory $root
  $deadline = (Get-Date).AddSeconds(20)
  while ((Get-Date) -lt $deadline -and -not (Test-Backend)) { Start-Sleep -Milliseconds 400 }
  if (-not (Test-Backend)) { throw "Backend tidak menjawab di http://127.0.0.1:$Port" }
}
Write-Host "Musically lokal sehat di http://127.0.0.1:$Port"

$cf = Get-Command cloudflared -ErrorAction SilentlyContinue
if (-not $cf) {
  throw "cloudflared belum terpasang. Unduh dari https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ (file cloudflared-windows-amd64.exe), lalu taruh di PATH."
}

if ($Tunnel) {
  Write-Host "Menjalankan named tunnel '$Tunnel' (gratis dengan akun Cloudflare) ..."
  if ($Config) { & cloudflared tunnel --config $Config run $Tunnel }
  else { & cloudflared tunnel run $Tunnel }
} else {
  Write-Host "Membuat Quick Tunnel gratis ke http://127.0.0.1:$Port ..."
  & cloudflared tunnel --url "http://127.0.0.1:$Port" --no-autoupdate
}
