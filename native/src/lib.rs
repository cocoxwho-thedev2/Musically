//! Musically native (Tauri v2) — shell Windows & Android (library bersama).
//! Backend Rust yang sama (`musically` sebagai library) berjalan IN-PROCESS di
//! tugas tokio aplikasi: tanpa proses anak, tanpa jendela terminal, satu .exe utuh.
//! Jendela tanpa dekorasi OS (transparan, sudut tumpul mengikuti tema) dengan
//! tombol minim/ruang/tutup sendiri di topbar (static/index.html).
//! Desktop: dipanggil dari src/main.rs. Android/iOS: mobile_entry_point.

use std::{
    io::{Read, Write},
    path::PathBuf,
    time::{Duration, Instant},
};
use tauri::{webview::WebviewWindowBuilder, Manager, WebviewUrl};

fn exe_dir() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")))
}

/// Cari folder proyek dev (berisi static/index.html + spotify.js) agar database
/// dev dipakai bersama dengan server web. None bila tidak ditemukan (instalasi rilis).
fn find_project_dir() -> Option<PathBuf> {
    if let Ok(d) = std::env::var("MUSICALY_DIR") {
        let p = PathBuf::from(d);
        if p.is_absolute() {
            return Some(p);
        }
    }
    let mut candidates: Vec<PathBuf> = Vec::new();
    let mut cur = Some(exe_dir());
    for _ in 0..6 {
        if let Some(d) = cur {
            candidates.push(d.clone());
            cur = d.parent().map(|p| p.to_path_buf());
        } else {
            break;
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        let mut cur = Some(cwd);
        for _ in 0..6 {
            if let Some(d) = cur {
                candidates.push(d.clone());
                cur = d.parent().map(|p| p.to_path_buf());
            } else {
                break;
            }
        }
    }
    candidates.into_iter().find(|d| {
        d.join("static").join("index.html").exists() && d.join("spotify.js").exists()
    })
}

/// Folder data aplikasi bawaan platform (untuk instalasi setup & Android).
fn app_data_dir() -> PathBuf {
    if let Ok(base) = std::env::var("LOCALAPPDATA") {
        return PathBuf::from(base).join("Musically");
    }
    if let Ok(home) = std::env::var("HOME") {
        return PathBuf::from(home).join(".local").join("share").join("musically");
    }
    exe_dir()
}

/// Tentukan root: proyek dev > folder exe bila bisa ditulis (mode portable) > data aplikasi.
fn resolve_native_root(app_data: Option<PathBuf>) -> PathBuf {
    if let Ok(d) = std::env::var("MUSICALY_DIR") {
        let p = PathBuf::from(d);
        if p.is_absolute() {
            return p;
        }
        return std::env::current_dir().unwrap_or_default().join(p);
    }
    if let Some(p) = find_project_dir() {
        return p;
    }
    // Portable: exe di folder yang bisa ditulis sendiri (USB/Download/dll.)
    let dir = exe_dir();
    let probe = dir.join("database").join("user");
    if std::fs::create_dir_all(&probe).is_ok() {
        return dir;
    }
    app_data.unwrap_or_else(app_data_dir)
}

/// Satu probe HTTP: wajib jawaban health milik Musically sendiri.
fn health_once(port: u16) -> bool {
    if let Ok(mut s) = std::net::TcpStream::connect(("127.0.0.1", port)) {
        let _ = s.set_read_timeout(Some(Duration::from_secs(2)));
        let _ = s.write_all(b"GET /api/health HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n");
        let mut buf = [0u8; 512];
        if let Ok(n) = s.read(&mut buf) {
            let txt = String::from_utf8_lossy(&buf[..n]);
            return txt.contains("200") && txt.contains("Musically");
        }
    }
    false
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_builder = tauri::Builder::default()
        .setup(|app| {
            let tauri_data = app.path().app_data_dir().ok();
            let root = resolve_native_root(tauri_data);
            musically::ensure_embedded_assets(&root);

            // Ikat listener dulu untuk tahu port-nya, lalu jalankan backend
            // in-process di runtime Tauri (tanpa proses anak / terminal).
            // block_on dipakai karena setup berjalan di luar konteks runtime Tokio;
            // from_std di sini akan panic "there is no reactor running".
            let (listener, port) = tauri::async_runtime::block_on(async {
                let l = tokio::net::TcpListener::bind("127.0.0.1:0")
                    .await
                    .expect("bind port lokal gagal");
                let p = l.local_addr().expect("port lokal tidak valid").port();
                (l, p)
            });
            let state = musically::make_state(root);
            let router = musically::router(state);
            tauri::async_runtime::spawn(async move {
                let _ = axum::serve(listener, router).await;
            });

            // Tunggu backend benar-benar menjawab sebelum membuka jendela.
            let deadline = Instant::now() + Duration::from_secs(8);
            while Instant::now() < deadline {
                if health_once(port) {
                    break;
                }
                std::thread::sleep(Duration::from_millis(120));
            }

            let url: tauri::Url = format!("http://127.0.0.1:{port}/").parse().expect("url backend tidak valid");
            let builder = WebviewWindowBuilder::new(app.handle(), "main", WebviewUrl::External(url))
                .title("Musically");
            // Method dekorasi/ukuran jendela hanya tersedia di desktop.
            #[cfg(not(mobile))]
            let builder = builder
                .inner_size(1320.0, 840.0)
                .min_inner_size(920.0, 600.0)
                .decorations(false)
                .transparent(true)
                .resizable(true)
                .center();
            let window = builder.build()?;
            // Sudut frame jendela OS ikut tumpul: paksa DWM Windows memakai corner
            // preference ROUND + tanpa garis border (border persegi di pojok berasal dari DWM,
            // bukan dari CSS). Gagal di Windows lama = diabaikan.
            #[cfg(windows)]
            {
                if let Ok(hwnd) = window.hwnd() {
                    let raw: *mut std::ffi::c_void = unsafe { std::mem::transmute(hwnd) };
                    extern "system" {
                        fn DwmSetWindowAttribute(hwnd: *mut std::ffi::c_void, attr: u32, value: *const std::ffi::c_void, size: u32) -> i32;
                    }
                    let pref: u32 = 2; // DWMWCP_ROUND
                    let _ = unsafe {
                        DwmSetWindowAttribute(raw, 33, &pref as *const u32 as *const std::ffi::c_void, 4)
                    };
                    let border_none: u32 = 0xFFFF_FFFE; // DWMWA_BORDER_COLOR_NONE
                    let _ = unsafe {
                        DwmSetWindowAttribute(raw, 34, &border_none as *const u32 as *const std::ffi::c_void, 4)
                    };
                }
            }
            Ok(())
        });
    #[cfg(mobile)]
    app_builder
        .run(tauri::generate_context!());
    #[cfg(not(mobile))]
    app_builder
        .build(tauri::generate_context!())
        .expect("gagal membangun aplikasi Musically")
        .run(|_, _| {});
}
