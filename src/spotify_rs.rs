//! Klien Spotify native (Rust) — porting setia dari `spotify.js` (karya IzzXd)
//! agar Musically bisa full-stack native di Windows & Android tanpa Node.js.
//! Bila klien ini gagal, backend tetap punya jalur fallback Node (di desktop).
//! Output JSON diselaraskan persis dengan bentuk luaran spotify.js (wrap()).

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use hmac::{Hmac, Mac};
use reqwest::header::{HeaderMap, HeaderValue, ACCEPT, AUTHORIZATION, COOKIE, ORIGIN, REFERER, USER_AGENT};
use serde_json::{json, Map, Value};
use sha1::Sha1;
use std::collections::{HashMap, HashSet};
use std::sync::Mutex as StdMutex;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tokio::sync::Mutex as TokioMutex;

const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
const SALURAN: &str = "https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325";
const DEFAULT_SP_DC: &str = "AQAewJkQRCMCFW8MvgBpzEEamLpQewo2MZjoGSs7FEQwyVJwmED5RTu9owjqTuhIdDOQrCCwsG0WsZtYRUKnUtIJYDfopaFwtUquQnDSkvBQv_dP1sOsrqcElggyTxAa3uE3KyJCwl7dcjUoFDniRFS9C5O1F1gmMuauPmvQvM3F_c2Mc7QQfdWcQ3sKIYkKWBerJu5SmDz6hpnJDw";
const DEFAULT_SEARCH_HASH: &str = "dd4baf2c2759133c5422531bda654eadd8363589991778e0496abb8b9d9a40bc";
const SPOTIDOWN_BASE: &str = "https://spotidown.app";
const SPOTIDOWN_REFERER: &str = "https://spotidown.app/en7";
const IKYY_PROXY_URL: &str = "https://api.ikyyxd.my.id/v2l/proxy-free/ikyy-xsample";
const PROXYSCRAPE_URL: &str = "https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&proxy_format=protocolipport&format=text&protocol=socks5&timeout=5000";

const PF_HASH: &[(&str, &str)] = &[
    ("getTrack", "e7b1bf4e95cb3d733d48b442f93006e9712fd504e8b88d7a82e6e3bac9306a6b"),
    ("getAlbum", "0b6ce3511e1b02e4a40fa95440f992acbe85080eb308af9194322d708fc1914f"),
    ("queryArtistOverview", "eafb1620d783ece118e72fbfede2b0064483e029d3c1aafafa1c2de0e25a89e7"),
    ("fetchPlaylist", "9d10e82a075b6d371a5a8161fc8b1b802ca55971d52bb79d127a0251a432c57e"),
    ("queryShowMetadataV2", "7bf63b90dd8f0390e0973bf9ad40ee340732153ee45d942d251183aaa35d4714"),
    ("getEpisodeOrChapter", "ba44ed60ac53e1dee63e6a9afd961ed14ecfd222fe5a1c0d8864172be1508266"),
    ("queryPodcastEpisodes", "7bf63b90dd8f0390e0973bf9ad40ee340732153ee45d942d251183aaa35d4714"),
    ("home", "b15801631eddd11480e2ffff75f2e7e68678c3f2fa4e9893829ee6b7dff1ff0b"),
    ("browseAll", "dbd8b55e09a58afc52eab438bc228ba28fd72ac2f2148c6c26354980e4579001"),
    ("queryArtistDiscographyAll", "5e07d323febb57b4a56a42abbf781490e58764aa45feb6e3dc0591564fc56599"),
    ("queryArtistRelated", "3d031d6cb22a2aa7c8d203d49b49df731f58b1e2799cc38d9876d58771aa66f3"),
];

const TOTP_CIPHERS: &[(u32, &[u8])] = &[
    (59, &[123, 105, 79, 70, 110, 59, 52, 125, 60, 49, 80, 70, 89, 75, 80, 86, 63, 53, 123, 37, 117, 49, 52, 93, 77, 62, 47, 86, 48, 104, 68, 72]),
    (60, &[79, 109, 69, 123, 90, 65, 46, 74, 94, 34, 58, 48, 70, 71, 92, 85, 122, 63, 91, 64, 87, 87]),
    (61, &[44, 55, 47, 42, 70, 40, 34, 114, 76, 74, 50, 111, 120, 97, 75, 76, 94, 102, 43, 69, 49, 120, 118, 80, 64, 78]),
];

// ---------------------------------------------------------------- util JSON
fn get<'a>(v: &'a Value, path: &str) -> Option<&'a Value> {
    let mut cur = v;
    for part in path.split('/') {
        if part.is_empty() { continue; }
        cur = cur.get(part)?;
    }
    Some(cur)
}
fn gs(v: &Value, path: &str) -> Option<String> {
    get(v, path).and_then(|x| x.as_str().map(|s| s.to_string()))
}
fn gu(v: &Value, path: &str) -> Option<u64> {
    get(v, path).and_then(|x| x.as_u64().or_else(|| x.as_f64().map(|f| f as u64)))
}
fn gb(v: &Value, path: &str) -> bool {
    get(v, path).and_then(|x| x.as_bool()).unwrap_or(false)
}
fn arr<'a>(v: &'a Value, path: &str) -> Vec<&'a Value> {
    get(v, path).and_then(|x| x.as_array()).map(|a| a.iter().collect()).unwrap_or_default()
}
fn wrap(start: Instant, mut data: Value) -> Value {
    let mut m = Map::new();
    m.insert("Creator".into(), Value::String("IzzXd".into()));
    m.insert("Saluran".into(), Value::String(SALURAN.into()));
    m.insert("time".into(), Value::String(format!("{}ms", start.elapsed().as_millis())));
    m.insert("status".into(), Value::Bool(true));
    if let Value::Object(d) = data.take() {
        for (k, v) in d { if !m.contains_key(&k) { m.insert(k, v); } }
    }
    Value::Object(m)
}
fn uri_id(uri: &str) -> Option<String> {
    let parts: Vec<&str> = uri.split(':').collect();
    if parts.len() >= 3 && parts[0] == "spotify" {
        let id = parts[2];
        if !id.is_empty() && id.chars().all(|c| c.is_ascii_alphanumeric()) {
            return Some(id.to_string());
        }
    }
    None
}
fn uri_id_of(v: &Value) -> Option<String> {
    v.as_str().and_then(uri_id)
}
fn parse_id(input: &str) -> Option<(String, String)> {
    let s = input.trim();
    if let Some(idx) = s.find("open.spotify.com/") {
        let rest = &s[idx + "open.spotify.com/".len()..];
        let segs: Vec<&str> = rest.split('/').collect();
        // segmen bisa "intl-id" di awal
        let mut i = 0;
        while i < segs.len() && segs[i].starts_with("intl-") { i += 1; }
        if i + 1 < segs.len() {
            let ty = segs[i];
            let id = segs[i + 1];
            if ["track", "album", "artist", "playlist", "episode", "show"].contains(&ty)
                && !id.is_empty() && id.chars().all(|c| c.is_ascii_alphanumeric()) {
                return Some((ty.to_string(), id.to_string()));
            }
        }
        return None;
    }
    if let Some(rest) = s.strip_prefix("spotify:") {
        let parts: Vec<&str> = rest.split(':').collect();
        if parts.len() == 2 && !parts[1].is_empty() {
            return Some((parts[0].to_string(), parts[1].to_string()));
        }
        return None;
    }
    if s.len() == 22 && s.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Some(("track".to_string(), s.to_string()));
    }
    None
}
fn best_img(sources: Option<&Value>) -> Option<String> {
    let list = sources?.as_array()?;
    let mut best: Option<(i64, String)> = None;
    for s in list {
        if let Some(u) = s.get("url").and_then(|x| x.as_str()) {
            let w = s.get("width").and_then(|x| x.as_i64()).unwrap_or(0);
            if best.as_ref().map(|(bw, _)| w > *bw).unwrap_or(true) {
                best = Some((w, u.to_string()));
            }
        }
    }
    best.map(|(_, u)| u)
}
fn find_between(hay: &str, needle: &str, from: usize) -> Option<String> {
    let seg = hay.get(from..)?;
    let i = seg.find(needle)?;
    let rest = &seg[i + needle.len()..];
    let end = rest.find('"')?;
    Some(rest[..end].to_string())
}

// ---------------------------------------------------------------- HTTP/token
fn http_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(30))
        .cookie_store(true)
        .user_agent(UA)
        .build()
        .map_err(|e| format!("gagal membuat http client: {e}"))
}
fn base_headers() -> HeaderMap {
    let mut h = HeaderMap::new();
    h.insert(USER_AGENT, HeaderValue::from_static(UA));
    h
}
fn now_secs() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

static TOKEN_CACHE: StdMutex<Option<(String, Instant)>> = StdMutex::new(None);
static SEARCH_HASH: StdMutex<Option<String>> = StdMutex::new(None);

fn cache_token(t: &str) {
    if let Ok(mut g) = TOKEN_CACHE.lock() {
        *g = Some((t.to_string(), Instant::now()));
    }
}
fn cached_token() -> Option<String> {
    if let Ok(g) = TOKEN_CACHE.lock() {
        if let Some((t, at)) = g.as_ref() {
            if at.elapsed() < Duration::from_secs(1800) {
                return Some(t.clone());
            }
        }
    }
    None
}

fn normalize_cookie(raw: &str) -> String {
    let v = raw.trim();
    if v.is_empty() { return String::new(); }
    if let Ok(arr) = serde_json::from_str::<Value>(v) {
        if let Some(list) = arr.as_array() {
            for c in list {
                if c.get("name").and_then(|x| x.as_str()) == Some("sp_dc") {
                    if let Some(val) = c.get("value").and_then(|x| x.as_str()) {
                        return format!("sp_dc={val}");
                    }
                }
            }
        }
    }
    if let Some(i) = v.find("sp_dc=") {
        let rest = &v[i + 6..];
        let end = rest.find(|c: char| c == ';' || c.is_whitespace()).unwrap_or(rest.len());
        return format!("sp_dc={}", &rest[..end]);
    }
    format!("sp_dc={v}")
}

fn totp_code(ver: u32, server_time: u64) -> String {
    let cipher = TOTP_CIPHERS.iter().find(|(v, _)| *v == ver).map(|(_, c)| *c).unwrap_or(&[]);
    // JS: key = Buffer.from(cipher.map((e,t)=>e^((t%33)+9)).join(''),'utf8')
    //     -> INI STRING DECIMAL yang di-join, lalu byte UTF-8-nya jadi kunci HMAC.
    let joined: String = cipher.iter().enumerate()
        .map(|(i, e)| (e ^ (((i % 33) + 9) as u8)).to_string())
        .collect::<Vec<_>>().join("");
    let counter = (server_time / 30).to_be_bytes();
    let mut mac = Hmac::<Sha1>::new_from_slice(joined.as_bytes()).expect("hmac key");
    mac.update(&counter);
    let h = mac.finalize().into_bytes();
    let o = (h[19] & 15) as usize;
    let code = ((h[o] as u32 & 127) << 24)
        | ((h[o + 1] as u32) << 16)
        | ((h[o + 2] as u32) << 8)
        | (h[o + 3] as u32);
    format!("{:06}", code % 1_000_000)
}

fn parse_http_date(s: &str) -> Option<u64> {
    // "Wed, 21 Oct 2015 07:28:00 GMT"
    let months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let parts: Vec<&str> = s.split_whitespace().collect();
    if parts.len() < 4 { return None; }
    let day: u64 = parts[1].parse().ok()?;
    let mon = months.iter().position(|m| *m == parts[2])? as u64 + 1;
    let year: u64 = parts[3].parse().ok()?;
    let hms: Vec<u64> = parts[4].split(':').filter_map(|x| x.parse().ok()).collect();
    if hms.len() < 3 { return None; }
    // days since epoch (algoritma sipil Howard Hinnant)
    let y = if mon <= 2 { year as i64 - 1 } else { year as i64 };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let mp = if mon > 2 { mon - 3 } else { mon + 9 } as i64;
    let doy = (153 * mp + 2) / 5 + day as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let days = era * 146097 + doe - 719468;
    Some((days * 86400 + hms[0] as i64 * 3600 + hms[1] as i64 * 60 + hms[2] as i64) as u64)
}

async fn cookie_token(client: &reqwest::Client, raw_cookie: &str) -> Result<String, String> {
    let cookie = normalize_cookie(if raw_cookie.trim().is_empty() { DEFAULT_SP_DC } else { raw_cookie });
    if cookie.is_empty() { return Ok(String::new()); }
    let mut server_time = now_secs();
    if let Ok(r) = client.head("https://open.spotify.com/").send().await {
        if let Some(d) = r.headers().get("date").and_then(|v| v.to_str().ok()) {
            if let Some(t) = parse_http_date(d) { server_time = t; }
        }
    }
    let mut versions: Vec<u32> = TOTP_CIPHERS.iter().map(|(v, _)| *v).collect();
    versions.sort_unstable_by(|a, b| b.cmp(a));
    for ver in versions {
        for reason in ["transport", "init"] {
            let otp = totp_code(ver, server_time);
            let url = format!(
                "https://open.spotify.com/api/token?reason={reason}&productType=web-player&totp={otp}&totpServer={otp}&totpVer={ver}"
            );
            let mut h = base_headers();
            h.insert(COOKIE, HeaderValue::from_str(&cookie).map_err(|e| e.to_string())?);
            h.insert(ACCEPT, HeaderValue::from_static("application/json"));
            h.insert(REFERER, HeaderValue::from_static("https://open.spotify.com/"));
            h.insert("App-Platform", HeaderValue::from_static("WebPlayer"));
            if let Ok(r) = client.get(&url).headers(h).send().await {
                if r.status().is_success() {
                    let txt = r.text().await.unwrap_or_default();
                    if !txt.contains("\"isAnonymous\":true") && !txt.contains("\"isAnonymous\": true") {
                        if let Some(i) = txt.find("\"accessToken\"") {
                            if let Some(tok) = find_between(&txt, "\"accessToken\"", i) {
                                // find_between mencari '"' sesudah needle; token sesudah ':' —
                                // ambil dengan cara yang sama seperti JS (regex sederhana).
                                let _ = tok;
                            }
                            // ambil nilai setelah ':' secara manual:
                            let colon = txt[i + "\"accessToken\"".len()..].find(':').map(|c| i + "\"accessToken\"".len() + c);
                            if let Some(c) = colon {
                                let rest = txt[c + 1..].trim_start();
                                if let Some(stripped) = rest.strip_prefix('"') {
                                    if let Some(end) = stripped.find('"') {
                                        let tok = stripped[..end].to_string();
                                        if !tok.is_empty() {
                                            cache_token(&tok);
                                            return Ok(tok);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    Err("gagal ambil access token spotify dari cookie, cookie mungkin kedaluwarsa".into())
}

fn env_cookie() -> String {
    std::env::var("SPOTIFY_COOKIE").unwrap_or_default()
}
fn env_token() -> String {
    std::env::var("SPOTIFY_TOKEN").unwrap_or_default()
}

async fn resolve_token(client: &reqwest::Client) -> Result<String, String> {
    let tok = env_token();
    if !tok.trim().is_empty() { return Ok(tok.trim().to_string()); }
    if let Some(t) = cached_token() { return Ok(t); }
    let cookie = env_cookie();
    let explicit = !cookie.trim().is_empty();
    match cookie_token(client, &cookie).await {
        Ok(t) => Ok(t),
        Err(e) => {
            if explicit { Err(e) } else { Ok(String::new()) }
        }
    }
}

async fn embed(client: &reqwest::Client, ty: &str, id: &str) -> Result<(Value, String), String> {
    let url = format!("https://open.spotify.com/embed/{ty}/{id}");
    let r = client.get(&url).send().await.map_err(|e| format!("gagal fetch embed spotify: {e}"))?;
    if !r.status().is_success() {
        return Err(format!("HTTP {} dari spotify embed", r.status().as_u16()));
    }
    let html = r.text().await.map_err(|e| e.to_string())?;
    let token = find_between(&html, "\"accessToken\":\"", 0).unwrap_or_default();
    let start = html.find("__NEXT_DATA__").ok_or("data embed tidak ditemukan")?;
    let gt = html[start..].find('>').ok_or("data embed tidak ditemukan")? + start + 1;
    let end = html[gt..].find("</script>").ok_or("data embed tidak ditemukan")? + gt;
    let d: Value = serde_json::from_str(&html[gt..end]).map_err(|e| format!("parse embed gagal: {e}"))?;
    let entity = get(&d, "props/pageProps/state/data/entity").cloned().unwrap_or(Value::Null);
    Ok((entity, token))
}

async fn guest_token(client: &reqwest::Client) -> Result<String, String> {
    let (_, token) = embed(client, "track", "4cOdK2wGLETKBW3PvgPWqT").await?;
    if token.is_empty() {
        return Err("token guest spotify tidak ditemukan di embed".into());
    }
    Ok(token)
}

async fn token_or_guest(client: &reqwest::Client) -> Result<String, String> {
    let t = resolve_token(client).await?;
    if !t.is_empty() { return Ok(t); }
    guest_token(client).await
}

fn pf_hash(op: &str) -> &'static str {
    PF_HASH.iter().find(|(k, _)| *k == op).map(|(_, v)| *v).unwrap_or("")
}

async fn pf(client: &reqwest::Client, op: &str, variables: Value) -> Result<Value, String> {
    let token = token_or_guest(client).await?;
    let ext = json!({ "persistedQuery": { "version": 1, "sha256Hash": pf_hash(op) } });
    let mut url = reqwest::Url::parse("https://api-partner.spotify.com/pathfinder/v1/query").map_err(|e| e.to_string())?;
    url.query_pairs_mut()
        .append_pair("operationName", op)
        .append_pair("variables", &variables.to_string())
        .append_pair("extensions", &ext.to_string());
    let mut h = base_headers();
    h.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {token}")).map_err(|e| e.to_string())?);
    h.insert("app-platform", HeaderValue::from_static("WebPlayer"));
    let r = client.get(url).headers(h).send().await.map_err(|e| format!("pathfinder {op} gagal konek: {e}"))?;
    let status = r.status().as_u16();
    let txt = r.text().await.unwrap_or_default();
    let d: Option<Value> = serde_json::from_str(&txt).ok();
    match &d {
        Some(v) if (200..300).contains(&status) && v.get("errors").is_none() => {
            Ok(v.get("data").cloned().unwrap_or(Value::Null))
        }
        _ => {
            let errs = d.as_ref().and_then(|v| v.get("errors")).map(|e| e.to_string()).unwrap_or_default();
            Err(format!("pathfinder {op} gagal (HTTP {status}) {}", &errs[..errs.len().min(300)]))
        }
    }
}

async fn spotify_api(client: &reqwest::Client, path: &str) -> Result<Value, String> {
    let token = token_or_guest(client).await?;
    let url = format!("https://api.spotify.com/v1{path}");
    let mut h = base_headers();
    h.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {token}")).map_err(|e| e.to_string())?);
    h.insert(ACCEPT, HeaderValue::from_static("application/json"));
    let r = client.get(&url).headers(h).send().await.map_err(|e| format!("spotify api gagal konek: {e}"))?;
    let status = r.status().as_u16();
    let txt = r.text().await.unwrap_or_default();
    let d: Option<Value> = serde_json::from_str(&txt).ok();
    if !(200..300).contains(&status) {
        let msg = d.as_ref().and_then(|v| get(v, "error/message")).and_then(|m| m.as_str()).unwrap_or("").to_string();
        return Err(format!("spotify api gagal (HTTP {status}) {msg}"));
    }
    Ok(d.unwrap_or(Value::Null))
}

// ---------------------------------------------------------------- normalizer
fn pf_track(t: &Value) -> Value {
    if t.is_null() { return Value::Null; }
    let mut names: Vec<String> = Vec::new();
    for key in ["firstArtist/items", "otherArtists/items", "artists/items"] {
        for a in arr(t, key) {
            let n = gs(a, "profile/name")
                .or_else(|| gs(a, "name"))
                .or_else(|| gs(a, "data/profile/name"));
            if let Some(n) = n { names.push(n); }
        }
    }
    let id = gs(t, "id").or_else(|| gs(t, "uri").and_then(|u| uri_id(&u)));
    let rating = gs(t, "contentRating/label");
    let explicit = rating.is_some() && rating.as_deref() != Some("NONE");
    json!({
        "id": id,
        "title": gs(t, "name"),
        "artist": names.join(", "),
        "album": gs(t, "albumOfTrack/name"),
        "albumId": get(t, "albumOfTrack/uri").and_then(uri_id_of),
        "duration_ms": gu(t, "duration/totalMilliseconds"),
        "explicit": explicit,
        "playcount": gu(t, "playcount"),
        "cover": best_img(get(t, "albumOfTrack/coverArt/sources")),
        "url": id.as_ref().map(|i| format!("https://open.spotify.com/track/{i}"))
    })
}
fn pf_album(a: &Value) -> Value {
    if a.is_null() { return Value::Null; }
    let id = gs(a, "id").or_else(|| gs(a, "uri").and_then(|u| uri_id(&u)));
    let artist = arr(a, "artists/items").iter()
        .filter_map(|x| gs(x, "profile/name")).collect::<Vec<_>>().join(", ");
    json!({
        "id": id,
        "title": gs(a, "name"),
        "type": gs(a, "type"),
        "artist": artist,
        "releaseDate": gs(a, "date/isoString"),
        "year": gu(a, "date/year"),
        "label": gs(a, "label"),
        "cover": best_img(get(a, "coverArt/sources")),
        "url": id.as_ref().map(|i| format!("https://open.spotify.com/album/{i}"))
    })
}
fn pf_artist(a: &Value) -> Value {
    if a.is_null() { return Value::Null; }
    let id = gs(a, "id").or_else(|| gs(a, "uri").and_then(|u| uri_id(&u)));
    json!({
        "id": id,
        "name": gs(a, "profile/name"),
        "verified": gb(a, "onPlatformReputationTrait/verification/isVerified"),
        "monthlyListeners": gu(a, "stats/monthlyListeners"),
        "followers": gu(a, "stats/followers"),
        "worldRank": gu(a, "stats/worldRank"),
        "image": best_img(get(a, "visuals/avatarImage/sources")),
        "url": id.as_ref().map(|i| format!("https://open.spotify.com/artist/{i}"))
    })
}
fn fmt_track(t: &Value) -> Value {
    if t.is_null() { return Value::Null; }
    let names = arr(t, "artists").iter().filter_map(|a| a.get("name").and_then(|x| x.as_str()).map(|s| s.to_string())).collect::<Vec<_>>();
    let artists: Vec<Value> = arr(t, "artists").iter().map(|a| json!({
        "id": gs(a, "id"), "name": gs(a, "name"),
        "url": gs(a, "external_urls/spotify")
    })).collect();
    json!({
        "id": gs(t, "id"),
        "title": gs(t, "name"),
        "artist": names.join(", "),
        "artists": artists,
        "album": gs(t, "album/name"),
        "albumId": gs(t, "album/id"),
        "duration_ms": gu(t, "duration_ms"),
        "explicit": gb(t, "explicit"),
        "popularity": gu(t, "popularity"),
        "preview": gs(t, "preview_url"),
        "cover": best_img(get(t, "album/images")),
        "releaseDate": gs(t, "album/release_date"),
        "url": gs(t, "external_urls/spotify")
    })
}
fn fmt_album(a: &Value) -> Value {
    let artist = arr(a, "artists").iter().filter_map(|x| gs(x, "name")).collect::<Vec<_>>().join(", ");
    json!({
        "id": gs(a, "id"), "title": gs(a, "name"), "type": gs(a, "album_type"),
        "artist": artist, "releaseDate": gs(a, "release_date"),
        "totalTracks": gu(a, "total_tracks"),
        "cover": best_img(get(a, "images")),
        "url": gs(a, "external_urls/spotify")
    })
}
fn fmt_playlist(p: &Value) -> Value {
    json!({
        "id": gs(p, "id"), "title": gs(p, "name"),
        "description": gs(p, "description"),
        "owner": gs(p, "owner/display_name"),
        "totalTracks": gu(p, "tracks/total"),
        "cover": best_img(get(p, "images")),
        "url": gs(p, "external_urls/spotify")
    })
}

fn pf_item(x: &Value) -> Option<Value> {
    let c = x.get("content").unwrap_or(&Value::Null);
    let d = if c.get("data").is_some() { c.get("data").unwrap() } else { c };
    let card = get(d, "data/cardRepresentation");
    let uri = gs(x, "uri").or_else(|| gs(d, "uri")).or_else(|| gs(c, "uri"))?;
    let parts: Vec<&str> = uri.split(':').collect();
    let ty = if parts.len() >= 2 { parts[1] } else { "" };
    let title = card.and_then(|cd| gs(cd, "title/transformedLabel"))
        .or_else(|| gs(d, "name"))
        .or_else(|| gs(d, "profile/name"))
        .or_else(|| gs(d, "title/transformedLabel"))?;
    if ["link", "watch-feed", "xlink"].contains(&ty) { return None; }
    let mut attrs: HashMap<String, String> = HashMap::new();
    for a in arr(d, "attributes") {
        if let (Some(k), Some(v)) = (gs(a, "key"), gs(a, "value")) { attrs.insert(k, v); }
    }
    let cover = card.and_then(|cd| best_img(get(cd, "artwork/sources")))
        .or_else(|| best_img(get(d, "coverArt/sources")))
        .or_else(|| best_img(get(d, "images/items/0/sources")))
        .or_else(|| best_img(get(d, "visuals/avatarImage/sources")))
        .or_else(|| attrs.get("image_url").cloned());
    let id = uri_id(&uri).unwrap_or_else(|| parts.last().unwrap_or(&"").to_string());
    let mut item = json!({
        "type": ty, "id": id, "uri": uri, "title": title, "cover": cover,
        "url": if ["track", "album", "artist", "playlist", "episode", "show"].contains(&ty) {
            Some(format!("https://open.spotify.com/{ty}/{id}"))
        } else { None }
    });
    let artist = arr(d, "artists/items").iter().filter_map(|a| gs(a, "profile/name")).collect::<Vec<_>>().join(", ");
    if !artist.is_empty() { item["artist"] = Value::String(artist); }
    if let Some(v) = gs(d, "description") { item["description"] = Value::String(v); }
    if let Some(v) = gs(d, "albumType") { item["albumType"] = Value::String(v); }
    if let Some(v) = gs(d, "ownerV2/data/name") { item["owner"] = Value::String(v); }
    if let Some(v) = gs(d, "publisher/name") { item["publisher"] = Value::String(v); }
    if let Some(v) = get(d, "content/totalCount").and_then(|x| x.as_u64()) { item["totalTracks"] = json!(v); }
    if let Some(v) = gu(d, "duration/totalMilliseconds") { if v > 0 { item["duration_ms"] = json!(v); } }
    Some(item)
}

fn collect_sections(data: &Value) -> Vec<Value> {
    fn walk(o: &Value, depth: usize, out: &mut Vec<Value>) {
        if depth > 8 || !o.is_object() && !o.is_array() { return; }
        if let Some(items) = get(o, "sectionItems/items").and_then(|x| x.as_array()) {
            let title = gs(o, "data/title/transformedLabel");
            if let Some(title) = title {
                let mut seen: HashSet<String> = HashSet::new();
                let mapped: Vec<Value> = items.iter().filter_map(pf_item)
                    .filter(|i| {
                        let u = gs(i, "uri").unwrap_or_default();
                        if seen.contains(&u) { false } else { seen.insert(u); true }
                    }).collect();
                if !mapped.is_empty() {
                    out.push(json!({ "title": title, "items": mapped }));
                }
            }
        }
        if let Some(obj) = o.as_object() {
            for v in obj.values() { walk(v, depth + 1, out); }
        } else if let Some(list) = o.as_array() {
            for v in list { walk(v, depth + 1, out); }
        }
    }
    let mut out = Vec::new();
    walk(data, 0, &mut out);
    out
}

async fn home_sections(client: &reqwest::Client) -> Result<Value, String> {
    let d = pf(client, "home", json!({
        "timeZone": "Asia/Jakarta", "sp_t": "", "country": "ID", "facet": "",
        "sectionItemsLimit": 20, "includeEpisodeContentRatingsV2": false,
        "homeEndUserIntegration": "INTEGRATION_WEB_PLAYER"
    })).await?;
    Ok(json!({
        "greeting": gs(&d, "home/greeting/transformedLabel"),
        "sections": collect_sections(&d)
    }))
}

async fn browse_cards(client: &reqwest::Client) -> Result<Vec<Value>, String> {
    let d = pf(client, "browseAll", json!({
        "sectionPagination": { "offset": 0, "limit": 20 },
        "pagePagination": { "offset": 0, "limit": 20 },
        "browseEndUserIntegration": "INTEGRATION_WEB_PLAYER"
    })).await?;
    let secs = collect_sections(&d);
    let mut seen: HashSet<String> = HashSet::new();
    let mut cards = Vec::new();
    for sec in &secs {
        for i in arr(sec, "items") {
            let uri = gs(i, "uri").unwrap_or_default();
            if !uri.is_empty() && seen.insert(uri) {
                cards.push(json!({
                    "id": gs(i, "id"), "name": gs(i, "title"),
                    "icon": i.get("cover").cloned().unwrap_or(Value::Null),
                    "uri": gs(i, "uri")
                }));
            }
        }
    }
    Ok(cards)
}

fn dedupe_items(items: Vec<Value>) -> Vec<Value> {
    let mut seen: HashSet<String> = HashSet::new();
    items.into_iter().filter(|i| {
        let u = gs(i, "uri").unwrap_or_default();
        !u.is_empty() && seen.insert(u)
    }).collect()
}

// ---------------------------------------------------------------- search hash
fn search_hash() -> String {
    if let Ok(g) = SEARCH_HASH.lock() {
        if let Some(h) = g.as_ref() { return h.clone(); }
    }
    DEFAULT_SEARCH_HASH.to_string()
}
fn set_search_hash(h: String) {
    if let Ok(mut g) = SEARCH_HASH.lock() { *g = Some(h); }
}

async fn refresh_search_hash(client: &reqwest::Client) -> Result<String, String> {
    let page = client.get("https://open.spotify.com/search/spotify").send().await
        .map_err(|e| format!("gagal fetch halaman search spotify: {e}"))?;
    if !page.status().is_success() {
        return Err(format!("HTTP {} dari spotify web player", page.status().as_u16()));
    }
    let html = page.text().await.map_err(|e| e.to_string())?;
    let marker = "https://open.spotifycdn.com/cdn/build/web-player/web-player.";
    let bi = html.find(marker).ok_or("bundle web player spotify tidak ditemukan")?;
    let rest = &html[bi..];
    let bundle_end = rest.find(".js").ok_or("bundle web player spotify tidak ditemukan")? + 3;
    let bundle = &rest[..bundle_end];
    let main_js = client.get(bundle).send().await.map_err(|e| e.to_string())?
        .text().await.map_err(|e| e.to_string())?;
    let seg_start = main_js.find("u.u=").ok_or("chunk search spotify tidak ditemukan")?;
    let seg = &main_js[seg_start..];
    let needle = ":\"xpui-routes-search\"";
    let ni = seg.find(needle).ok_or("chunk search spotify tidak ditemukan")?;
    // angka sebelum ':' adalah id chunk
    let before = &seg[..ni];
    let id_start = before.rfind(|c: char| !c.is_ascii_digit()).map(|i| i + 1).unwrap_or(0);
    let chunk_id = &before[id_start..];
    if chunk_id.is_empty() { return Err("id chunk search spotify tidak ditemukan".into()); }
    let pat = format!("{chunk_id}:\"");
    let mut file_hash: Option<String> = None;
    let mut from = 0usize;
    while let Some(i) = seg[from..].find(&pat) {
        let at = from + i + pat.len();
        let cand = &seg[at..at.min(seg.len())];
        let h: String = cand.chars().take(8).collect();
        if h.len() == 8 && h.chars().all(|c| c.is_ascii_hexdigit()) && h != "xpui-rou" {
            file_hash = Some(h);
            break;
        }
        from = at;
    }
    let file_hash = file_hash.ok_or("hash chunk search spotify tidak ditemukan")?;
    let chunk_url = format!("https://open.spotifycdn.com/cdn/build/web-player/xpui-routes-search.{file_hash}.js");
    let chunk = client.get(&chunk_url).send().await.map_err(|e| e.to_string())?
        .text().await.map_err(|e| e.to_string())?;
    let op = find_between(&chunk, "\"searchDesktop\",\"query\",\"", 0)
        .ok_or("hash query searchDesktop tidak ditemukan")?;
    set_search_hash(op.clone());
    Ok(op)
}

async fn pathfinder_search(client: &reqwest::Client, query: &str, token: &str) -> (u16, Option<Value>) {
    let variables = json!({
        "searchTerm": query, "offset": 0, "limit": 10, "numberOfTopResults": 5,
        "includeAudiobooks": true, "includeArtistHasConcertsField": false,
        "includePreReleases": true, "includeLocalConcertsField": false,
        "includeAuthors": false
    });
    let ext = json!({ "persistedQuery": { "version": 1, "sha256Hash": search_hash() } });
    let mut url = match reqwest::Url::parse("https://api-partner.spotify.com/pathfinder/v1/query") {
        Ok(u) => u,
        Err(_) => return (0, None),
    };
    url.query_pairs_mut()
        .append_pair("operationName", "searchDesktop")
        .append_pair("variables", &variables.to_string())
        .append_pair("extensions", &ext.to_string());
    let mut h = base_headers();
    if let Ok(v) = HeaderValue::from_str(&format!("Bearer {token}")) { h.insert(AUTHORIZATION, v); }
    h.insert("app-platform", HeaderValue::from_static("WebPlayer"));
    match client.get(url).headers(h).send().await {
        Ok(r) => {
            let status = r.status().as_u16();
            let txt = r.text().await.unwrap_or_default();
            (status, serde_json::from_str(&txt).ok())
        }
        Err(_) => (0, None),
    }
}

// ---------------------------------------------------------------- publik
pub async fn search(query: &str) -> Result<Value, String> {
    let start = Instant::now();
    if query.trim().is_empty() { return Err("query kosong".into()); }
    let client = http_client()?;
    let token = token_or_guest(&client).await?;
    let (mut status, mut data) = pathfinder_search(&client, query, &token).await;
    let bad = status >= 400 || data.as_ref().map(|d| d.get("errors").is_some()).unwrap_or(false);
    if bad {
        if refresh_search_hash(&client).await.is_ok() {
            let (s2, d2) = pathfinder_search(&client, query, &token).await;
            status = s2; data = d2;
        }
    }
    if status == 429 {
        return Err("search spotify kena limit (HTTP 429), coba lagi nanti".into());
    }
    let s = data.as_ref()
        .and_then(|d| get(d, "data/searchV2"))
        .ok_or_else(|| format!("search spotify gagal (HTTP {status})"))?
        .clone();

    let tracks: Vec<Value> = arr(&s, "tracksV2/items").iter()
        .filter_map(|x| get(x, "item/data").cloned()).map(|t| {
            let id = gs(&t, "id").or_else(|| gs(&t, "uri").and_then(|u| uri_id(&u)));
            let artist = arr(&t, "artists/items").iter().filter_map(|a| gs(a, "profile/name")).collect::<Vec<_>>().join(", ");
            let label = gs(&t, "contentRating/label");
            json!({
                "id": id, "title": gs(&t, "name"), "artist": artist,
                "album": gs(&t, "albumOfTrack/name"),
                "albumId": get(&t, "albumOfTrack/uri").and_then(uri_id_of),
                "duration_ms": gu(&t, "duration/totalMilliseconds"),
                "explicit": label.is_some() && label.as_deref() != Some("NONE"),
                "cover": best_img(get(&t, "albumOfTrack/coverArt/sources")),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/track/{i}"))
            })
        }).collect();
    let artists: Vec<Value> = arr(&s, "artists/items").iter()
        .filter_map(|x| get(x, "data").cloned()).map(|a| {
            let id = gs(&a, "uri").and_then(|u| uri_id(&u));
            json!({
                "id": id, "name": gs(&a, "profile/name"),
                "verified": gb(&a, "onPlatformReputationTrait/verification/isVerified"),
                "image": best_img(get(&a, "visuals/avatarImage/sources")),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/artist/{i}"))
            })
        }).collect();
    let albums: Vec<Value> = arr(&s, "albumsV2/items").iter()
        .filter_map(|x| get(x, "data").cloned()).map(|a| {
            let id = gs(&a, "uri").and_then(|u| uri_id(&u));
            let artist = arr(&a, "artists/items").iter().filter_map(|x| gs(x, "profile/name")).collect::<Vec<_>>().join(", ");
            json!({
                "id": id, "title": gs(&a, "name"), "artist": artist,
                "year": gu(&a, "date/year"), "type": gs(&a, "type"),
                "cover": best_img(get(&a, "coverArt/sources")),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/album/{i}"))
            })
        }).collect();
    let playlists: Vec<Value> = arr(&s, "playlists/items").iter()
        .filter_map(|x| get(x, "data").cloned()).map(|p| {
            let id = gs(&p, "uri").and_then(|u| uri_id(&u));
            json!({
                "id": id, "title": gs(&p, "name"),
                "owner": gs(&p, "ownerV2/data/name"),
                "description": gs(&p, "description"),
                "cover": best_img(get(&p, "images/items/0/sources")),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/playlist/{i}"))
            })
        }).collect();
    let podcasts: Vec<Value> = arr(&s, "podcasts/items").iter()
        .filter_map(|x| get(x, "data").cloned()).map(|p| {
            let id = gs(&p, "uri").and_then(|u| uri_id(&u));
            json!({
                "id": id, "title": gs(&p, "name"),
                "publisher": gs(&p, "publisher/name"),
                "cover": best_img(get(&p, "coverArt/sources")),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/show/{i}"))
            })
        }).collect();
    let episodes: Vec<Value> = arr(&s, "episodes/items").iter()
        .filter_map(|x| get(x, "data").cloned()).map(|e| {
            let id = gs(&e, "uri").and_then(|u| uri_id(&u));
            json!({
                "id": id, "title": gs(&e, "name"),
                "duration_ms": gu(&e, "duration/totalMilliseconds"),
                "url": id.as_ref().map(|i| format!("https://open.spotify.com/episode/{i}"))
            })
        }).collect();

    Ok(wrap(start, json!({
        "query": query, "tracks": tracks, "artists": artists, "albums": albums,
        "playlists": playlists, "podcasts": podcasts, "episodes": episodes
    })))
}

pub async fn detail(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let (ty, id) = parse_id(input).ok_or("url/id spotify tidak valid")?;
    let uri = format!("spotify:{ty}:{id}");
    let client = http_client()?;
    let mut base = json!({ "type": ty, "id": id });
    match ty.as_str() {
        "track" => {
            let d = pf(&client, "getTrack", json!({ "uri": uri })).await?;
            let t = d.get("trackUnion").cloned().unwrap_or(Value::Null);
            let ft = pf_track(&t);
            if let Value::Object(m) = &ft {
                for (k, v) in m { base[k] = v.clone(); }
            }
            base["releaseDate"] = json!(gs(&t, "albumOfTrack/date/isoString"));
        }
        "album" => {
            let d = pf(&client, "getAlbum", json!({ "uri": uri, "locale": "", "offset": 0, "limit": 50 })).await?;
            let a = d.get("albumUnion").cloned().unwrap_or(Value::Null);
            let tracks_src = get(&a, "tracksV2/items").cloned()
                .or_else(|| get(&a, "tracks/items").cloned())
                .unwrap_or(Value::Null);
            let tracks: Vec<Value> = tracks_src.as_array().cloned().unwrap_or_default().iter()
                .map(|x| pf_track(get(x, "track").unwrap_or(x))).filter(|v| !v.is_null()).collect();
            let fa = pf_album(&a);
            if let Value::Object(m) = &fa { for (k, v) in m { base[k] = v.clone(); } }
            base["totalTracks"] = json!(gu(&a, "tracksV2/totalCount"));
            base["tracks"] = json!(tracks);
        }
        "artist" => {
            let d = pf(&client, "queryArtistOverview", json!({ "uri": uri, "locale": "", "includePrerelease": true })).await?;
            let a = d.get("artistUnion").cloned().unwrap_or(Value::Null);
            let top: Vec<Value> = arr(&a, "discography/topTracks/items").iter()
                .map(|x| pf_track(get(x, "track").unwrap_or(x))).filter(|v| !v.is_null()).collect();
            let mut albums: Vec<Value> = Vec::new();
            for x in arr(&a, "discography/albums/items") {
                for r in arr(x, "releases/items") { albums.push(pf_album(r)); }
            }
            let fa = pf_artist(&a);
            if let Value::Object(m) = &fa { for (k, v) in m { base[k] = v.clone(); } }
            base["biography"] = json!(gs(&a, "profile/biography/text"));
            base["topTracks"] = json!(top);
            base["albums"] = json!(albums);
        }
        "playlist" => {
            let d = pf(&client, "fetchPlaylist", json!({ "uri": uri, "offset": 0, "limit": 100, "enableWatchFeedEntrypoint": false })).await?;
            let pl = d.get("playlistV2").cloned().unwrap_or(Value::Null);
            let tracks: Vec<Value> = arr(&pl, "content/items").iter().filter_map(|x| {
                let data = get(x, "itemV2/data")?;
                let mut t = pf_track(data);
                if let Value::Object(m) = &mut t {
                    m.insert("addedAt".into(), json!(gs(x, "addedAt/isoString")));
                }
                if t.is_null() { None } else { Some(t) }
            }).collect();
            base["title"] = json!(gs(&pl, "name"));
            base["description"] = json!(gs(&pl, "description"));
            base["owner"] = json!(gs(&pl, "ownerV2/data/name"));
            base["followers"] = json!(gu(&pl, "followers"));
            base["totalTracks"] = json!(gu(&pl, "content/totalCount"));
            base["cover"] = json!(best_img(get(&pl, "images/items/0/sources")));
            base["url"] = json!(format!("https://open.spotify.com/playlist/{id}"));
            base["tracks"] = json!(tracks);
        }
        "show" => {
            let d = pf(&client, "queryShowMetadataV2", json!({ "uri": uri })).await?;
            let sh = d.get("podcastUnionV2").cloned().unwrap_or(Value::Null);
            let mut eps: Vec<Value> = Vec::new();
            if let Ok(e) = pf(&client, "queryPodcastEpisodes", json!({ "uri": uri, "offset": 0, "limit": 50 })).await {
                for x in arr(&e, "podcastUnionV2/episodesV2/items") {
                    if let Some(ep) = get(x, "entity/data") {
                        let eid = gs(ep, "id").or_else(|| gs(x, "entity/_uri").and_then(|u| uri_id(&u)));
                        eps.push(json!({
                            "id": eid, "title": gs(ep, "name"),
                            "duration_ms": gu(ep, "duration/totalMilliseconds"),
                            "releaseDate": gs(ep, "releaseDate/isoString"),
                            "preview": gs(ep, "audio/items/0/url"),
                            "url": eid.as_ref().map(|i| format!("https://open.spotify.com/episode/{i}"))
                        }));
                    }
                }
            }
            base["title"] = json!(gs(&sh, "name"));
            base["publisher"] = json!(gs(&sh, "publisher/name"));
            base["description"] = json!(gs(&sh, "description"));
            base["cover"] = json!(best_img(get(&sh, "coverArt/sources")));
            base["url"] = json!(format!("https://open.spotify.com/show/{id}"));
            base["episodes"] = json!(eps);
        }
        "episode" => {
            let d = pf(&client, "getEpisodeOrChapter", json!({ "uri": uri })).await?;
            let e = d.get("episodeUnionV2").cloned().unwrap_or(Value::Null);
            let eid = id.clone();
            base["title"] = json!(gs(&e, "name"));
            base["description"] = json!(gs(&e, "description"));
            base["duration_ms"] = json!(gu(&e, "duration/totalMilliseconds"));
            base["releaseDate"] = json!(gs(&e, "releaseDate/isoString"));
            base["show"] = json!(gs(&e, "podcastV2/data/name"));
            base["cover"] = json!(best_img(get(&e, "coverArt/sources")));
            base["preview"] = json!(gs(&e, "audio/items/0/url"));
            base["url"] = json!(format!("https://open.spotify.com/episode/{eid}"));
        }
        _ => return Err("tipe tidak didukung".into()),
    }
    Ok(wrap(start, base))
}

pub async fn home() -> Result<Value, String> {
    let start = Instant::now();
    let client = http_client()?;
    Ok(wrap(start, home_sections(&client).await?))
}

pub async fn browse() -> Result<Value, String> {
    let start = Instant::now();
    let client = http_client()?;
    let cards = browse_cards(&client).await?;
    let items: Vec<Value> = cards.iter().map(|c| json!({
        "type": "page", "id": gs(c, "id"), "uri": gs(c, "uri"),
        "title": gs(c, "name"), "cover": c.get("icon").cloned().unwrap_or(Value::Null), "url": null
    })).collect();
    Ok(wrap(start, json!({ "sections": [ { "title": "Browse all", "items": items } ] })))
}

pub async fn categories() -> Result<Value, String> {
    let start = Instant::now();
    let client = http_client()?;
    match spotify_api(&client, "/browse/categories?country=ID&locale=id_ID&limit=50").await {
        Ok(d) => {
            let cats: Vec<Value> = arr(&d, "categories/items").iter().map(|c| json!({
                "id": gs(c, "id"), "name": gs(c, "name"), "icon": best_img(get(c, "icons"))
            })).collect();
            Ok(wrap(start, json!({ "categories": cats })))
        }
        Err(e) => {
            let cards = browse_cards(&client).await?;
            Ok(wrap(start, json!({
                "source": "pathfinder-browse",
                "note": format!("api browse spotify gagal ({e}), hasil dari halaman browse spotify"),
                "categories": cards
            })))
        }
    }
}

pub async fn featured() -> Result<Value, String> {
    let start = Instant::now();
    let client = http_client()?;
    match spotify_api(&client, "/browse/featured-playlists?country=ID&limit=50").await {
        Ok(d) => Ok(wrap(start, json!({
            "message": gs(&d, "message"),
            "playlists": arr(&d, "playlists/items").iter().map(|x| fmt_playlist(x)).collect::<Vec<_>>()
        }))),
        Err(e) => {
            let h = home_sections(&client).await?;
            let secs = h.get("sections").cloned().unwrap_or(Value::Null);
            let picked: Vec<Value> = secs.as_array().cloned().unwrap_or_default().iter()
                .filter(|s| {
                    let t = gs(s, "title").unwrap_or_default().to_lowercase();
                    t.contains("featured") || t.contains("recommended") || t.contains("popular radio") || t.contains("charts")
                })
                .flat_map(|s| arr(s, "items").iter().map(|i| (*i).clone()).collect::<Vec<_>>())
                .filter(|i| gs(i, "type").as_deref() == Some("playlist"))
                .collect();
            let all: Vec<Value> = if !picked.is_empty() { picked } else {
                secs.as_array().cloned().unwrap_or_default().iter()
                    .flat_map(|s| arr(s, "items").iter().map(|i| (*i).clone()).collect::<Vec<_>>())
                    .filter(|i| gs(i, "type").as_deref() == Some("playlist")).collect()
            };
            Ok(wrap(start, json!({
                "source": "pathfinder-home",
                "note": format!("api browse spotify gagal ({e}), hasil dari section featured/recommended di home spotify"),
                "message": null,
                "playlists": dedupe_items(all)
            })))
        }
    }
}

pub async fn new_releases() -> Result<Value, String> {
    let start = Instant::now();
    let client = http_client()?;
    match spotify_api(&client, "/browse/new-releases?country=ID&limit=50").await {
        Ok(d) => Ok(wrap(start, json!({
            "albums": arr(&d, "albums/items").iter().map(|x| fmt_album(x)).collect::<Vec<_>>()
        }))),
        Err(e) => {
            let h = home_sections(&client).await?;
            let secs = h.get("sections").cloned().unwrap_or(Value::Null);
            let fresh: Vec<Value> = secs.as_array().cloned().unwrap_or_default().iter()
                .filter(|s| gs(s, "title").unwrap_or_default().to_lowercase().contains("new release"))
                .flat_map(|s| arr(s, "items").iter().map(|i| (*i).clone()).collect::<Vec<_>>())
                .filter(|i| gs(i, "type").as_deref() == Some("album"))
                .collect();
            let all: Vec<Value> = if !fresh.is_empty() { fresh } else {
                secs.as_array().cloned().unwrap_or_default().iter()
                    .flat_map(|s| arr(s, "items").iter().map(|i| (*i).clone()).collect::<Vec<_>>())
                    .filter(|i| gs(i, "type").as_deref() == Some("album")).collect()
            };
            Ok(wrap(start, json!({
                "source": "pathfinder-home",
                "note": format!("api browse spotify gagal ({e}), hasil dari section new releases di home spotify"),
                "albums": dedupe_items(all)
            })))
        }
    }
}

pub async fn category(cat: &str) -> Result<Value, String> {
    let start = Instant::now();
    if cat.trim().is_empty() { return Err("category id kosong".into()); }
    let client = http_client()?;
    let enc = urlencoding_path(cat);
    match spotify_api(&client, &format!("/browse/categories/{enc}/playlists?country=ID&limit=50")).await {
        Ok(d) => Ok(wrap(start, json!({
            "category": cat,
            "playlists": arr(&d, "playlists/items").iter().filter(|p| !p.is_null()).map(|x| fmt_playlist(x)).collect::<Vec<_>>()
        }))),
        Err(e) => {
            let cards = browse_cards(&client).await.unwrap_or_default();
            let slug: String = cat.to_lowercase().chars().filter(|c| c.is_ascii_alphanumeric()).collect();
            let m = cards.iter().find(|c| {
                gs(c, "id").as_deref() == Some(cat)
                    || gs(c, "name").map(|n| n.to_lowercase()) == Some(cat.to_lowercase())
                    || gs(c, "name").map(|n| n.to_lowercase().chars().filter(|x| x.is_ascii_alphanumeric()).collect::<String>()) == Some(slug.clone())
            });
            let query = m.and_then(|c| gs(c, "name")).unwrap_or_else(|| cat.to_string());
            let sr = search(&query).await?;
            Ok(wrap(start, json!({
                "source": "pathfinder-browse+search",
                "note": format!("api browse spotify gagal ({e}), playlist dari hasil search kategori {query}"),
                "category": cat,
                "categoryName": m.and_then(|c| gs(c, "name")),
                "playlists": sr.get("playlists").cloned().unwrap_or(json!([]))
            })))
        }
    }
}

fn urlencoding_path(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

pub async fn lyrics(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let (ty, id) = parse_id(input).ok_or("lyrics butuh url/id track spotify")?;
    if ty != "track" { return Err("lyrics butuh url/id track spotify".into()); }
    let client = http_client()?;
    let token = resolve_token(&client).await.unwrap_or_default();
    let (e, guest) = embed(&client, "track", &id).await?;
    let use_token = if token.is_empty() { guest.clone() } else { token.clone() };
    let url = format!("https://spclient.wg.spotify.com/color-lyrics/v2/track/{id}?format=json&vocalRemoval=false&market=from_token");
    let mut h = base_headers();
    h.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {use_token}")).map_err(|x| x.to_string())?);
    h.insert("app-platform", HeaderValue::from_static("WebPlayer"));
    h.insert(ACCEPT, HeaderValue::from_static("application/json"));
    let r = client.get(&url).headers(h).send().await.map_err(|x| format!("lyrics spotify gagal konek: {x}"))?;
    let status = r.status().as_u16();
    if !(200..300).contains(&status) {
        if token.is_empty() {
            return Err(format!("lyrics spotify terkunci untuk guest (HTTP {status}), butuh cookie/token akun spotify lewat env SPOTIFY_COOKIE/SPOTIFY_TOKEN"));
        }
        return Err(format!("lyrics spotify gagal (HTTP {status}), token SPOTIFY_TOKEN mungkin kedaluwarsa atau akunnya tidak bisa akses lyrics"));
    }
    let dtext = r.text().await.map_err(|x| format!("baca lyrics gagal: {x}"))?;
    let d: Value = serde_json::from_str(&dtext).map_err(|x| format!("parse lyrics gagal: {x}"))?;
    let fmt_ts = |ms: u64| {
        format!("{:02}:{:02}.{:03}", ms / 60000, (ms % 60000) / 1000, ms % 1000)
    };
    let lines: Vec<Value> = arr(&d, "lyrics/lines").iter().map(|l| {
        let st = gu(l, "startTimeMs").unwrap_or(0);
        let en = gu(l, "endTimeMs").unwrap_or(0);
        json!({
            "startTimeMs": st,
            "endTimeMs": if en == 0 { Value::Null } else { json!(en) },
            "timestamp": fmt_ts(st),
            "words": gs(l, "words"),
            "syllables": l.get("syllables").cloned().unwrap_or(Value::Null)
        })
    }).collect();
    let plain: Vec<String> = lines.iter().filter_map(|l| gs(l, "words")).collect();
    let lrc: Vec<String> = lines.iter().map(|l| {
        let ts = gs(l, "timestamp").unwrap_or_default();
        format!("[{}]{}", &ts[..ts.len().min(8)], gs(l, "words").unwrap_or_default())
    }).collect();
    let artist_names: Vec<String> = arr(&e, "artists").iter().filter_map(|a| gs(a, "name")).collect();
    Ok(wrap(start, json!({
        "id": id,
        "title": gs(&e, "title"),
        "artists": artist_names,
        "syncType": gs(&d, "lyrics/syncType"),
        "lines": lines,
        "plainLyrics": plain.join("\n"),
        "lrc": lrc.join("\n"),
        "language": gs(&d, "lyrics/language"),
        "provider": gs(&d, "lyrics/providerDisplayName")
    })))
}

pub async fn preview(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let (ty, id) = parse_id(input).ok_or("butuh url/id track spotify")?;
    if ty != "track" { return Err("butuh url/id track spotify".into()); }
    let client = http_client()?;
    let (e, _) = embed(&client, "track", &id).await?;
    let prev = gs(&e, "audioPreview/url").ok_or("preview spotify tidak tersedia untuk track ini")?;
    let artist = arr(&e, "artists").iter().filter_map(|a| gs(a, "name")).collect::<Vec<_>>().join(", ");
    Ok(wrap(start, json!({
        "id": id, "title": gs(&e, "title"), "artist": artist,
        "preview": prev,
        "note": "preview resmi 30 detik dari spotify, full pakai download"
    })))
}

pub async fn artist_top(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let id = parse_id(input).map(|(_, id)| id).unwrap_or_else(|| input.to_string());
    let client = http_client()?;
    let d = pf(&client, "queryArtistOverview", json!({ "uri": format!("spotify:artist:{id}"), "locale": "", "includePrerelease": true })).await?;
    let a = d.get("artistUnion").cloned().unwrap_or(Value::Null);
    let tracks: Vec<Value> = arr(&a, "discography/topTracks/items").iter()
        .map(|x| pf_track(get(x, "track").unwrap_or(x))).filter(|v| !v.is_null()).collect();
    Ok(wrap(start, json!({ "artist": pf_artist(&a), "tracks": tracks })))
}

pub async fn artist_albums(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let id = parse_id(input).map(|(_, id)| id).unwrap_or_else(|| input.to_string());
    let client = http_client()?;
    let d = pf(&client, "queryArtistDiscographyAll", json!({ "uri": format!("spotify:artist:{id}"), "offset": 0, "limit": 50 })).await?;
    let mut albums: Vec<Value> = Vec::new();
    let au = d.get("artistUnion").cloned().unwrap_or(Value::Null);
    for x in arr(&au, "discography/all/items") {
        for r in arr(x, "releases/items") { albums.push(pf_album(r)); }
    }
    Ok(wrap(start, json!({ "artistId": id, "albums": albums })))
}

pub async fn artist_related(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let id = parse_id(input).map(|(_, id)| id).unwrap_or_else(|| input.to_string());
    let client = http_client()?;
    let d = pf(&client, "queryArtistRelated", json!({ "uri": format!("spotify:artist:{id}") })).await?;
    let au = d.get("artistUnion").cloned().unwrap_or(Value::Null);
    let artists: Vec<Value> = arr(&au, "relatedContent/relatedArtists/items").iter()
        .map(|x| pf_artist(x)).filter(|v| !v.is_null()).collect();
    Ok(wrap(start, json!({ "artistId": id, "artists": artists })))
}

pub async fn recommendations(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    if let Some((ty, _)) = parse_id(input) {
        if ty == "artist" {
            let rel = artist_related(input).await?;
            let artists = rel.get("artists").cloned().unwrap_or(json!([]));
            let mut tracks: Vec<Value> = Vec::new();
            for a in artists.as_array().cloned().unwrap_or_default().iter().take(5) {
                if let Some(aid) = gs(a, "id") {
                    if let Ok(t) = artist_top(&aid).await {
                        let top = t.get("tracks").cloned().unwrap_or(json!([]));
                        for tr in top.as_array().cloned().unwrap_or_default().into_iter().take(5) {
                            tracks.push(tr);
                        }
                    }
                }
            }
            return Ok(wrap(start, json!({ "seed": input, "artists": artists, "tracks": tracks })));
        }
        if ty == "track" {
            if let Ok(det) = detail(input).await {
                if let Some(artist) = gs(&det, "artist") {
                    let sr = search(&artist).await?;
                    if let Some(aid) = sr.get("artists/0/id").cloned().and_then(|v| v.as_str().map(|s| s.to_string())) {
                        return Box::pin(recommendations(&format!("spotify:artist:{aid}"))).await;
                    }
                }
            }
        }
    }
    let sr = search(if input.is_empty() { "pop" } else { input }).await?;
    Ok(wrap(start, json!({
        "seed": input,
        "tracks": sr.get("tracks").cloned().unwrap_or(json!([])),
        "artists": sr.get("artists").cloned().unwrap_or(json!([])),
        "playlists": sr.get("playlists").cloned().unwrap_or(json!([]))
    })))
}

// ---------------------------------------------------------------- spotidown (download mp3 penuh)
fn spotidown_sanitize(msg: &str) -> String {
    // samarkan kredensial di URL proxy pada pesan error
    let mut out = String::with_capacity(msg.len());
    let bytes = msg.as_bytes();
    let mut i = 0;
    while i < bytes.len() {
        // cari "://"
        if msg[i..].starts_with("://") {
            out.push_str("://");
            i += 3;
            // lewati sampai '@' bila ada sebelum '/'
            if let Some(at) = msg[i..].find('@') {
                let slash = msg[i..].find('/').unwrap_or(usize::MAX);
                if at < slash {
                    out.push_str("***");
                    i += at;
                }
            }
            continue;
        }
        let ch_len = msg[i..].chars().next().map(|c| c.len_utf8()).unwrap_or(1);
        out.push_str(&msg[i..i + ch_len]);
        i += ch_len;
    }
    out
}

fn spotidown_headers() -> HeaderMap {
    let mut h = HeaderMap::new();
    h.insert(USER_AGENT, HeaderValue::from_static(UA));
    h.insert(REFERER, HeaderValue::from_static(SPOTIDOWN_REFERER));
    h.insert(ORIGIN, HeaderValue::from_static(SPOTIDOWN_BASE));
    h.insert(ACCEPT, HeaderValue::from_static("application/json, text/plain, */*"));
    h.insert("Accept-Language", HeaderValue::from_static("en-US,en;q=0.9"));
    h
}

#[derive(Debug)]
struct SpotiErr {
    msg: String,
    rate_limit: bool,
    retryable: bool,
}
impl SpotiErr {
    fn new(msg: String) -> Self { Self { msg, rate_limit: false, retryable: false } }
    fn rate(msg: String) -> Self { Self { msg, rate_limit: true, retryable: true } }
    fn retry(msg: String) -> Self { Self { msg, rate_limit: false, retryable: true } }
}

fn is_rate_limited(status: u16, json: Option<&Value>) -> bool {
    if status == 403 || status == 429 { return true; }
    if let Some(j) = json {
        if j.get("turnstile").is_some() || j.get("retry_after").is_some() { return true; }
        let msg = gs(j, "message").unwrap_or_default().to_lowercase();
        return msg.contains("verification failed") || msg.contains("too many") || msg.contains("rate limit");
    }
    false
}

async fn spotidown_post_json(
    client: &reqwest::Client,
    url: &str,
    params: &[(String, String)],
) -> Result<(u16, Option<Value>), SpotiErr> {
    let mut form = reqwest::multipart::Form::new();
    for (k, v) in params { form = form.text(k.clone(), v.clone()); }
    let r = client.post(url).headers(spotidown_headers()).multipart(form).send().await
        .map_err(|e| SpotiErr::retry(format!("gagal konek ke spotidown ({}), coba lagi nanti", spotidown_sanitize(&e.to_string()))))?;
    let status = r.status().as_u16();
    let txt = r.text().await.unwrap_or_default();
    let data: Option<Value> = serde_json::from_str::<Value>(&txt).ok().filter(|v| v.is_object());
    Ok((status, data))
}

async fn spotidown_api_request(
    client: &reqwest::Client,
    endpoint: &str,
    params: &[(String, String)],
    include_messages: bool,
) -> Result<Value, SpotiErr> {
    let mut token_params: Vec<(String, String)> = params.to_vec();
    token_params.push(("lang".into(), "en".into()));
    if include_messages { token_params.push(("include_messages".into(), "1".into())); }
    let (tstatus, tjson) = spotidown_post_json(client, &format!("{SPOTIDOWN_BASE}{endpoint}/token"), &token_params).await?;
    if is_rate_limited(tstatus, tjson.as_ref()) {
        let m = tjson.as_ref().and_then(|j| gs(j, "message"))
            .unwrap_or_else(|| format!("terkena rate limit / turnstile spotidown (HTTP {tstatus})"));
        return Err(SpotiErr::rate(spotidown_sanitize(&m)));
    }
    let tj = match &tjson {
        Some(j) if j.get("error").and_then(|e| e.as_bool()).is_some() => j.clone(),
        _ => return Err({
            let mut e = SpotiErr::new(format!("respon token {endpoint} spotidown tidak valid (HTTP {tstatus})"));
            e.retryable = tstatus >= 400;
            e
        }),
    };
    if tj.get("error").and_then(|e| e.as_bool()) == Some(true) {
        return Err(SpotiErr::new(spotidown_sanitize(&gs(&tj, "message").unwrap_or_else(|| format!("gagal mendapatkan token {endpoint} spotidown")))));
    }
    let token = gs(&tj, "token").ok_or_else(|| SpotiErr::new(format!("token kosong dari {endpoint}/token spotidown")))?;

    let mut action_params: Vec<(String, String)> = params.to_vec();
    action_params.push(("lang".into(), "en".into()));
    action_params.push(("request_token".into(), token));
    let (astatus, aj) = spotidown_post_json(client, &format!("{SPOTIDOWN_BASE}{endpoint}"), &action_params).await?;
    if is_rate_limited(astatus, aj.as_ref()) {
        let m = aj.as_ref().and_then(|j| gs(j, "message"))
            .unwrap_or_else(|| format!("terkena rate limit / turnstile spotidown (HTTP {astatus})"));
        return Err(SpotiErr::rate(spotidown_sanitize(&m)));
    }
    let aj = match aj {
        Some(j) if j.get("error").and_then(|e| e.as_bool()).is_some() => j,
        _ => {
            let mut e = SpotiErr::new(format!("respon {endpoint} spotidown tidak valid (HTTP {astatus})"));
            e.retryable = astatus >= 400;
            return Err(e);
        }
    };
    if aj.get("error").and_then(|e| e.as_bool()) == Some(true) {
        return Err(SpotiErr::new(spotidown_sanitize(&gs(&aj, "message").unwrap_or_else(|| format!("permintaan {endpoint} spotidown gagal")))));
    }
    Ok(aj)
}

fn shuffle_strs(mut v: Vec<String>) -> Vec<String> {
    // Fisher-Yates sederhana dari rand sumber sistem via waktu
    let seed = now_secs().wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
    let mut state = seed;
    let mut next = move || { state = state.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); (state >> 33) as usize };
    for i in (1..v.len()).rev() {
        let j = next() % (i + 1);
        v.swap(i, j);
    }
    v
}

async fn fetch_ikyy_proxies() -> Vec<String> {
    let client = match http_client() { Ok(c) => c, Err(_) => return Vec::new() };
    let r = match tokio::time::timeout(Duration::from_secs(6), client.get(IKYY_PROXY_URL).send()).await {
        Ok(Ok(r)) if r.status().is_success() => r,
        _ => return Vec::new(),
    };
    let txt = r.text().await.unwrap_or_default();
    let items: Vec<String> = match serde_json::from_str::<Value>(&txt) {
        Ok(Value::Array(a)) => a.iter().map(|x| x.as_str().unwrap_or("").to_string()).collect(),
        _ => txt.lines().map(|s| s.trim().to_string()).collect(),
    };
    let mut out = Vec::new();
    for item in items {
        let parts: Vec<&str> = item.trim().split(':').collect();
        if parts.len() == 4 {
            out.push(format!("http://{}:{}@{}:{}", parts[2], parts[3], parts[0], parts[1]));
        } else if parts.len() == 2 {
            out.push(format!("http://{}:{}", parts[0], parts[1]));
        }
    }
    shuffle_strs(out).into_iter().take(12).collect()
}

async fn fetch_proxyscrape_proxies() -> Vec<String> {
    let client = match http_client() { Ok(c) => c, Err(_) => return Vec::new() };
    let r = match tokio::time::timeout(Duration::from_secs(6), client.get(PROXYSCRAPE_URL).send()).await {
        Ok(Ok(r)) if r.status().is_success() => r,
        _ => return Vec::new(),
    };
    let txt = r.text().await.unwrap_or_default();
    let mut out: Vec<String> = txt.lines().map(|s| s.trim().to_string())
        .filter(|s| s.starts_with("socks5://")).collect();
    out = shuffle_strs(out);
    out.truncate(12);
    out
}

fn proxied_client(proxy_url: &str) -> Result<reqwest::Client, SpotiErr> {
    let proxy = reqwest::Proxy::all(proxy_url)
        .map_err(|e| SpotiErr::new(format!("proxy tidak valid: {}", spotidown_sanitize(&e.to_string()))))?;
    reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .cookie_store(true)
        .user_agent(UA)
        .proxy(proxy)
        .build()
        .map_err(|e| SpotiErr::new(format!("gagal membuat client proxy: {e}")))
}

async fn try_proxy_tier(proxies: Vec<String>, query: &str, fallback: SpotiErr) -> Result<Value, SpotiErr> {
    let (tx, mut rx) = tokio::sync::mpsc::channel::<Result<Value, SpotiErr>>(proxies.len().max(1));
    let mut handles = Vec::new();
    for p in proxies {
        let tx = tx.clone();
        let q = query.to_string();
        handles.push(tokio::spawn(async move {
            let res = match proxied_client(&p) {
                Ok(cl) => {
                    match tokio::time::timeout(Duration::from_secs(30),
                        spotidown_api_request(&cl, "/action", &[("url".to_string(), q)], true)).await {
                        Ok(r) => r,
                        Err(_) => Err(SpotiErr::retry("proxy spotidown timeout".into())),
                    }
                }
                Err(e) => Err(e),
            };
            let _ = tx.send(res).await;
        }));
    }
    drop(tx);
    let deadline = Instant::now() + Duration::from_secs(35);
    let mut last = fallback;
    while Instant::now() < deadline {
        match tokio::time::timeout(Duration::from_millis(500), rx.recv()).await {
            Ok(Some(Ok(v))) => return Ok(v),
            Ok(Some(Err(e))) => last = e,
            Ok(None) => break,
            Err(_) => {
                if handles.iter().all(|h| h.is_finished()) { break; }
            }
        }
    }
    Err(last)
}

fn extract_spoti_forms(html: &str) -> Vec<(Vec<(String, String)>, Value)> {
    let mut out = Vec::new();
    let mut from = 0usize;
    while let Some(i) = html[from..].find("<form name=\"submitspurl\"") {
        let start = from + i;
        let Some(end_rel) = html[start..].find("</form>") else { break };
        let block = &html[start..start + end_rel];
        let mut inputs: Vec<(String, String)> = Vec::new();
        let mut bfrom = 0usize;
        while let Some(j) = block[bfrom..].find("<input") {
            let istart = bfrom + j;
            let iend = block[istart..].find('>').map(|e| istart + e).unwrap_or(block.len());
            let tag = &block[istart..iend];
            let name = find_between(tag, "name=\"", 0);
            let value = find_between(tag, "value=\"", 0).unwrap_or_default();
            if let Some(n) = name { inputs.push((n, value)); }
            bfrom = iend + 1;
            if bfrom >= block.len() { break; }
        }
        let getin = |k: &str| inputs.iter().find(|(n, _)| n == k).map(|(_, v)| v.clone());
        if getin("data").is_some() && getin("token").is_some() {
            let meta: Value = getin("data")
                .and_then(|d| {
                    let mut s = d.clone();
                    while s.len() % 4 != 0 { s.push('='); }
                    B64.decode(s.as_bytes()).ok()
                })
                .and_then(|b| String::from_utf8(b).ok())
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or(Value::Null);
            out.push((inputs, meta));
        }
        from = start + end_rel + 7;
    }
    out
}

fn strip_tags(s: &str) -> String {
    let mut out = String::new();
    let mut in_tag = false;
    for c in s.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ => if !in_tag { out.push(c); }
        }
    }
    out
}

async fn spotidown_track(client: &reqwest::Client, res: &Value) -> Result<(Value, Option<String>), String> {
    let html = gs(res, "data").unwrap_or_default();
    let forms = extract_spoti_forms(&html);
    if forms.is_empty() { return Err("track tidak ditemukan di spotidown".into()); }
    let (inputs, meta) = &forms[0];
    let j2 = spotidown_api_request(client, "/action/track", inputs, false).await
        .map_err(|e| e.msg)?;
    if let Some(url) = get(&j2, "data/url").and_then(|u| u.as_str()) {
        if !url.is_empty() {
            return Ok((meta.clone(), Some(url.to_string())));
        }
    }
    let data_str = gs(&j2, "data").unwrap_or_default();
    let mut mp3: Option<String> = None;
    let mut cover: Option<String> = None;
    let mut from = 0usize;
    while let Some(i) = data_str[from..].find("<a") {
        let at = from + i;
        let Some(gt) = data_str[at..].find('>') else { break };
        let tag = &data_str[at..at + gt];
        let href = find_between(tag, "href=\"", 0).unwrap_or_default();
        let text_end = data_str[at + gt..].find("</a>").unwrap_or(data_str.len());
        let text = strip_tags(&data_str[at + gt..at + gt + text_end]).to_lowercase();
        if mp3.is_none() && (text.contains("mp3") || href.contains("rapid.spotidown.app")) {
            mp3 = Some(href);
        } else if cover.is_none() && text.contains("cover") {
            cover = Some(href);
        }
        from = at + gt + 1;
        if from >= data_str.len() { break; }
    }
    if let Some(m) = mp3.clone() { let _ = m; }
    Ok((meta.clone(), mp3))
}

async fn run_spoti_action(query: &str) -> Result<(reqwest::Client, Value), String> {
    let client = http_client()?;
    match spotidown_api_request(&client, "/action", &[("url".to_string(), query.to_string())], true).await {
        Ok(res) => Ok((client, res)),
        Err(err) => {
            let should_retry = err.rate_limit
                || err.msg.contains("ECONN") || err.msg.contains("ETIMEDOUT")
                || err.msg.to_lowercase().contains("timeout") || err.msg.contains("socket");
            if !should_retry { return Err(err.msg); }
            let mut last = err;
            let ikyy = fetch_ikyy_proxies().await;
            if !ikyy.is_empty() {
                match try_proxy_tier(ikyy, query, SpotiErr::new(last.msg.clone())).await {
                    Ok(res) => {
                        // sesi proxy terakhir tidak dibawa; pakai client baru untuk /action/track
                        // (cookie jar proxy hilang, tetapi alur token spotidown per-endpoint mandiri)
                        let c = http_client()?;
                        return Ok((c, res));
                    }
                    Err(e) => last = e,
                }
            }
            let ps = fetch_proxyscrape_proxies().await;
            if !ps.is_empty() {
                match try_proxy_tier(ps, query, SpotiErr::new(last.msg.clone())).await {
                    Ok(res) => {
                        let c = http_client()?;
                        return Ok((c, res));
                    }
                    Err(e) => last = e,
                }
            }
            Err(format!("spotidown menolak dari IP ini dan rotasi proxy juga belum lolos ({}), coba lagi nanti", spotidown_sanitize(&last.msg)))
        }
    }
}

pub async fn download(input: &str) -> Result<Value, String> {
    let start = Instant::now();
    let url = match parse_id(input) {
        Some((ty, id)) => format!("https://open.spotify.com/{ty}/{id}"),
        None => input.to_string(),
    };
    let (client, res) = run_spoti_action(&url).await?;
    let (meta, mp3) = spotidown_track(&client, &res).await?;
    let mp3 = mp3.ok_or("link mp3 tidak ditemukan")?;
    Ok(wrap(start, json!({
        "title": gs(&meta, "name"),
        "artist": gs(&meta, "artist"),
        "album": gs(&meta, "album"),
        "duration": gs(&meta, "duration"),
        "cover": gs(&meta, "cover"),
        "download_mp3": mp3,
        "download_cover": null
    })))
}

pub async fn appinfo() -> Result<Value, String> {
    let start = Instant::now();
    Ok(wrap(start, json!({
        "app": "Spotify: Music and Podcasts",
        "package": "com.spotify.music",
        "version": "9.2.10.3040",
        "versionCode": "149705504",
        "minSdk": 24,
        "targetSdk": 37,
        "site": "https://open.spotify.com"
    })))
}

// jaga compiler tetap memakai TokioMutex bila jalur sinkron berubah nanti
#[allow(dead_code)]
type _UnusedTokioMutex = TokioMutex<()>;
