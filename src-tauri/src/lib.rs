use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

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
    .invoke_handler(tauri::generate_handler![
      load_data,
      save_data,
      wipe_data,
      get_data_path,
      load_dynamic_data,
      get_app_version,
      get_system_username,
      open_external_url,
      log_error,
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
