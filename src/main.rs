//! Musically 1.1.4-CxW6 — binary web mandiri.
//! Release Windows memakai subsistem GUI: tidak ada jendela terminal yang terbuka.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[tokio::main]
async fn main() {
    let root = musically::resolve_root(None);
    musically::run(root).await;
}
