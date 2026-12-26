//! Musically 1.1.7-CxW6 — CxW Production
//! Web & native music player (Rust backend full-stack native + UI mirip Spotify).
//! Musik penuh via klien Spotify native (`spotify_rs`), fallback Node spotify.js di desktop.
//! Backend ini dipakai sebagai library oleh shell native (Windows & Android, in-process,
//! tanpa proses anak/console) maupun sebagai binary web mandiri (`musically.exe`).

pub mod spotify_rs;

use axum::{
    extract::{Path, Query, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Json, Redirect, Response},
    routing::{delete, get, post},
    Router,
};
use rand::{Rng, RngCore};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    future::Future,
    path::PathBuf,
    sync::Arc,
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use tokio::{
    fs,
    process::Command,
    sync::Mutex,
};
use tower_http::{
    cors::{Any, CorsLayer},
    services::{ServeDir, ServeFile},
    set_header::SetResponseHeaderLayer,
};

const APP_NAME: &str = "Musically";
const APP_VERSION: &str = "1.1.7-CxW6";
const APP_BUILD: &str = "CxW6";
const APP_MAKER: &str = "CxW Production";
const APP_DESC: &str = "Musically adalah pemutar musik buatan CxW Production untuk web, Windows, dan Android. Dengarkan musik penuh dengan Liquid Glass ala iOS, layout mirip Spotify, koleksi lagu yang disukai, playlist pribadi, lirik karaoke tersinkronisasi, mode layar penuh lirik, dan Listen Together dengan kode room — semua dalam satu aplikasi Rust full-stack native yang ringan dan mulus.";
const COOKIE_NAME: &str = "musically_session";

// ---------------------------------------------------------------- state
pub struct AppState {
    root: PathBuf,
    users_dir: PathBuf,
    cache_dir: PathBuf,
    /// key -> (json, inserted_at)
    json_cache: Arc<Mutex<HashMap<String, (Value, Instant)>>>,
    /// trackId -> (mp3 url, inserted_at)
    stream_cache: Arc<Mutex<HashMap<String, (String, Instant)>>>,
    /// serialize all user file writes
    db_lock: Arc<Mutex<()>>,
    /// listen together rooms: kode -> room (memori saja, reset saat server restart)
    rooms: Arc<Mutex<HashMap<String, Room>>>,
}

impl AppState {
    fn sessions_file(&self) -> PathBuf {
        self.users_dir.join("sessions.json")
    }
}

// ---------------------------------------------------------------- user model
#[derive(Clone, Serialize, Deserialize, Default)]
pub struct TrackRef {
    pub id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub artist: String,
    #[serde(default)]
    pub album: String,
    #[serde(default)]
    pub cover: Option<String>,
    #[serde(default)]
    pub duration_ms: Option<u64>,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct Playlist {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub tracks: Vec<TrackRef>,
    #[serde(default)]
    pub created_at: u64,
}

#[derive(Clone, Serialize, Deserialize, Default)]
pub struct ArtistRef {
    pub id: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub image: Option<String>,
}

#[derive(Clone, Serialize, Deserialize, Default)]
pub struct AlbumRef {
    pub id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub artist: String,
    #[serde(default)]
    pub cover: Option<String>,
}

#[derive(Clone, Serialize, Deserialize)]
pub struct User {
    pub id: String,
    pub email: String,
    pub name: String,
    pub salt: String,
    pub password_hash: String,
    #[serde(default)]
    pub created_at: u64,
    #[serde(default)]
    pub liked: Vec<TrackRef>,
    #[serde(default)]
    pub playlists: Vec<Playlist>,
    #[serde(default)]
    pub recents: Vec<TrackRef>,
    #[serde(default)]
    pub followed_artists: Vec<ArtistRef>,
    #[serde(default)]
    pub saved_albums: Vec<AlbumRef>,
}

#[derive(Deserialize)]
pub struct AuthBody {
    pub email: String,
    pub password: String,
    #[serde(default)]
    pub confirm: Option<String>,
}

#[derive(Deserialize)]
pub struct TrackBody {
    pub track: TrackRef,
}

#[derive(Deserialize)]
pub struct CreatePlaylistBody {
    pub name: String,
    #[serde(default)]
    pub description: String,
}

#[derive(Deserialize)]
pub struct RenamePlaylistBody {
    pub name: String,
    #[serde(default)]
    pub description: Option<String>,
}

#[derive(Deserialize)]
pub struct FollowArtistBody {
    pub artist: ArtistRef,
}

#[derive(Deserialize)]
pub struct SaveAlbumBody {
    pub album: AlbumRef,
}

// ---------------------------------------------------------------- listen together (room)
#[derive(Clone, Serialize)]
pub struct RoomMember {
    pub user_id: String,
    pub name: String,
    pub last_seen: u64,
}

#[derive(Clone)]
pub struct Room {
    pub code: String,
    pub host_id: String,
    pub host_name: String,
    pub track: Option<TrackRef>,
    pub playing: bool,
    pub position_ms: i64,
    pub updated_at: u64,
    pub version: u64,
    pub members: HashMap<String, RoomMember>,
}

#[derive(Serialize)]
pub struct RoomSnapshot {
    pub code: String,
    pub host_id: String,
    pub host_name: String,
    pub track: Option<TrackRef>,
    pub playing: bool,
    pub position_ms: i64,
    pub updated_at: u64,
    pub version: u64,
    pub members: Vec<RoomMember>,
}

#[derive(Deserialize)]
pub struct CreateRoomBody {
    #[serde(default)]
    pub track: Option<TrackRef>,
    #[serde(default)]
    pub position_ms: Option<i64>,
}

#[derive(Deserialize)]
pub struct JoinRoomBody {
    pub code: String,
}

#[derive(Deserialize)]
pub struct ControlBody {
    pub action: String,
    #[serde(default)]
    pub track: Option<TrackRef>,
    #[serde(default)]
    pub position_ms: Option<i64>,
}

#[derive(Deserialize)]
pub struct Q {
    pub q: Option<String>,
    pub id: Option<String>,
    pub r#type: Option<String>,
    pub fresh: Option<String>,
}

fn now_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn rand_hex(bytes: usize) -> String {
    let mut buf = vec![0u8; bytes];
    rand::thread_rng().fill_bytes(&mut buf);
    hex::encode(buf)
}

fn hash_password(salt: &str, password: &str) -> String {
    let mut data = format!("{salt}:{password}").into_bytes();
    let mut out = String::new();
    for _ in 0..1000 {
        let mut h = Sha256::new();
        h.update(&data);
        out = hex::encode(h.finalize());
        data = format!("{salt}:{out}:{password}").into_bytes();
    }
    out
}

fn err(status: StatusCode, msg: impl Into<String>) -> Response {
    (status, Json(json!({ "error": msg.into() }))).into_response()
}

// ---------------------------------------------------------------- user db (database/user/)
async fn load_all_users(state: &AppState) -> Vec<User> {
    let mut users = Vec::new();
    let mut rd = match fs::read_dir(&state.users_dir).await {
        Ok(r) => r,
        Err(_) => return users,
    };
    while let Ok(Some(entry)) = rd.next_entry().await {
        let p = entry.path();
        if p.extension().map(|e| e == "json").unwrap_or(false)
            && p.file_name().map(|n| n != "sessions.json").unwrap_or(false)
        {
            if let Ok(txt) = fs::read_to_string(&p).await {
                if let Ok(u) = serde_json::from_str::<User>(&txt) {
                    users.push(u);
                }
            }
        }
    }
    users
}

async fn save_user_inner(state: &AppState, user: &User) -> Result<(), String> {
    let file = state.users_dir.join(format!("{}.json", user.id));
    let tmp = state.users_dir.join(format!(".{}.tmp", user.id));
    let body = serde_json::to_string_pretty(user).map_err(|e| e.to_string())?;
    fs::write(&tmp, body).await.map_err(|e| e.to_string())?;
    fs::rename(&tmp, &file).await.map_err(|e| e.to_string())?;
    Ok(())
}

type Sessions = HashMap<String, String>; // token -> userId

async fn load_sessions(state: &AppState) -> Sessions {
    match fs::read_to_string(state.sessions_file()).await {
        Ok(txt) => serde_json::from_str(&txt).unwrap_or_default(),
        Err(_) => HashMap::new(),
    }
}

async fn save_sessions(state: &AppState, s: &Sessions) -> Result<(), String> {
    let txt = serde_json::to_string_pretty(s).map_err(|e| e.to_string())?;
    fs::write(state.sessions_file(), txt)
        .await
        .map_err(|e| e.to_string())
}

fn cookie_token(headers: &HeaderMap) -> Option<String> {
    let raw = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in raw.split(';') {
        let part = part.trim();
        if let Some(v) = part.strip_prefix(&format!("{COOKIE_NAME}=")) {
            return Some(v.to_string());
        }
    }
    None
}

async fn current_user(state: &AppState, headers: &HeaderMap) -> Result<User, String> {
    let token = cookie_token(headers).ok_or("belum masuk".to_string())?;
    let sessions = load_sessions(state).await;
    let uid = sessions
        .get(&token)
        .ok_or("sesi tidak ditemukan / sudah berakhir".to_string())?;
    if uid.is_empty() || !uid.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err("pengguna tidak ditemukan".to_string());
    }
    let txt = fs::read_to_string(state.users_dir.join(format!("{uid}.json")))
        .await
        .map_err(|_| "pengguna tidak ditemukan".to_string())?;
    serde_json::from_str::<User>(&txt).map_err(|_| "pengguna tidak ditemukan".to_string())
}

fn session_cookie(token: &str) -> String {
    format!("{COOKIE_NAME}={token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000")
}

fn public_user(u: &User) -> Value {
    json!({
        "id": u.id, "email": u.email, "name": u.name, "created_at": u.created_at,
        "liked": u.liked, "playlists": u.playlists, "recents": u.recents,
        "followed_artists": u.followed_artists, "saved_albums": u.saved_albums,
    })
}

// ---------------------------------------------------------------- node runner (spotify.js)
fn spotify_cookie_arg() -> Option<String> {
    if let Ok(v) = std::env::var("SPOTIFY_COOKIE") {
        if !v.trim().is_empty() {
            return Some(format!("--cookie={}", v.trim()));
        }
    }
    if let Ok(v) = std::env::var("SPOTIFY_TOKEN") {
        if !v.trim().is_empty() {
            return Some(format!("--token={}", v.trim()));
        }
    }
    None
}

fn force_node() -> bool {
    std::env::var("MUSICALY_FORCE_NODE").map(|v| v == "1").unwrap_or(false)
}

/// Dispatch ke klien Spotify native Rust (spotify_rs). None = perintah tak dikenal di sini.
async fn run_spotify_rs(args: &[&str]) -> Option<Result<Value, String>> {
    if force_node() {
        return None;
    }
    let cmd = args.first().copied().unwrap_or("");
    let arg = args.get(1).copied().unwrap_or("");
    let rest = if args.len() > 2 {
        args[2..].iter().filter(|a| !a.starts_with("--cookie=") && !a.starts_with("--token="))
            .cloned().collect::<Vec<_>>().join(" ")
    } else {
        String::new()
    };
    let joined = if rest.is_empty() { arg.to_string() } else { format!("{arg} {rest}") };
    Some(match cmd {
        "search" => spotify_rs::search(&joined).await,
        "detail" => spotify_rs::detail(arg).await,
        "lyrics" => spotify_rs::lyrics(arg).await,
        "preview" => spotify_rs::preview(arg).await,
        "download" => spotify_rs::download(arg).await,
        "categories" => spotify_rs::categories().await,
        "featured" => spotify_rs::featured().await,
        "new-releases" => spotify_rs::new_releases().await,
        "category" => spotify_rs::category(&joined).await,
        "artist-related" => spotify_rs::artist_related(arg).await,
        "artist-albums" => spotify_rs::artist_albums(arg).await,
        "recommendations" => spotify_rs::recommendations(&joined).await,
        _ => return None,
    })
}

async fn run_node(
    state: &AppState,
    args: &[&str],
    timeout_secs: u64,
) -> Result<Value, String> {
    // 1) Klien Spotify native Rust (jalan di semua platform, termasuk Android).
    let mut rust_err: Option<String> = None;
    if let Some(res) = run_spotify_rs(args).await {
        match res {
            Ok(v) => return Ok(v),
            Err(e) => rust_err = Some(e),
        }
    }
    // 2) Fallback Node spotify.js (desktop/dev). Di Android node tidak ada -> error Rust yang dipakai.
    let node_res = async {
        let output = tokio::time::timeout(
            Duration::from_secs(timeout_secs),
            Command::new("node")
                .kill_on_drop(true)
                .arg("spotify.js")
                .args(args)
                .current_dir(&state.root)
                .output(),
        )
        .await
        .map_err(|_| format!("spotify.js timeout setelah {timeout_secs} detik ({})", args.join(" ")))?;
        let output = output.map_err(|e| format!("gagal menjalankan node: {e}"))?;
        let stdout = String::from_utf8_lossy(&output.stdout).to_string();
        let parsed: Value = serde_json::from_str(&stdout).unwrap_or_else(|_| {
            json!({ "status": false, "error": format!("output spotify.js tidak valid: {}", &stdout.chars().take(300).collect::<String>()) })
        });
        if parsed.get("status").and_then(|s| s.as_bool()) == Some(true) {
            Ok(parsed)
        } else {
            Err(parsed
                .get("error")
                .and_then(|e| e.as_str())
                .map(|s| s.to_string())
                .unwrap_or_else(|| "spotify.js gagal".to_string()))
        }
    }
    .await;
    match node_res {
        Ok(v) => Ok(v),
        Err(node_err) => Err(rust_err.unwrap_or(node_err)),
    }
}

/// home/browse tidak ada di CLI spotify.js, dipanggil lewat require().
/// Diutamakan klien native Rust; require() hanya fallback desktop.
async fn run_node_require(
    state: &AppState,
    method: &str,
    timeout_secs: u64,
) -> Result<Value, String> {
    if !force_node() {
        let rust_res = match method {
            "home" => spotify_rs::home().await,
            "browse" => spotify_rs::browse().await,
            _ => Ok(json!({ "status": false, "error": "metode tidak dikenal" })),
        };
        if rust_res.is_ok() {
            return rust_res;
        }
        // lanjut fallback node di bawah bila Rust gagal
        let _ = rust_res;
    }
    let script = format!(
        "const m=require('./spotify.js');m.{method}().then(r=>console.log(JSON.stringify(r))).catch(e=>{{console.log(JSON.stringify({{status:false,error:e.message}}));process.exit(1)}})"
    );
    let output = tokio::time::timeout(
        Duration::from_secs(timeout_secs),
        Command::new("node")
            .kill_on_drop(true)
            .arg("-e")
            .arg(&script)
            .current_dir(&state.root)
            .output(),
    )
    .await
    .map_err(|_| format!("spotify.js {method} timeout"))?;
    let output = output.map_err(|e| format!("gagal menjalankan node: {e}"))?;
    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let parsed: Value = serde_json::from_str(stdout.trim())
        .map_err(|e| format!("output spotify.js {method} tidak valid: {e}"))?;
    if parsed.get("status").and_then(|s| s.as_bool()) == Some(true) {
        Ok(parsed)
    } else {
        Err(parsed
            .get("error")
            .and_then(|e| e.as_str())
            .map(|s| s.to_string())
            .unwrap_or_else(|| format!("spotify.js {method} gagal")))
    }
}

async fn cached<F: Future<Output = Result<Value, String>>>(
    state: &AppState,
    key: &str,
    ttl: Duration,
    fut: F,
) -> Result<Value, String> {
    {
        let cache = state.json_cache.lock().await;
        if let Some((v, at)) = cache.get(key) {
            if at.elapsed() < ttl {
                return Ok(v.clone());
            }
        }
    }
    let v = fut.await?;
    {
        let mut cache = state.json_cache.lock().await;
        cache.insert(key.to_string(), (v.clone(), Instant::now()));
        if cache.len() > 512 {
            cache.retain(|_, (_, at)| at.elapsed() < ttl);
        }
        if cache.len() > 1024 {
            cache.clear();
        }
    }
    Ok(v)
}

fn valid_id(id: &str) -> bool {
    (10..=40).contains(&id.len()) && id.chars().all(|c| c.is_ascii_alphanumeric())
}

fn auth_args() -> Option<String> {
    spotify_cookie_arg()
}

// ---------------------------------------------------------------- handlers: info/auth
async fn info() -> Response {
    Json(json!({
        "name": APP_NAME, "version": APP_VERSION, "build": APP_BUILD,
        "maker": APP_MAKER, "description": APP_DESC,
    }))
    .into_response()
}

async fn health() -> Response {
    Json(json!({ "status": true, "app": APP_NAME, "version": APP_VERSION })).into_response()
}

fn validate_email(email: &str) -> Result<String, String> {
    let e = email.trim().to_lowercase();
    if e.len() < 5 || !e.contains('@') || e.rsplit('@').next().map(|d| !d.contains('.')).unwrap_or(true) {
        return Err("format email tidak valid".to_string());
    }
    Ok(e)
}

async fn signup(
    State(state): State<Arc<AppState>>,
    Json(body): Json<AuthBody>,
) -> Response {
    let email = match validate_email(&body.email) {
        Ok(e) => e,
        Err(m) => return err(StatusCode::BAD_REQUEST, m),
    };
    if body.password.len() < 6 {
        return err(StatusCode::BAD_REQUEST, "password minimal 6 karakter");
    }
    match &body.confirm {
        Some(c) if c == &body.password => {}
        _ => return err(StatusCode::BAD_REQUEST, "password dan konfirmasi password tidak sama"),
    }
    let _g = state.db_lock.lock().await;
    let users = load_all_users(&state).await;
    if users.iter().any(|u| u.email == email) {
        return err(StatusCode::CONFLICT, "email sudah terdaftar, silakan masuk");
    }
    let salt = rand_hex(16);
    let user = User {
        id: rand_hex(16),
        name: email.split('@').next().unwrap_or("Pengguna").to_string(),
        password_hash: hash_password(&salt, &body.password),
        salt,
        email: email.clone(),
        created_at: now_secs(),
        liked: Vec::new(),
        playlists: Vec::new(),
        recents: Vec::new(),
        followed_artists: Vec::new(),
        saved_albums: Vec::new(),
    };
    // tulis langsung di dalam lock yang sama
    let file = state.users_dir.join(format!("{}.json", user.id));
    if let Err(e) = fs::write(&file, serde_json::to_string_pretty(&user).unwrap_or_default()).await {
        return err(StatusCode::INTERNAL_SERVER_ERROR, format!("gagal menyimpan pengguna: {e}"));
    }
    let token = rand_hex(32);
    let mut sessions = load_sessions(&state).await;
    sessions.insert(token.clone(), user.id.clone());
    let _ = save_sessions(&state, &sessions).await;
    let mut resp = Json(json!({ "status": true, "user": public_user(&user) })).into_response();
    if let Ok(v) = session_cookie(&token).parse() {
        resp.headers_mut().insert(header::SET_COOKIE, v);
    }
    resp
}

async fn signin(
    State(state): State<Arc<AppState>>,
    Json(body): Json<AuthBody>,
) -> Response {
    let email = body.email.trim().to_lowercase();
    let users = load_all_users(&state).await;
    let user = match users.into_iter().find(|u| u.email == email) {
        Some(u) => u,
        None => return err(StatusCode::UNAUTHORIZED, "email atau password salah"),
    };
    if hash_password(&user.salt, &body.password) != user.password_hash {
        return err(StatusCode::UNAUTHORIZED, "email atau password salah");
    }
    let _g = state.db_lock.lock().await;
    let token = rand_hex(32);
    let mut sessions = load_sessions(&state).await;
    sessions.insert(token.clone(), user.id.clone());
    let _ = save_sessions(&state, &sessions).await;
    let mut resp = Json(json!({ "status": true, "user": public_user(&user) })).into_response();
    if let Ok(v) = session_cookie(&token).parse() {
        resp.headers_mut().insert(header::SET_COOKIE, v);
    }
    resp
}

async fn signout(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Response {
    if let Some(token) = cookie_token(&headers) {
        let _g = state.db_lock.lock().await;
        let mut sessions = load_sessions(&state).await;
        sessions.remove(&token);
        let _ = save_sessions(&state, &sessions).await;
    }
    let mut resp = Json(json!({ "status": true })).into_response();
    if let Ok(v) = format!("{COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0").parse() {
        resp.headers_mut().insert(header::SET_COOKIE, v);
    }
    resp
}

async fn me(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    match current_user(&state, &headers).await {
        Ok(u) => Json(json!({ "status": true, "user": public_user(&u) })).into_response(),
        Err(m) => err(StatusCode::UNAUTHORIZED, m),
    }
}

// ---------------------------------------------------------------- handlers: music
async fn require_user(state: &Arc<AppState>, headers: &HeaderMap) -> Result<User, Response> {
    current_user(state, headers)
        .await
        .map_err(|m| err(StatusCode::UNAUTHORIZED, m))
}

async fn home(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    let st = state.clone();
    match cached(&state, "home", Duration::from_secs(240), async move {
        run_node_require(&st, "home", 60).await
    })
    .await
    {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn browse(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    let st = state.clone();
    match cached(&state, "browse", Duration::from_secs(600), async move {
        run_node_require(&st, "browse", 60).await
    })
    .await
    {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn search(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    let query = q.q.unwrap_or_default();
    if query.trim().is_empty() {
        return err(StatusCode::BAD_REQUEST, "parameter q kosong");
    }
    let key = format!("search:{query}");
    let st = state.clone();
    let cookie = auth_args();
    let qq = query.clone();
    let fut = async move {
        let mut args: Vec<&str> = vec!["search", &qq];
        if let Some(c) = &cookie {
            args.push(c.as_str());
        }
        run_node(&st, &args, 60).await
    };
    match cached(&state, &key, Duration::from_secs(300), fut).await {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn detail(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    let id = q.id.unwrap_or_default();
    let ty = q.r#type.unwrap_or_else(|| "track".to_string());
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    if !["track", "album", "artist", "playlist", "episode", "show"].contains(&ty.as_str()) {
        return err(StatusCode::BAD_REQUEST, "type tidak didukung");
    }
    let uri = format!("spotify:{ty}:{id}");
    let key = format!("detail:{ty}:{id}");
    let st = state.clone();
    let cookie = auth_args();
    let fut = async move {
        let mut args: Vec<&str> = vec!["detail", &uri];
        if let Some(c) = &cookie {
            args.push(c.as_str());
        }
        run_node(&st, &args, 60).await
    };
    match cached(&state, &key, Duration::from_secs(600), fut).await {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn simple_cmd(
    state: &Arc<AppState>,
    headers: &HeaderMap,
    cmd: &str,
    cache_key: &str,
    ttl: u64,
) -> Response {
    if let Err(r) = require_user(state, headers).await {
        return r;
    }
    let st = state.clone();
    let key = cache_key.to_string();
    let cmd_owned = cmd.to_string();
    match cached(state, &key, Duration::from_secs(ttl), async move {
        run_node(&st, &[&cmd_owned], 60).await
    })
    .await
    {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn categories(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    simple_cmd(&state, &headers, "categories", "categories", 600).await
}

async fn featured(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    simple_cmd(&state, &headers, "featured", "featured", 300).await
}

async fn new_releases(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    simple_cmd(&state, &headers, "new-releases", "new-releases", 300).await
}

async fn category(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    let cat = q.q.unwrap_or_default();
    if cat.trim().is_empty() {
        return err(StatusCode::BAD_REQUEST, "parameter q (kategori) kosong");
    }
    let key = format!("category:{cat}");
    let st = state.clone();
    let c = cat.clone();
    match cached(&state, &key, Duration::from_secs(600), async move {
        run_node(&st, &["category", &c], 90).await
    })
    .await
    {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn lyrics(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    let key = format!("lyrics:{id}");
    let st = state.clone();
    let cookie = auth_args();
    let fut = async move {
        let mut args: Vec<&str> = vec!["lyrics", &id];
        if let Some(c) = &cookie {
            args.push(c.as_str());
        }
        let mut v = run_node(&st, &args, 60).await?;
        if let Some(lines) = v.get_mut("lines").and_then(|l| l.as_array_mut()) {
            lines.sort_by_key(|l| {
                l.get("startTimeMs")
                    .and_then(|s| s.as_u64().or_else(|| s.as_f64().map(|f| f as u64)))
                    .unwrap_or(0)
            });
        }
        Ok(v)
    };
    match cached(&state, &key, Duration::from_secs(3600), fut).await {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

const STREAM_TTL_SECS: u64 = 30 * 60;

/// Resolusi URL mp3 penuh (spotify.js download). Urutan: cache memori -> cache disk -> node.
/// `force` melewati kedua cache (dipakai frontend untuk retry bila URL lama sudah mati).
async fn resolve_stream_url(state: &Arc<AppState>, id: &str, force: bool) -> Result<String, String> {
    if !force {
        {
            let cache = state.stream_cache.lock().await;
            if let Some((url, at)) = cache.get(id) {
                if at.elapsed() < Duration::from_secs(STREAM_TTL_SECS) {
                    return Ok(url.clone());
                }
            }
        }
        if let Ok(txt) = fs::read_to_string(state.cache_dir.join(format!("{id}.json"))).await {
            if let Ok(v) = serde_json::from_str::<Value>(&txt) {
                let fresh = v
                    .get("at")
                    .and_then(|a| a.as_u64())
                    .map(|at| now_secs().saturating_sub(at) < STREAM_TTL_SECS)
                    .unwrap_or(false);
                if fresh {
                    if let Some(url) = v.get("download_mp3").and_then(|u| u.as_str()) {
                        if url.starts_with("http") {
                            state
                                .stream_cache
                                .lock()
                                .await
                                .insert(id.to_string(), (url.to_string(), Instant::now()));
                            return Ok(url.to_string());
                        }
                    }
                }
            }
        }
    }
    let v = run_node(state, &["download", id], 120).await?;
    let url = v
        .get("download_mp3")
        .and_then(|u| u.as_str())
        .unwrap_or("")
        .to_string();
    if !url.starts_with("http") {
        return Err("link mp3 tidak ditemukan".to_string());
    }
    state
        .stream_cache
        .lock()
        .await
        .insert(id.to_string(), (url.clone(), Instant::now()));
    let _ = fs::write(
        state.cache_dir.join(format!("{id}.json")),
        json!({ "download_mp3": url, "at": now_secs() }).to_string(),
    )
    .await;
    Ok(url)
}

/// Audio penuh: resolusi lewat spotify.js download -> redirect mp3.
async fn stream(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Query(q): Query<Q>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    let force = q.fresh.as_deref() == Some("1");
    match resolve_stream_url(&state, &id, force).await {
        Ok(url) => Redirect::temporary(&url).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

/// Resolusi URL mp3 sebagai JSON (dipakai player web/native untuk retry & prefetch).
async fn stream_url(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Query(q): Query<Q>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    let force = q.fresh.as_deref() == Some("1");
    match resolve_stream_url(&state, &id, force).await {
        Ok(url) => Json(json!({ "status": true, "url": url })).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

/// Fallback hanya jika audio penuh gagal diresolusi.
async fn preview(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Response {
    if let Err(r) = require_user(&state, &headers).await {
        return r;
    }
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    match run_node(&state, &["preview", &id], 60).await {
        Ok(v) => {
            let url = v.get("preview").and_then(|u| u.as_str()).unwrap_or("");
            if url.starts_with("http") {
                Redirect::temporary(url).into_response()
            } else {
                err(StatusCode::BAD_GATEWAY, "preview tidak tersedia")
            }
        }
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

// ---------------------------------------------------------------- handlers: library
async fn library(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    match current_user(&state, &headers).await {
        Ok(u) => Json(json!({ "status": true, "user": public_user(&u) })).into_response(),
        Err(m) => err(StatusCode::UNAUTHORIZED, m),
    }
}

async fn toggle_like(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<TrackBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    if !valid_id(&body.track.id) {
        return err(StatusCode::BAD_REQUEST, "id track tidak valid");
    }
    if let Some(pos) = user.liked.iter().position(|t| t.id == body.track.id) {
        user.liked.remove(pos);
    } else {
        user.liked.insert(0, body.track.clone());
    }
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn create_playlist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<CreatePlaylistBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let name = body.name.trim().to_string();
    if name.is_empty() || name.len() > 100 {
        return err(StatusCode::BAD_REQUEST, "nama playlist tidak valid (1-100 karakter)");
    }
    let pl = Playlist {
        id: rand_hex(16),
        name,
        description: body.description,
        tracks: Vec::new(),
        created_at: now_secs(),
    };
    user.playlists.push(pl);
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn add_to_playlist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(pid): Path<String>,
    Json(body): Json<TrackBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let pl = match user.playlists.iter_mut().find(|p| p.id == pid) {
        Some(p) => p,
        None => return err(StatusCode::NOT_FOUND, "playlist tidak ditemukan"),
    };
    if !pl.tracks.iter().any(|t| t.id == body.track.id) {
        pl.tracks.push(body.track.clone());
    }
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn remove_from_playlist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path((pid, tid)): Path<(String, String)>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let pl = match user.playlists.iter_mut().find(|p| p.id == pid) {
        Some(p) => p,
        None => return err(StatusCode::NOT_FOUND, "playlist tidak ditemukan"),
    };
    pl.tracks.retain(|t| t.id != tid);
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn delete_playlist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(pid): Path<String>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    user.playlists.retain(|p| p.id != pid);
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn add_recent(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<TrackBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    if !valid_id(&body.track.id) {
        return err(StatusCode::BAD_REQUEST, "id track tidak valid");
    }
    user.recents.retain(|t| t.id != body.track.id);
    user.recents.insert(0, body.track.clone());
    user.recents.truncate(50);
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn rename_playlist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(pid): Path<String>,
    Json(body): Json<RenamePlaylistBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let name = body.name.trim().to_string();
    if name.is_empty() || name.len() > 100 {
        return err(StatusCode::BAD_REQUEST, "nama playlist tidak valid (1-100 karakter)");
    }
    let pl = match user.playlists.iter_mut().find(|p| p.id == pid) {
        Some(p) => p,
        None => return err(StatusCode::NOT_FOUND, "playlist tidak ditemukan"),
    };
    pl.name = name;
    if let Some(d) = body.description {
        pl.description = d.chars().take(300).collect();
    }
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn toggle_follow_artist(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<FollowArtistBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    if !valid_id(&body.artist.id) {
        return err(StatusCode::BAD_REQUEST, "id artis tidak valid");
    }
    if let Some(pos) = user.followed_artists.iter().position(|a| a.id == body.artist.id) {
        user.followed_artists.remove(pos);
    } else {
        user.followed_artists.push(body.artist.clone());
    }
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

async fn toggle_save_album(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<SaveAlbumBody>,
) -> Response {
    let _g = state.db_lock.lock().await;
    let mut user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    if !valid_id(&body.album.id) {
        return err(StatusCode::BAD_REQUEST, "id album tidak valid");
    }
    if let Some(pos) = user.saved_albums.iter().position(|a| a.id == body.album.id) {
        user.saved_albums.remove(pos);
    } else {
        user.saved_albums.push(body.album.clone());
    }
    match save_user_inner(&state, &user).await {
        Ok(()) => Json(json!({ "status": true, "user": public_user(&user) })).into_response(),
        Err(e) => err(StatusCode::INTERNAL_SERVER_ERROR, e),
    }
}

/// Perintah node dua-argumen: <cmd> spotify:<type>:<id>
async fn node_uri_cmd(
    state: &Arc<AppState>,
    headers: &HeaderMap,
    cmd: &str,
    ty: &str,
    ttl: u64,
    q: &Q,
) -> Response {
    if let Err(r) = require_user(state, headers).await {
        return r;
    }
    let id = q.id.clone().unwrap_or_default();
    if !valid_id(&id) {
        return err(StatusCode::BAD_REQUEST, "id tidak valid");
    }
    let uri = format!("spotify:{ty}:{id}");
    let key = format!("{cmd}:{ty}:{id}");
    let st = state.clone();
    let cmd_owned = cmd.to_string();
    match cached(state, &key, Duration::from_secs(ttl), async move {
        run_node(&st, &[&cmd_owned, &uri], 90).await
    })
    .await
    {
        Ok(v) => Json(v).into_response(),
        Err(m) => err(StatusCode::BAD_GATEWAY, m),
    }
}

async fn artist_related(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    node_uri_cmd(&state, &headers, "artist-related", "artist", 600, &q).await
}

async fn artist_radio(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    node_uri_cmd(&state, &headers, "recommendations", "artist", 300, &q).await
}

async fn artist_albums_all(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<Q>,
) -> Response {
    node_uri_cmd(&state, &headers, "artist-albums", "artist", 600, &q).await
}

// ---------------------------------------------------------------- handlers: listen together
fn room_code() -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    let mut rng = rand::thread_rng();
    (0..6)
        .map(|_| CHARS[rng.gen_range(0..CHARS.len())] as char)
        .collect()
}

fn room_expected_pos(room: &Room, now: u64) -> i64 {
    if room.playing {
        room.position_ms + (now.saturating_sub(room.updated_at) as i64)
    } else {
        room.position_ms
    }
}

fn room_snapshot(room: &Room) -> RoomSnapshot {
    RoomSnapshot {
        code: room.code.clone(),
        host_id: room.host_id.clone(),
        host_name: room.host_name.clone(),
        track: room.track.clone(),
        playing: room.playing,
        position_ms: room_expected_pos(room, now_ms()),
        updated_at: room.updated_at,
        version: room.version,
        members: room.members.values().cloned().collect(),
    }
}

/// Perbarui kehadiran anggota, buang yang stale (>45 dtk), alihkan host bila perlu.
fn room_touch(room: &mut Room, user: &User) {
    let now = now_ms();
    room.members.retain(|_, m| now.saturating_sub(m.last_seen) < 45_000);
    room.members.insert(
        user.id.clone(),
        RoomMember {
            user_id: user.id.clone(),
            name: user.name.clone(),
            last_seen: now,
        },
    );
    if !room.members.contains_key(&room.host_id) {
        if let Some(next) = room.members.values().next().cloned() {
            room.host_id = next.user_id;
            room.host_name = next.name;
        }
    }
}

fn norm_code(code: &str) -> String {
    code.trim().to_uppercase()
}

async fn create_room(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<CreateRoomBody>,
) -> Response {
    let user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    if let Some(t) = &body.track {
        if !valid_id(&t.id) {
            return err(StatusCode::BAD_REQUEST, "id track tidak valid");
        }
    }
    let mut rooms = state.rooms.lock().await;
    let mut code = room_code();
    for _ in 0..10 {
        if !rooms.contains_key(&code) {
            break;
        }
        code = room_code();
    }
    let now = now_ms();
    let mut members = HashMap::new();
    members.insert(
        user.id.clone(),
        RoomMember {
            user_id: user.id.clone(),
            name: user.name.clone(),
            last_seen: now,
        },
    );
    let has_track = body.track.is_some();
    let room = Room {
        code: code.clone(),
        host_id: user.id.clone(),
        host_name: user.name.clone(),
        track: body.track,
        playing: has_track,
        position_ms: body.position_ms.unwrap_or(0).max(0),
        updated_at: now,
        version: 1,
        members,
    };
    let snap = room_snapshot(&room);
    rooms.insert(code, room);
    Json(json!({ "status": true, "room": snap })).into_response()
}

async fn join_room(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<JoinRoomBody>,
) -> Response {
    let user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let code = norm_code(&body.code);
    if code.len() != 6 {
        return err(StatusCode::BAD_REQUEST, "kode room harus 6 karakter");
    }
    let mut rooms = state.rooms.lock().await;
    let room = match rooms.get_mut(&code) {
        Some(r) => r,
        None => return err(StatusCode::NOT_FOUND, "kode room tidak ditemukan"),
    };
    room_touch(room, &user);
    let snap = room_snapshot(room);
    Json(json!({ "status": true, "room": snap })).into_response()
}

async fn room_refresh(
    state: &Arc<AppState>,
    headers: &HeaderMap,
    code_raw: &str,
) -> Result<RoomSnapshot, Response> {
    let user = match current_user(state, headers).await {
        Ok(u) => u,
        Err(m) => return Err(err(StatusCode::UNAUTHORIZED, m)),
    };
    let code = norm_code(code_raw);
    let mut rooms = state.rooms.lock().await;
    let room = match rooms.get_mut(&code) {
        Some(r) => r,
        None => return Err(err(StatusCode::NOT_FOUND, "room tidak ditemukan")),
    };
    room_touch(room, &user);
    if !room.members.contains_key(&user.id) {
        return Err(err(StatusCode::FORBIDDEN, "kamu belum bergabung di room ini"));
    }
    Ok(room_snapshot(room))
}

async fn get_room(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Response {
    match room_refresh(&state, &headers, &code).await {
        Ok(snap) => Json(json!({ "status": true, "room": snap })).into_response(),
        Err(r) => r,
    }
}

async fn room_heartbeat(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Response {
    get_room(State(state), headers, Path(code)).await
}

async fn room_control(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(code): Path<String>,
    Json(body): Json<ControlBody>,
) -> Response {
    let user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let code = norm_code(&code);
    let mut rooms = state.rooms.lock().await;
    let room = match rooms.get_mut(&code) {
        Some(r) => r,
        None => return err(StatusCode::NOT_FOUND, "room tidak ditemukan"),
    };
    room_touch(room, &user);
    if user.id != room.host_id {
        return err(StatusCode::FORBIDDEN, "hanya host yang bisa mengontrol room");
    }
    let now = now_ms();
    let expected = room_expected_pos(room, now);
    match body.action.as_str() {
        "play" => {
            room.position_ms = body.position_ms.unwrap_or(expected).max(0);
            room.playing = true;
        }
        "pause" => {
            room.position_ms = body.position_ms.unwrap_or(expected).max(0);
            room.playing = false;
        }
        "seek" => {
            room.position_ms = body.position_ms.unwrap_or(expected).max(0);
        }
        "track" => {
            let t = match body.track {
                Some(t) if valid_id(&t.id) => t,
                _ => return err(StatusCode::BAD_REQUEST, "track tidak valid"),
            };
            room.track = Some(t);
            room.position_ms = body.position_ms.unwrap_or(0).max(0);
            room.playing = true;
        }
        other => {
            return err(StatusCode::BAD_REQUEST, format!("aksi tidak dikenal: {other}"));
        }
    }
    room.updated_at = now;
    room.version += 1;
    let snap = room_snapshot(room);
    Json(json!({ "status": true, "room": snap })).into_response()
}

async fn room_leave(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Path(code): Path<String>,
) -> Response {
    let user = match current_user(&state, &headers).await {
        Ok(u) => u,
        Err(m) => return err(StatusCode::UNAUTHORIZED, m),
    };
    let code = norm_code(&code);
    let mut rooms = state.rooms.lock().await;
    let mut delete_room = false;
    if let Some(room) = rooms.get_mut(&code) {
        room_touch(room, &user);
        room.members.remove(&user.id);
        if room.members.is_empty() {
            delete_room = true;
        } else if room.host_id == user.id {
            if let Some(next) = room.members.values().next().cloned() {
                room.host_id = next.user_id;
                room.host_name = next.name;
            }
        }
    }
    if delete_room {
        rooms.remove(&code);
    }
    Json(json!({ "status": true })).into_response()
}

// ---------------------------------------------------------------- public API
// Dipakai oleh binary web (`musically`) dan shell native Tauri (Windows/Android,
// backend jalan in-process di dalam aplikasi — tanpa proses anak, tanpa terminal).

/// Aset statis yang disematkan ke binary (index/style/app/ikon/PWA + spotify.js
/// untuk fallback Node di desktop). Di proyek dev, file di disco selalu menang.
const EMBEDDED_STATIC: &[(&str, &[u8])] = &[
    ("index.html", include_bytes!("../static/index.html")),
    ("style.css", include_bytes!("../static/style.css")),
    ("app.js", include_bytes!("../static/app.js")),
    ("icons.svg", include_bytes!("../static/icons.svg")),
    ("manifest.webmanifest", include_bytes!("../static/manifest.webmanifest")),
    ("sw.js", include_bytes!("../static/sw.js")),
    ("icons/pwa-192.png", include_bytes!("../static/icons/pwa-192.png")),
    ("icons/pwa-512.png", include_bytes!("../static/icons/pwa-512.png")),
    ("icons/pwa-maskable-512.png", include_bytes!("../static/icons/pwa-maskable-512.png")),
    ("icons/apple-touch-icon.png", include_bytes!("../static/icons/apple-touch-icon.png")),
];
const EMBEDDED_SPOTIFY_JS: &[u8] = include_bytes!("../spotify.js");

/// Tulis aset tersemat ke `root` hanya bila belum ada (tidak menimpa file dev).
pub fn ensure_embedded_assets(root: &std::path::Path) {
    let static_dir = root.join("static");
    for (rel, bytes) in EMBEDDED_STATIC {
        let dest = static_dir.join(rel);
        if !dest.exists() {
            if let Some(parent) = dest.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let _ = std::fs::write(&dest, bytes);
        }
    }
    let sj = root.join("spotify.js");
    if !sj.exists() {
        let _ = std::fs::write(&sj, EMBEDDED_SPOTIFY_JS);
    }
}

/// Tentukan folder akar aplikasi (static/, database/, spotify.js).
/// Urutan: env MUSICALY_DIR > explicit > cwd proyek > folder exe (portable bila bisa ditulis)
/// > %LOCALAPPDATA%/Musically (instalasi setup di Program Files).
pub fn resolve_root(explicit: Option<PathBuf>) -> PathBuf {
    if let Ok(d) = std::env::var("MUSICALY_DIR") {
        let p = PathBuf::from(d);
        if p.is_absolute() {
            return p;
        }
        return std::env::current_dir().unwrap_or_default().join(p);
    }
    if let Some(p) = explicit {
        if p.is_absolute() {
            return p;
        }
        return std::env::current_dir().unwrap_or_default().join(p);
    }
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    if cwd.join("static").join("index.html").exists() {
        return cwd;
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            let dir = dir.to_path_buf();
            if dir.join("static").join("index.html").exists() {
                return dir;
            }
            // portable: folder exe bisa ditulis -> database hidup di samping exe
            let probe = dir.join("database").join("user");
            if std::fs::create_dir_all(&probe).is_ok() {
                return dir;
            }
        }
    }
    if let Ok(base) = std::env::var("LOCALAPPDATA") {
        return PathBuf::from(base).join("Musically");
    }
    if let Ok(home) = std::env::var("HOME") {
        return PathBuf::from(home).join(".local").join("share").join("musically");
    }
    cwd
}

/// Buat state aplikasi untuk `root` (membuat database/user & database/cache).
pub fn make_state(root: PathBuf) -> Arc<AppState> {
    let users_dir = root.join("database").join("user");
    let cache_dir = root.join("database").join("cache");
    let _ = std::fs::create_dir_all(&users_dir);
    let _ = std::fs::create_dir_all(&cache_dir);
    Arc::new(AppState {
        root,
        users_dir,
        cache_dir,
        json_cache: Arc::new(Mutex::new(HashMap::new())),
        stream_cache: Arc::new(Mutex::new(HashMap::new())),
        db_lock: Arc::new(Mutex::new(())),
        rooms: Arc::new(Mutex::new(HashMap::new())),
    })
}

/// Router Axum aplikasi (API + static). Dipakai binary web maupun shell native.
pub fn router(state: Arc<AppState>) -> Router {
    let root = state.root.clone();
    Router::new()
        .route("/api/info", get(info))
        .route("/api/health", get(health))
        .route("/api/auth/signup", post(signup))
        .route("/api/auth/signin", post(signin))
        .route("/api/auth/signout", post(signout))
        .route("/api/auth/me", get(me))
        .route("/api/home", get(home))
        .route("/api/browse", get(browse))
        .route("/api/search", get(search))
        .route("/api/detail", get(detail))
        .route("/api/categories", get(categories))
        .route("/api/featured", get(featured))
        .route("/api/new-releases", get(new_releases))
        .route("/api/category", get(category))
        .route("/api/lyrics/{id}", get(lyrics))
        .route("/api/stream/{id}", get(stream))
        .route("/api/stream-url/{id}", get(stream_url))
        .route("/api/preview/{id}", get(preview))
        .route("/api/artist-related", get(artist_related))
        .route("/api/artist-radio", get(artist_radio))
        .route("/api/artist-albums", get(artist_albums_all))
        .route("/api/room/create", post(create_room))
        .route("/api/room/join", post(join_room))
        .route("/api/room/{code}", get(get_room))
        .route("/api/room/{code}/heartbeat", post(room_heartbeat))
        .route("/api/room/{code}/control", post(room_control))
        .route("/api/room/{code}/leave", post(room_leave))
        .route("/api/library", get(library))
        .route("/api/library/follow-artist", post(toggle_follow_artist))
        .route("/api/library/save-album", post(toggle_save_album))
        .route("/api/library/playlists/{id}/rename", post(rename_playlist))
        .route("/api/library/like", post(toggle_like))
        .route("/api/library/recent", post(add_recent))
        .route("/api/library/playlists", post(create_playlist))
        .route("/api/library/playlists/{id}/tracks", post(add_to_playlist))
        .route(
            "/api/library/playlists/{id}/tracks/{tid}",
            delete(remove_from_playlist),
        )
        .route("/api/library/playlists/{id}", delete(delete_playlist))
        .fallback_service(
            ServeDir::new(root.join("static"))
                .fallback(ServeFile::new(root.join("static").join("index.html"))),
        )
        .layer(
            CorsLayer::new()
                .allow_origin(Any)
                .allow_methods(Any)
                .allow_headers(Any),
        )
        .layer(SetResponseHeaderLayer::overriding(
            axum::http::header::CACHE_CONTROL,
            axum::http::HeaderValue::from_static("no-cache, must-revalidate"),
        ))
        .with_state(state)
}

/// Jalankan server web (binary `musically`). Membaca PORT/MUSICALY_HOST dari env.
pub async fn run(root: PathBuf) {
    ensure_embedded_assets(&root);
    let state = make_state(root.clone());
    let app = router(state);
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);
    let host = std::env::var("MUSICALY_HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
    let addr = format!("{host}:{port}");
    let listener = tokio::net::TcpListener::bind(&addr).await.expect("bind gagal");
    println!("==================================================");
    println!(" {APP_NAME} {APP_VERSION} (build {APP_BUILD}) — {APP_MAKER}");
    println!(" root       : {}", root.display());
    println!(" user db    : database/user/");
    println!(" buka       : http://{addr}");
    println!(" tunnel     : cloudflared tunnel --url http://127.0.0.1:{port}  (gratis, lihat scripts/tunnel.ps1)");
    println!("==================================================");
    axum::serve(listener, app).await.expect("server berhenti");
}
