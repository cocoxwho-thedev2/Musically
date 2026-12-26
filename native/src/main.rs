//! Musically native — binary desktop (Windows). Release memakai subsistem GUI:
//! tidak ada jendela terminal yang terbuka.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    musically_native_lib::run();
}
