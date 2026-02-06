use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use chrono::Local;
use directories::UserDirs;
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;

#[derive(Debug, Clone, Serialize)]
pub struct AppPaths {
    pub desktop_path: PathBuf,
    pub documents_path: PathBuf,
    pub vault_path: PathBuf,
    pub vault_documents: PathBuf,
    pub vault_images: PathBuf,
    pub vault_videos: PathBuf,
    pub vault_archives: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub opacity: f64,
    pub width: u32,
    pub height: u32,
    pub always_on_top: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            opacity: 0.88,
            width: 320,
            height: 450,
            always_on_top: true,
        }
    }
}

pub struct AppState {
    pub paths: Mutex<Option<AppPaths>>,
    pub settings: Mutex<AppSettings>,
    pub settings_path: Mutex<Option<PathBuf>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            paths: Mutex::new(None),
            settings: Mutex::new(AppSettings::default()),
            settings_path: Mutex::new(None),
        }
    }
}

fn init_environment() -> Result<AppPaths, String> {
    println!("========================================");
    println!("ogDesk 环境初始化开始...");
    println!("========================================");

    let user_dirs = UserDirs::new().ok_or("无法获取用户目录信息")?;

    let desktop_path = user_dirs
        .desktop_dir()
        .ok_or("无法获取桌面路径")?
        .to_path_buf();

    let documents_path = user_dirs
        .document_dir()
        .ok_or("无法获取文档路径")?
        .to_path_buf();

    println!("检测到桌面路径: {:?}", desktop_path);
    println!("检测到文档路径: {:?}", documents_path);

    let vault_path = documents_path.join("ogDesk_Vault");
    let vault_documents = vault_path.join("Documents");
    let vault_images = vault_path.join("Images");
    let vault_videos = vault_path.join("Videos");
    let vault_archives = vault_path.join("Archives");

    let folders = [&vault_path, &vault_documents, &vault_images, &vault_videos, &vault_archives];
    
    for folder in &folders {
        if !folder.exists() {
            fs::create_dir_all(folder).map_err(|e| format!("创建文件夹失败 {:?}: {}", folder, e))?;
            println!("已创建文件夹: {:?}", folder);
        } else {
            println!("文件夹已存在: {:?}", folder);
        }
    }

    println!("========================================");
    println!("ogDesk 金库路径: {:?}", vault_path);
    println!("  - Documents: {:?}", vault_documents);
    println!("  - Images: {:?}", vault_images);
    println!("  - Videos: {:?}", vault_videos);
    println!("  - Archives: {:?}", vault_archives);
    println!("========================================");
    println!("ogDesk 环境初始化完成!");
    println!("========================================");

    Ok(AppPaths {
        desktop_path,
        documents_path,
        vault_path,
        vault_documents,
        vault_images,
        vault_videos,
        vault_archives,
    })
}

#[tauri::command]
fn get_app_paths(state: tauri::State<AppState>) -> Result<AppPaths, String> {
    let paths = state.paths.lock().map_err(|e| e.to_string())?;
    paths.clone().ok_or("应用路径尚未初始化".to_string())
}

#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

fn get_category_folder(extension: &str) -> &'static str {
    let ext_lower = extension.to_lowercase();
    match ext_lower.as_str() {
        // Documents
        "doc" | "docx" | "pdf" | "txt" | "rtf" | "odt" | "xls" | "xlsx" | "ppt" | "pptx" 
        | "csv" | "md" | "json" | "xml" | "html" | "htm" => "Documents",
        // Images
        "jpg" | "jpeg" | "png" | "gif" | "bmp" | "webp" | "svg" | "ico" | "tiff" | "tif" 
        | "psd" | "ai" | "eps" | "raw" | "cr2" | "nef" | "heic" | "heif" => "Images",
        // Videos
        "mp4" | "avi" | "mkv" | "mov" | "wmv" | "flv" | "webm" | "m4v" | "mpeg" | "mpg" 
        | "3gp" | "ts" | "vob" => "Videos",
        // Archives
        "zip" | "rar" | "7z" | "tar" | "gz" | "bz2" | "xz" | "iso" | "dmg" | "cab" => "Archives",
        // Default to Documents for unknown types
        _ => "Documents",
    }
}

fn get_unique_filename(target_dir: &Path, original_name: &str) -> PathBuf {
    let target_path = target_dir.join(original_name);
    
    if !target_path.exists() {
        return target_path;
    }
    
    // File exists, add timestamp suffix
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    
    let path = Path::new(original_name);
    let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or("file");
    let extension = path.extension().and_then(|s| s.to_str());
    
    let new_name = match extension {
        Some(ext) => format!("{}_{}.{}", stem, timestamp, ext),
        None => format!("{}_{}", stem, timestamp),
    };
    
    target_dir.join(new_name)
}

#[derive(Debug, Clone, Serialize)]
pub struct OrganizeResult {
    pub success: bool,
    pub source_path: String,
    pub target_path: String,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ArchivedFile {
    pub name: String,
    pub path: String,
    pub category: String,
    pub date_folder: String,
}

#[tauri::command]
fn organize_file(file_path: String, state: tauri::State<AppState>) -> Result<OrganizeResult, String> {
    let paths = state.paths.lock().map_err(|e| e.to_string())?;
    let app_paths = paths.as_ref().ok_or("应用路径尚未初始化")?;
    
    let source_path = PathBuf::from(&file_path);
    
    // Validate source file exists
    if !source_path.exists() {
        return Err(format!("源文件不存在: {}", file_path));
    }
    
    if !source_path.is_file() {
        return Err(format!("路径不是文件: {}", file_path));
    }
    
    // Get file extension and determine category
    let extension = source_path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("");
    
    let category = get_category_folder(extension);
    
    // Get current date for subfolder (YYYY-MM format)
    let date_folder = Local::now().format("%Y-%m").to_string();
    
    // Build target directory: ogDesk_Vault/{Category}/{YYYY-MM}/
    let category_base = match category {
        "Documents" => &app_paths.vault_documents,
        "Images" => &app_paths.vault_images,
        "Videos" => &app_paths.vault_videos,
        "Archives" => &app_paths.vault_archives,
        _ => &app_paths.vault_documents,
    };
    
    let target_dir = category_base.join(&date_folder);
    
    // Ensure target directory exists
    fs::create_dir_all(&target_dir)
        .map_err(|e| format!("创建目标文件夹失败: {}", e))?;
    
    // Get original filename
    let file_name = source_path
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or("无法获取文件名")?;
    
    // Handle filename conflicts
    let target_path = get_unique_filename(&target_dir, file_name);
    
    // Perform the move operation
    // Try rename first (faster for same drive), fallback to copy+delete for cross-drive
    if let Err(_) = fs::rename(&source_path, &target_path) {
        // Cross-drive move: copy then delete
        fs::copy(&source_path, &target_path)
            .map_err(|e| format!("复制文件失败: {}", e))?;
        fs::remove_file(&source_path)
            .map_err(|e| format!("删除源文件失败: {}", e))?;
    }
    
    let target_path_str = target_path.to_string_lossy().to_string();
    
    println!("========================================");
    println!("文件已从桌面成功归档至：{}", target_path_str);
    println!("========================================");
    
    Ok(OrganizeResult {
        success: true,
        source_path: file_path,
        target_path: target_path_str.clone(),
        message: format!("文件已成功归档至：{}", target_path_str),
    })
}

#[tauri::command]
fn get_archived_files(state: tauri::State<AppState>) -> Result<Vec<ArchivedFile>, String> {
    let paths = state.paths.lock().map_err(|e| e.to_string())?;
    let app_paths = paths.as_ref().ok_or("应用路径尚未初始化")?;
    
    let mut files = Vec::new();
    let categories = [
        ("Documents", &app_paths.vault_documents),
        ("Images", &app_paths.vault_images),
        ("Videos", &app_paths.vault_videos),
        ("Archives", &app_paths.vault_archives),
    ];
    
    for (category, category_path) in &categories {
        if !category_path.exists() {
            continue;
        }
        
        if let Ok(date_folders) = fs::read_dir(category_path) {
            for date_entry in date_folders.flatten() {
                let date_path = date_entry.path();
                if !date_path.is_dir() {
                    continue;
                }
                
                let date_folder = date_path
                    .file_name()
                    .and_then(|s| s.to_str())
                    .unwrap_or("")
                    .to_string();
                
                if let Ok(file_entries) = fs::read_dir(&date_path) {
                    for file_entry in file_entries.flatten() {
                        let file_path = file_entry.path();
                        if file_path.is_file() {
                            let name = file_path
                                .file_name()
                                .and_then(|s| s.to_str())
                                .unwrap_or("")
                                .to_string();
                            
                            files.push(ArchivedFile {
                                name,
                                path: file_path.to_string_lossy().to_string(),
                                category: category.to_string(),
                                date_folder: date_folder.clone(),
                            });
                        }
                    }
                }
            }
        }
    }
    
    Ok(files)
}

#[tauri::command]
fn open_file(file_path: String) -> Result<(), String> {
    let path = PathBuf::from(&file_path);
    if !path.exists() {
        return Err(format!("文件不存在: {}", file_path));
    }
    
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &file_path])
            .spawn()
            .map_err(|e| format!("打开文件失败: {}", e))?;
    }
    
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&file_path)
            .spawn()
            .map_err(|e| format!("打开文件失败: {}", e))?;
    }
    
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&file_path)
            .spawn()
            .map_err(|e| format!("打开文件失败: {}", e))?;
    }
    
    Ok(())
}

#[tauri::command]
fn open_file_location(file_path: String) -> Result<(), String> {
    let path = PathBuf::from(&file_path);
    if !path.exists() {
        return Err(format!("文件不存在: {}", file_path));
    }
    
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .args(["/select,", &file_path])
            .spawn()
            .map_err(|e| format!("打开文件位置失败: {}", e))?;
    }
    
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .args(["-R", &file_path])
            .spawn()
            .map_err(|e| format!("打开文件位置失败: {}", e))?;
    }
    
    #[cfg(target_os = "linux")]
    {
        if let Some(parent) = path.parent() {
            std::process::Command::new("xdg-open")
                .arg(parent)
                .spawn()
                .map_err(|e| format!("打开文件位置失败: {}", e))?;
        }
    }
    
    Ok(())
}

fn load_settings(settings_path: &Path) -> AppSettings {
    if settings_path.exists() {
        if let Ok(content) = fs::read_to_string(settings_path) {
            if let Ok(settings) = serde_json::from_str(&content) {
                return settings;
            }
        }
    }
    AppSettings::default()
}

fn save_settings(settings_path: &Path, settings: &AppSettings) -> Result<(), String> {
    let content = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("序列化设置失败: {}", e))?;
    fs::write(settings_path, content)
        .map_err(|e| format!("保存设置失败: {}", e))?;
    Ok(())
}

#[tauri::command]
fn get_settings(state: tauri::State<AppState>) -> Result<AppSettings, String> {
    let settings = state.settings.lock().map_err(|e| e.to_string())?;
    Ok(settings.clone())
}

#[tauri::command]
fn update_settings(
    opacity: Option<f64>,
    width: Option<u32>,
    height: Option<u32>,
    always_on_top: Option<bool>,
    state: tauri::State<AppState>,
    app: tauri::AppHandle,
) -> Result<AppSettings, String> {
    let mut settings = state.settings.lock().map_err(|e| e.to_string())?;
    
    if let Some(o) = opacity {
        settings.opacity = o.clamp(0.3, 1.0);
    }
    if let Some(w) = width {
        settings.width = w.clamp(200, 800);
    }
    if let Some(h) = height {
        settings.height = h.clamp(300, 1000);
    }
    if let Some(top) = always_on_top {
        settings.always_on_top = top;
    }
    
    // Apply settings to main window
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize {
            width: settings.width,
            height: settings.height,
        }));
        let _ = window.set_always_on_top(settings.always_on_top);
        // Emit event to frontend for opacity update
        let _ = window.emit("settings-changed", settings.clone());
    }
    
    // Save to file
    let settings_path = state.settings_path.lock().map_err(|e| e.to_string())?;
    if let Some(path) = settings_path.as_ref() {
        save_settings(path, &settings)?;
    }
    
    Ok(settings.clone())
}

#[tauri::command]
fn open_settings_window(app: tauri::AppHandle) -> Result<(), String> {
    // Check if settings window already exists
    if let Some(window) = app.get_webview_window("settings") {
        let _ = window.show();
        let _ = window.set_focus();
        return Ok(());
    }
    
    // Create new settings window
    let _settings_window = tauri::WebviewWindowBuilder::new(
        &app,
        "settings",
        tauri::WebviewUrl::App("/settings.html".into()),
    )
    .title("ogDesk 设置")
    .inner_size(360.0, 400.0)
    .resizable(false)
    .decorations(true)
    .center()
    .build()
    .map_err(|e| format!("创建设置窗口失败: {}", e))?;
    
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(AppState::default())
        .setup(|app| {
            match init_environment() {
                Ok(paths) => {
                    let state = app.state::<AppState>();
                    
                    // Setup settings path and load settings
                    let settings_file = paths.vault_path.join("settings.json");
                    let loaded_settings = load_settings(&settings_file);
                    
                    {
                        let mut state_paths = state.paths.lock().unwrap();
                        *state_paths = Some(paths);
                    }
                    {
                        let mut state_settings = state.settings.lock().unwrap();
                        *state_settings = loaded_settings.clone();
                    }
                    {
                        let mut state_settings_path = state.settings_path.lock().unwrap();
                        *state_settings_path = Some(settings_file);
                    }
                    
                    // Apply loaded settings to main window
                    if let Some(window) = app.get_webview_window("main") {
                        let _ = window.set_size(tauri::Size::Physical(tauri::PhysicalSize {
                            width: loaded_settings.width,
                            height: loaded_settings.height,
                        }));
                        let _ = window.set_always_on_top(loaded_settings.always_on_top);
                    }
                }
                Err(e) => {
                    eprintln!("环境初始化失败: {}", e);
                }
            }
            
            // Setup system tray
            let show_item = MenuItem::with_id(app, "show", "显示窗口", true, None::<&str>)?;
            let hide_item = MenuItem::with_id(app, "hide", "隐藏窗口", true, None::<&str>)?;
            let settings_item = MenuItem::with_id(app, "settings", "设置", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
            
            let menu = Menu::with_items(app, &[&show_item, &hide_item, &settings_item, &quit_item])?;
            
            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    match event.id.as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "hide" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.hide();
                            }
                        }
                        "settings" => {
                            let _ = open_settings_window(app.clone());
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click { button: tauri::tray::MouseButton::Left, .. } = event {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;
            
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            greet,
            get_app_paths,
            organize_file,
            get_archived_files,
            open_file,
            open_file_location,
            get_settings,
            update_settings,
            open_settings_window
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
