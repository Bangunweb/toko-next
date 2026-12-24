// Aplikasi desktop toko (Windows, macOS, Linux). Tidak perlu diubah: semua isian ada di aplikasi.json.
//
// Website berjalan di jendela aplikasi TANPA akses ke komputer (tidak ada perintah native yang dibuka untuk halaman).
// Yang diurus di sini: masuk Google lewat browser, tautan luar, unduhan, satu jendela saja, dan pemberitahuan versi baru.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{
    io::{Read, Write},
    net::TcpListener,
    path::PathBuf,
    sync::{
        atomic::{AtomicU64, Ordering},
        Mutex,
    },
    time::{Duration, Instant},
};

use tauri::{
    webview::{DownloadEvent, NewWindowResponse},
    AppHandle, Manager, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_opener::OpenerExt;

const JENDELA: &str = "utama";

#[derive(serde::Deserialize, Clone)]
struct Isian {
    nama: String,
    versi: String,
    /// Alamat website; kosong = isi bawaan di dalam aplikasi.
    situs: Option<String>,
    lebar: f64,
    tinggi: f64,
    pembaruan: String,
}

/// Masuk Google yang sedang berjalan: nomor urut (yang lama otomatis batal) + sudah dimuat ulang sesudah kembali fokus.
#[derive(Default)]
struct Google {
    urut: AtomicU64,
    menunggu: Mutex<Option<u64>>,
}

fn main() {
    let isian: Isian = serde_json::from_str(include_str!("../isian.json")).expect("isian.json rusak");
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window(JENDELA) {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(Google::default())
        .setup(move |app| {
            buat_jendela(app.handle(), &isian)?;
            if !isian.pembaruan.is_empty() {
                let (h, i) = (app.handle().clone(), isian.clone());
                std::thread::spawn(move || cek_versi(&h, &i));
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("aplikasi gagal dibuka");
    app.run(|_, _| {});
}

fn buat_jendela(app: &AppHandle, isian: &Isian) -> tauri::Result<()> {
    let situs = isian.situs.as_deref().and_then(|s| Url::parse(s).ok());
    let alamat = match &situs {
        Some(u) => WebviewUrl::External(u.clone()),
        None => WebviewUrl::App("index.html".into()),
    };
    let (h1, s1) = (app.clone(), situs.clone());
    let (h2, s2) = (app.clone(), situs.clone());
    let nama = isian.nama.clone();
    let jendela = WebviewWindowBuilder::new(app, JENDELA, alamat)
        .title(&isian.nama)
        .inner_size(isian.lebar, isian.tinggi)
        .min_inner_size(360.0, 480.0)
        .center()
        .initialization_script(include_str!("../jembatan.js"))
        .on_navigation(move |u| boleh(&h1, u, s1.as_ref(), &nama))
        .on_new_window(move |u, _| {
            // Tautan target="_blank": halaman sendiri dibuka di jendela ini, selain itu di browser.
            if milik_sendiri(&u, s2.as_ref()) {
                if let Some(w) = h2.get_webview_window(JENDELA) {
                    let _ = w.navigate(u);
                }
            } else {
                buka_luar(&h2, &u);
            }
            NewWindowResponse::Deny
        })
        .on_download(|w, e| {
            match e {
                DownloadEvent::Requested { destination, .. } => {
                    let nama = destination.file_name().map(PathBuf::from).unwrap_or_else(|| "berkas".into());
                    if let Ok(d) = w.path().download_dir() {
                        *destination = nama_kosong(d.join(nama));
                    }
                }
                DownloadEvent::Finished { path: Some(p), success: true, .. } => {
                    let _ = w.opener().reveal_item_in_dir(p);
                }
                _ => {}
            }
            true
        })
        .build()?;

    let w = jendela.clone();
    jendela.on_window_event(move |e| {
        if let WindowEvent::Focused(true) = e {
            batal_google(&w);
        }
    });
    #[cfg(feature = "uji")]
    uji(jendela);
    Ok(())
}

/// Asal halaman aplikasi: isi bawaan (tauri://localhost, http://tauri.localhost di Windows) atau website sendiri.
fn milik_sendiri(u: &Url, situs: Option<&Url>) -> bool {
    match situs {
        Some(s) => u.origin() == s.origin(),
        None => u.scheme() == "tauri" || u.host_str() == Some("tauri.localhost"),
    }
}

fn boleh(app: &AppHandle, u: &Url, situs: Option<&Url>, nama: &str) -> bool {
    #[cfg(feature = "uji")]
    if u.host_str() == Some("uji.invalid") {
        println!("UJI {}", u.query_pairs().next().map(|(_, v)| v.into_owned()).unwrap_or_default());
        app.exit(0);
        return false;
    }
    if matches!(u.scheme(), "blob" | "about" | "data") || milik_sendiri(u, situs) {
        return true;
    }
    if u.scheme() == "https" && u.path() == "/toko/v1/auth/google" {
        let kembali = u.query_pairs().find(|(k, _)| k == "return_to").and_then(|(_, v)| Url::parse(&v).ok());
        if let Some(k) = kembali.filter(|k| milik_sendiri(k, situs)) {
            if let Err(e) = masuk_google(app, u, k, nama) {
                eprintln!("masuk Google: {e}");
            }
            return false;
        }
    }
    buka_luar(app, u);
    false
}

fn buka_luar(app: &AppHandle, u: &Url) {
    // Uji: berperan sebagai browser yang selesai masuk Google.
    #[cfg(feature = "uji")]
    if let Some((_, balik)) = u.query_pairs().find(|(k, _)| k == "return_to") {
        let alamat = format!("{balik}?code=KODEUJI&state=S");
        std::thread::spawn(move || println!("LOOPBACK {:?}", ureq::get(&alamat).call().map(|r| r.status())));
        return;
    }
    if matches!(u.scheme(), "https" | "http" | "mailto" | "tel" | "tg") {
        let _ = app.opener().open_url(u.as_str(), None::<&str>);
    }
}

/// Google menolak masuk dari jendela aplikasi, jadi halamannya dibuka di browser. Jawabannya diterima lewat alamat
/// sementara di komputer ini (http://127.0.0.1:<port>/masuk, RFC 8252). Kode tetap hanya bisa ditukar SDK di aplikasi (PKCE).
fn masuk_google(app: &AppHandle, asal: &Url, kembali: Url, nama: &str) -> std::io::Result<()> {
    let telinga = TcpListener::bind("127.0.0.1:0")?;
    telinga.set_nonblocking(true)?;
    let balik = format!("http://127.0.0.1:{}/masuk", telinga.local_addr()?.port());
    let mut u = asal.clone();
    let pasangan: Vec<(String, String)> = asal
        .query_pairs()
        .map(|(k, v)| if k == "return_to" { (k.into(), balik.clone()) } else { (k.into(), v.into()) })
        .collect();
    u.query_pairs_mut().clear().extend_pairs(pasangan);

    let g = app.state::<Google>();
    let urut = g.urut.fetch_add(1, Ordering::SeqCst) + 1;
    *g.menunggu.lock().unwrap() = Some(urut);
    buka_luar(app, &u);

    let (app, nama) = (app.clone(), nama.to_string());
    std::thread::spawn(move || {
        let batas = Instant::now() + Duration::from_secs(15 * 60);
        while Instant::now() < batas && app.state::<Google>().urut.load(Ordering::SeqCst) == urut {
            let Ok((mut c, _)) = telinga.accept() else {
                std::thread::sleep(Duration::from_millis(150));
                continue;
            };
            let _ = c.set_nonblocking(false);
            let _ = c.set_read_timeout(Some(Duration::from_secs(3)));
            let mut b = [0u8; 8192];
            let n = c.read(&mut b).unwrap_or(0);
            let baris = String::from_utf8_lossy(&b[..n]).lines().next().unwrap_or("").to_string();
            let jalur = baris.strip_prefix("GET ").and_then(|s| s.split(' ').next()).unwrap_or("");
            let Some(q) = jalur.strip_prefix("/masuk?") else {
                let _ = c.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
                continue;
            };
            let aman = nama.replace('&', "&amp;").replace('<', "&lt;");
            let isi = format!(
                "<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>{aman}</title>\
                 <body style=\"font:17px/1.6 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;text-align:center;color-scheme:light dark\">\
                 <h1 style=\"font-size:22px;margin:0\">Kembali ke aplikasi {aman}</h1><p>Halaman ini boleh ditutup.</p></body></html>"
            );
            let _ = c.write_all(
                format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n{isi}",
                    isi.len()
                )
                .as_bytes(),
            );
            let mut tujuan = kembali.clone();
            if let Ok(j) = Url::parse(&format!("http://127.0.0.1/?{q}")) {
                for (k, v) in j.query_pairs().filter(|(k, _)| matches!(k.as_ref(), "code" | "state" | "error")) {
                    tujuan.query_pairs_mut().append_pair(&k, &v);
                }
            }
            *app.state::<Google>().menunggu.lock().unwrap() = None;
            if let Some(w) = app.get_webview_window(JENDELA) {
                let _ = w.navigate(tujuan);
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
            return;
        }
    });
    Ok(())
}

/// Kembali ke aplikasi tanpa jawaban Google (dibatalkan): muat ulang sekali supaya tombol tidak terus berputar.
/// Jawaban yang datang belakangan tetap diterima.
fn batal_google(w: &WebviewWindow) {
    let g = w.state::<Google>();
    let Some(urut) = *g.menunggu.lock().unwrap() else { return };
    let w = w.clone();
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_millis(1500));
        let g = w.state::<Google>();
        let mut m = g.menunggu.lock().unwrap();
        if *m == Some(urut) {
            *m = None;
            let _ = w.eval("location.reload()");
        }
    });
}

/// "qris-12.png" → "qris-12 (1).png" bila sudah ada.
fn nama_kosong(p: PathBuf) -> PathBuf {
    if !p.exists() {
        return p;
    }
    let batang = p.file_stem().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
    let akhir = p.extension().map(|s| format!(".{}", s.to_string_lossy())).unwrap_or_default();
    (1..1000).map(|i| p.with_file_name(format!("{batang} ({i}){akhir}"))).find(|q| !q.exists()).unwrap_or(p)
}

fn cek_versi(app: &AppHandle, i: &Isian) {
    let Some((versi, unduh)) = ambil_versi(&i.pembaruan) else { return };
    if !lebih_baru(&versi, &i.versi) || !unduh.starts_with("https://") {
        return;
    }
    let ya = app
        .dialog()
        .message(format!("Versi {versi} sudah bisa diunduh."))
        .title("Versi baru tersedia")
        .buttons(MessageDialogButtons::OkCancelCustom("Unduh".into(), "Nanti".into()))
        .blocking_show();
    if ya {
        let _ = app.opener().open_url(unduh, None::<&str>);
    }
}

fn ambil_versi(alamat: &str) -> Option<(String, String)> {
    let agen: ureq::Agent = ureq::Agent::config_builder().timeout_global(Some(Duration::from_secs(10))).build().into();
    let teks = agen
        .get(alamat)
        .header("Accept", "application/json")
        .header("User-Agent", "aplikasi-toko")
        .call()
        .ok()?
        .body_mut()
        .read_to_string()
        .ok()?;
    let j: serde_json::Value = serde_json::from_str(&teks).ok()?;
    let s = |k: &str| j.get(k).and_then(|v| v.as_str()).map(str::to_string);
    if let Some(tag) = s("tag_name") {
        return Some((tag.trim_start_matches("app-").trim_start_matches('v').to_string(), s("html_url")?));
    }
    Some((s("versi")?, s(std::env::consts::OS)?))
}

fn lebih_baru(a: &str, b: &str) -> bool {
    let urai = |s: &str| s.split('.').map(|x| x.parse::<u32>().ok()).collect::<Option<Vec<_>>>();
    matches!((urai(a), urai(b)), (Some(x), Some(y)) if x > y)
}

/// Uji asap CI: laporkan keadaan halaman ke stdout lalu keluar.
#[cfg(feature = "uji")]
fn uji(w: WebviewWindow) {
    std::thread::spawn(move || {
        std::thread::sleep(Duration::from_secs(8));
        let _ = w.eval(
            "location.href='https://toko.invalid/toko/v1/auth/google?state=S&return_to='+encodeURIComponent(location.origin+'/masuk/?ke=dasbor%2F')",
        );
        std::thread::sleep(Duration::from_secs(8));
        let _ = w.eval(
            "location.href='https://uji.invalid/?d='+encodeURIComponent(JSON.stringify({asal:location.origin,aman:isSecureContext,\
             kripto:!!(crypto&&crypto.subtle),aplikasi:window.TOKO_APLIKASI||null,judul:document.title,teks:document.body.innerText.slice(0,600),alamat:location.href,\
             galat:!!document.querySelector('.banner-galat'),simpan:(()=>{try{localStorage.setItem('u','1');return true}catch{return false}})()}))",
        );
    });
}

#[cfg(test)]
mod uji_satuan {
    use super::*;

    #[test]
    fn versi() {
        assert!(lebih_baru("1.10.0", "1.9.3"));
        assert!(!lebih_baru("1.0.0", "1.0.0"));
        assert!(!lebih_baru("rusak", "1.0.0"));
    }

    #[test]
    fn asal() {
        let u = |s: &str| Url::parse(s).unwrap();
        assert!(milik_sendiri(&u("tauri://localhost/harga/"), None));
        assert!(milik_sendiri(&u("http://tauri.localhost/"), None));
        assert!(!milik_sendiri(&u("https://jahat.com/"), None));
        let s = u("https://tokosaya.com/");
        assert!(milik_sendiri(&u("https://tokosaya.com/masuk"), Some(&s)));
        assert!(!milik_sendiri(&u("https://tokosaya.com.jahat.com/"), Some(&s)));
    }
}
