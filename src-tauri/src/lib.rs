use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WindowEvent};
use tauri_plugin_deep_link::DeepLinkExt;

static GASTER_LOCK_ACTIVE: AtomicBool = AtomicBool::new(false);
static GASTER_WATCHDOG_RUNNING: AtomicBool = AtomicBool::new(false);
static RECOVERY_LISTENER_ACTIVE: AtomicBool = AtomicBool::new(false);
static PENDING_AUTH_RECOVERY_PAYLOAD: Mutex<Option<serde_json::Value>> = Mutex::new(None);

fn extract_deep_link_url<'a, I>(args: I) -> Option<String>
where
  I: IntoIterator<Item = &'a str>,
{
  args
    .into_iter()
    .find(|arg| arg.to_ascii_lowercase().starts_with("limbustracker://"))
    .map(|s| s.to_string())
}

fn dispatch_auth_recovery_payload(app: &AppHandle, payload: serde_json::Value) {
  if let Ok(mut pending) = PENDING_AUTH_RECOVERY_PAYLOAD.lock() {
    *pending = Some(payload.clone());
  }
  let _ = app.emit("auth-recovery-callback", payload);
  if let Some(win) = app.get_webview_window("main") {
    let _ = win.unminimize();
    let _ = win.show();
    let _ = win.set_focus();
  }
}

fn resolve_save_path(app: &AppHandle) -> Result<PathBuf, String> {
  let docs_dir = app
    .path()
    .document_dir()
    .map_err(|e| format!("Failed to resolve Documents directory: {e}"))?;
  Ok(docs_dir.join("LimbusTrackerSave.json"))
}

#[tauri::command]
fn load_data(app: AppHandle) -> Result<serde_json::Value, String> {
  let save_path = resolve_save_path(&app)?;
  if !save_path.exists() {
    return Ok(serde_json::Value::Null);
  }
  let raw = fs::read_to_string(&save_path)
    .map_err(|e| format!("Failed to read save file: {e}"))?;
  serde_json::from_str(&raw).map_err(|e| format!("Failed to parse save file JSON: {e}"))
}

#[tauri::command]
fn save_data(app: AppHandle, data: serde_json::Value) -> Result<bool, String> {
  let save_path = resolve_save_path(&app)?;
  if let Some(parent) = save_path.parent() {
    fs::create_dir_all(parent)
      .map_err(|e| format!("Failed to create Documents directory: {e}"))?;
  }
  let serialized = serde_json::to_string_pretty(&data)
    .map_err(|e| format!("Failed to serialize save data: {e}"))?;
  let tmp_path = save_path.with_extension("json.tmp");
  fs::write(&tmp_path, serialized)
    .map_err(|e| format!("Failed to write temp save file: {e}"))?;
  fs::rename(&tmp_path, &save_path)
    .map_err(|e| format!("Failed to commit save file: {e}"))?;
  Ok(true)
}

#[tauri::command]
fn wipe_data(app: AppHandle) -> Result<bool, String> {
  let save_path = resolve_save_path(&app)?;
  if save_path.exists() {
    fs::remove_file(&save_path).map_err(|e| format!("Failed to delete save file: {e}"))?;
  }
  if let Ok(docs_dir) = app.path().document_dir() {
    let arg_file = docs_dir.join("do_not_read.txt");
    if arg_file.exists() {
      let _ = fs::remove_file(arg_file);
    }
  }
  Ok(true)
}

#[tauri::command]
fn get_data_path(app: AppHandle) -> Result<String, String> {
  let save_path = resolve_save_path(&app)?;
  Ok(save_path.to_string_lossy().to_string())
}

#[tauri::command]
fn load_dynamic_data(app: AppHandle) -> Result<serde_json::Value, String> {
  if let Ok(app_dir) = app.path().app_data_dir() {
    let dyn_path = app_dir.join("dynamicData.json");
    if dyn_path.exists() {
      if let Ok(raw) = fs::read_to_string(&dyn_path) {
        if let Ok(parsed) = serde_json::from_str(&raw) {
          return Ok(parsed);
        }
      }
    }
  }
  Ok(serde_json::json!({
    "identities": [],
    "egos": [],
    "activeBanner": null
  }))
}

#[tauri::command]
fn get_app_version(app: AppHandle) -> String {
  app.package_info().version.to_string()
}

#[tauri::command]
fn get_system_username() -> String {
  std::env::var("USERNAME")
    .or_else(|_| std::env::var("USER"))
    .unwrap_or_else(|_| "Manager".to_string())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<bool, String> {
  if !url.starts_with("https://") && !url.starts_with("http://") {
    return Err("Only http/https URLs are permitted".to_string());
  }
  #[cfg(target_os = "windows")]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    std::process::Command::new("cmd")
      .args(["/C", "start", "", &url])
      .creation_flags(CREATE_NO_WINDOW)
      .spawn()
      .map_err(|e| format!("Failed to open URL: {e}"))?;
  }
  #[cfg(not(target_os = "windows"))]
  {
    std::process::Command::new("xdg-open")
      .arg(&url)
      .spawn()
      .map_err(|e| format!("Failed to open URL: {e}"))?;
  }
  Ok(true)
}

#[tauri::command]
async fn download_update(app: AppHandle, url: String, filename: Option<String>) -> Result<bool, String> {
  if !url.starts_with("https://") {
    return Err("Only https update URLs are permitted".to_string());
  }
  let safe_name = filename
    .unwrap_or_else(|| "LimbusTrackerSetup.exe".to_string())
    .replace(['/', '\\', ':'], "_");
  let tmp_path = std::env::temp_dir().join(&safe_name);
  let tmp_str = tmp_path.to_string_lossy().to_string();

  let app_for_dl = app.clone();
  let url_for_dl = url.clone();
  let tmp_for_dl = tmp_path.clone();

  tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
    #[cfg(target_os = "windows")]
    use std::os::windows::process::CommandExt;
    #[cfg(target_os = "windows")]
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    let _ = fs::remove_file(&tmp_for_dl);
    let _ = app_for_dl.emit("update-progress", 5u32);

    // Query final Content-Length via HEAD so we can emit smooth progress
    let mut head_cmd = std::process::Command::new("curl.exe");
    head_cmd.args(["-sIL", "--ssl-no-revoke", &url_for_dl]);
    #[cfg(target_os = "windows")]
    head_cmd.creation_flags(CREATE_NO_WINDOW);
    let total_bytes: u64 = head_cmd
      .output()
      .ok()
      .and_then(|out| {
        let txt = String::from_utf8_lossy(&out.stdout);
        txt
          .lines()
          .filter(|l| l.to_ascii_lowercase().starts_with("content-length:"))
          .last()
          .and_then(|l| l.split(':').nth(1))
          .and_then(|v| v.trim().parse::<u64>().ok())
      })
      .unwrap_or(30_000_000);

    let mut dl_cmd = std::process::Command::new("curl.exe");
    dl_cmd.args(["-sSLf", "--ssl-no-revoke", "-o", &tmp_str, &url_for_dl]);
    #[cfg(target_os = "windows")]
    dl_cmd.creation_flags(CREATE_NO_WINDOW);

    let mut child = dl_cmd
      .spawn()
      .map_err(|e| format!("Failed to launch updater download: {e}"))?;

    loop {
      match child.try_wait() {
        Ok(Some(status)) => {
          if !status.success() {
            let _ = fs::remove_file(&tmp_for_dl);
            return Err(format!("Download failed with exit status {status}"));
          }
          break;
        }
        Ok(None) => {
          if let Ok(meta) = fs::metadata(&tmp_for_dl) {
            let pct = ((meta.len() as f64 / total_bytes.max(1) as f64) * 95.0).clamp(5.0, 95.0) as u32;
            let _ = app_for_dl.emit("update-progress", pct);
          }
          std::thread::sleep(std::time::Duration::from_millis(180));
        }
        Err(e) => return Err(format!("Download wait error: {e}")),
      }
    }

    let _ = app_for_dl.emit("update-progress", 100u32);
    Ok(())
  })
  .await
  .map_err(|e| format!("Updater task failed: {e}"))??;

  // Spawn silent NSIS installer detached, then exit running Tauri app so files overwrite cleanly
  #[cfg(target_os = "windows")]
  {
    use std::os::windows::process::CommandExt;
    const DETACHED_PROCESS: u32 = 0x00000008;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    std::process::Command::new(&tmp_path)
      .arg("/S")
      .creation_flags(DETACHED_PROCESS | CREATE_NO_WINDOW)
      .spawn()
      .map_err(|e| format!("Failed to launch installer: {e}"))?;
  }

  let app_to_exit = app.clone();
  std::thread::spawn(move || {
    std::thread::sleep(std::time::Duration::from_millis(600));
    app_to_exit.exit(0);
  });

  Ok(true)
}

#[tauri::command]
fn start_gaster_lock(app: AppHandle) -> Result<bool, String> {
  GASTER_LOCK_ACTIVE.store(true, Ordering::SeqCst);

  if let Some(win) = app.get_webview_window("main") {
    let _ = win.unminimize();
    let _ = win.show();
    let _ = win.set_fullscreen(true);
    let _ = win.set_always_on_top(true);
    let _ = win.set_focus();
  }

  // Spawn a single lightweight focus/fullscreen watchdog while cutscene is active
  if !GASTER_WATCHDOG_RUNNING.swap(true, Ordering::SeqCst) {
    let app_handle = app.clone();
    std::thread::spawn(move || {
      while GASTER_LOCK_ACTIVE.load(Ordering::SeqCst) {
        if let Some(win) = app_handle.get_webview_window("main") {
          if win.is_minimized().unwrap_or(false) {
            let _ = win.unminimize();
          }
          if !win.is_fullscreen().unwrap_or(true) {
            let _ = win.set_fullscreen(true);
          }
          if !win.is_focused().unwrap_or(true) {
            let _ = win.set_always_on_top(true);
            let _ = win.show();
            let _ = win.set_focus();
          }
        }
        std::thread::sleep(std::time::Duration::from_millis(250));
      }
      GASTER_WATCHDOG_RUNNING.store(false, Ordering::SeqCst);
    });
  }

  Ok(true)
}

#[tauri::command]
fn end_gaster_lock(app: AppHandle) -> Result<bool, String> {
  GASTER_LOCK_ACTIVE.store(false, Ordering::SeqCst);

  if let Some(win) = app.get_webview_window("main") {
    let _ = win.set_always_on_top(false);
    let _ = win.set_fullscreen(false);
    let _ = win.show();
    let _ = win.set_focus();
  }

  Ok(true)
}

#[tauri::command]
fn drop_arg_file(app: AppHandle) -> Result<String, String> {
  let docs_dir = app
    .path()
    .document_dir()
    .map_err(|e| format!("Failed to resolve Documents directory: {e}"))?;
  let _ = fs::create_dir_all(&docs_dir);
  let file_path = docs_dir.join("do_not_read.txt");
  let contents = concat!(
    "LIMBUS TRACKER // CRASH DUMP [UNINDEXED]\n",
    "========================================\n",
    "status: terminated unexpectedly\n",
    "frame_buffer: lost\n",
    "audio_head: jammed\n",
    "\n",
    "wait.\n",
    "you weren't supposed to look in here.\n",
    "it's dark out past the road.\n",
    "you can barely see the sky through the branches.\n",
    "\n",
    "the trees remember: CANOPY\n"
  );
  fs::write(&file_path, contents).map_err(|e| format!("Failed to write file: {e}"))?;
  Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
fn open_documents_folder(app: AppHandle) -> Result<bool, String> {
  let docs_dir = app
    .path()
    .document_dir()
    .map_err(|e| format!("Failed to resolve Documents directory: {e}"))?;
  #[cfg(target_os = "windows")]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    std::process::Command::new("explorer")
      .arg(&docs_dir)
      .creation_flags(CREATE_NO_WINDOW)
      .spawn()
      .map_err(|e| format!("Failed to open Documents folder: {e}"))?;
  }
  Ok(true)
}

#[tauri::command]
fn crash_app(app: AppHandle) -> Result<(), String> {
  GASTER_LOCK_ACTIVE.store(false, Ordering::SeqCst);
  if let Some(win) = app.get_webview_window("main") {
    let _ = win.set_always_on_top(false);
    let _ = win.set_fullscreen(false);
  }
  let app_to_exit = app.clone();
  std::thread::spawn(move || {
    std::thread::sleep(std::time::Duration::from_millis(80));
    app_to_exit.exit(0);
  });
  Ok(())
}

#[tauri::command]
fn start_auth_recovery_listener(app: AppHandle) -> Result<bool, String> {
  if RECOVERY_LISTENER_ACTIVE.swap(true, Ordering::SeqCst) {
    return Ok(true);
  }

  let listener = match std::net::TcpListener::bind("127.0.0.1:3000") {
    Ok(l) => l,
    Err(e) => {
      RECOVERY_LISTENER_ACTIVE.store(false, Ordering::SeqCst);
      return Err(format!("Could not bind localhost:3000 for auth recovery: {e}"));
    }
  };

  if let Err(e) = listener.set_nonblocking(true) {
    RECOVERY_LISTENER_ACTIVE.store(false, Ordering::SeqCst);
    return Err(format!("Failed to configure recovery listener: {e}"));
  }

  let app_handle = app.clone();
  std::thread::spawn(move || {
    use std::io::{Read, Write};
    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15 * 60);

    const RECOVERY_HTML: &str = r#"<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Limbus Tracker — Password Recovery</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0f0f10; color: #e5e5e5; display: grid; place-items: center; min-height: 100vh; }
    .card { max-width: 460px; padding: 28px; background: #18181b; border: 2px solid #c9a84c; border-radius: 12px; box-shadow: 0 20px 50px rgba(0,0,0,0.6); }
    h1 { margin: 0 0 10px; font-size: 18px; color: #f5d77f; }
    p { margin: 0; font-size: 14px; line-height: 1.5; color: #d4d4d8; }
    .err { color: #fca5a5; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="card">
    <h1 id="title">Verifying password recovery...</h1>
    <p id="msg">Passing recovery session back to Limbus Tracker.</p>
  </div>
  <script>
    (async function () {
      const title = document.getElementById('title');
      const msg = document.getElementById('msg');
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      try {
        const res = await fetch('/__auth_callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hash, search })
        });
        if (!res.ok) throw new Error('Callback status ' + res.status);
        const params = new URLSearchParams(hash.replace(/^#/, '') || search.replace(/^\?/, ''));
        const errDesc = params.get('error_description') || params.get('error');
        if (errDesc) {
          title.textContent = 'Recovery Link Error';
          msg.textContent = errDesc.replace(/\+/g, ' ');
          msg.className = 'err';
        } else {
          title.textContent = 'Password Recovery Verified';
          msg.textContent = 'You can close this browser tab and return to Limbus Tracker to enter your new password.';
        }
      } catch (e) {
        title.textContent = 'Could not reach Limbus Tracker';
        msg.textContent = 'Copy this entire URL from your browser address bar and paste it into Limbus Tracker -> Cloud Sync -> Forgot password.';
        msg.className = 'err';
      }
    })();
  </script>
</body>
</html>"#;

    while RECOVERY_LISTENER_ACTIVE.load(Ordering::SeqCst) && std::time::Instant::now() < deadline {
      match listener.accept() {
        Ok((mut stream, _)) => {
          let _ = stream.set_nonblocking(false);
          let _ = stream.set_read_timeout(Some(std::time::Duration::from_secs(3)));
          let mut buf = vec![0u8; 16384];
          let n = stream.read(&mut buf).unwrap_or(0);
          if n == 0 {
            continue;
          }
          let req = String::from_utf8_lossy(&buf[..n]).to_string();
          let first_line = req.lines().next().unwrap_or("");

          if first_line.starts_with("GET /favicon.ico") {
            let _ = stream.write_all(b"HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n");
            continue;
          }

          if first_line.starts_with("POST /__auth_callback") {
            let header_end = req.find("\r\n\r\n").map(|i| i + 4).unwrap_or(req.len());
            let content_len: usize = req[..header_end]
              .lines()
              .find_map(|l| {
                let lower = l.to_ascii_lowercase();
                lower.strip_prefix("content-length:").and_then(|v| v.trim().parse().ok())
              })
              .unwrap_or(0);

            let mut body_bytes = buf[header_end..n].to_vec();
            while body_bytes.len() < content_len && body_bytes.len() < 32768 {
              let mut extra = [0u8; 4096];
              match stream.read(&mut extra) {
                Ok(0) | Err(_) => break,
                Ok(m) => body_bytes.extend_from_slice(&extra[..m]),
              }
            }

            let body_str = String::from_utf8_lossy(&body_bytes);
            if let Ok(payload) = serde_json::from_str::<serde_json::Value>(&body_str) {
              dispatch_auth_recovery_payload(&app_handle, payload);
            }

            let resp = "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 11\r\nConnection: close\r\n\r\n{\"ok\":true}";
            let _ = stream.write_all(resp.as_bytes());
            break;
          }

          let resp = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
            RECOVERY_HTML.len(),
            RECOVERY_HTML
          );
          let _ = stream.write_all(resp.as_bytes());
        }
        Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
          std::thread::sleep(std::time::Duration::from_millis(100));
        }
        Err(_) => break,
      }
    }

    RECOVERY_LISTENER_ACTIVE.store(false, Ordering::SeqCst);
  });

  Ok(true)
}

#[tauri::command]
fn take_pending_auth_recovery() -> Option<serde_json::Value> {
  PENDING_AUTH_RECOVERY_PAYLOAD
    .lock()
    .ok()
    .and_then(|mut pending| pending.take())
}

#[tauri::command]
fn log_error(app: AppHandle, msg: String) -> Result<(), String> {
  if let Ok(app_dir) = app.path().app_data_dir() {
    let _ = fs::create_dir_all(&app_dir);
    let log_path = app_dir.join("crash.log");
    let _ = fs::OpenOptions::new()
      .create(true)
      .append(true)
      .open(log_path)
      .and_then(|mut f| {
        use std::io::Write;
        writeln!(f, "{msg}")
      });
  }
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
      if let Some(url) = extract_deep_link_url(argv.iter().map(|s| s.as_str())) {
        dispatch_auth_recovery_payload(app, serde_json::json!({ "url": url }));
      } else if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
      }
    }))
    .plugin(tauri_plugin_deep_link::init())
    .on_window_event(|window, event| {
      if GASTER_LOCK_ACTIVE.load(Ordering::SeqCst) {
        if let WindowEvent::Focused(false) = event {
          let _ = window.unminimize();
          let _ = window.show();
          let _ = window.set_fullscreen(true);
          let _ = window.set_always_on_top(true);
          let _ = window.set_focus();
        }
      }
    })
    .invoke_handler(tauri::generate_handler![
      load_data,
      save_data,
      wipe_data,
      get_data_path,
      load_dynamic_data,
      get_app_version,
      get_system_username,
      open_external_url,
      download_update,
      start_gaster_lock,
      end_gaster_lock,
      drop_arg_file,
      open_documents_folder,
      crash_app,
      log_error,
      start_auth_recovery_listener,
      take_pending_auth_recovery,
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      #[cfg(any(windows, target_os = "linux"))]
      {
        let _ = app.deep_link().register_all();
      }

      if let Ok(Some(urls)) = app.deep_link().get_current() {
        if let Some(url) = urls.into_iter().find(|u| u.scheme().eq_ignore_ascii_case("limbustracker")) {
          if let Ok(mut pending) = PENDING_AUTH_RECOVERY_PAYLOAD.lock() {
            *pending = Some(serde_json::json!({ "url": url.to_string() }));
          }
        }
      }

      let has_pending = PENDING_AUTH_RECOVERY_PAYLOAD
        .lock()
        .map(|p| p.is_some())
        .unwrap_or(false);
      if !has_pending {
        let args: Vec<String> = std::env::args().collect();
        if let Some(url) = extract_deep_link_url(args.iter().map(|s| s.as_str())) {
          if let Ok(mut pending) = PENDING_AUTH_RECOVERY_PAYLOAD.lock() {
            *pending = Some(serde_json::json!({ "url": url }));
          }
        }
      }

      let app_handle = app.handle().clone();
      app.deep_link().on_open_url(move |event| {
        for url in event.urls() {
          if url.scheme().eq_ignore_ascii_case("limbustracker") {
            dispatch_auth_recovery_payload(&app_handle, serde_json::json!({ "url": url.to_string() }));
            break;
          }
        }
      });

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
