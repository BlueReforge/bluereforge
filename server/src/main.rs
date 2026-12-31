mod routes;
mod storage;

use axum::{
    extract::DefaultBodyLimit,
    http::{header, HeaderValue, Method},
    routing::{delete, get, post},
    Router,
};
use std::collections::HashSet;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::sync::broadcast;
use tokio::time::sleep;
use tower_http::{cors::CorsLayer, services::ServeDir};

use storage::AppState;

fn resolve_repo_path(candidates: &[&str]) -> PathBuf {
    for candidate in candidates {
        let p = PathBuf::from(candidate);
        if p.exists() {
            return p;
        }
    }
    PathBuf::from(candidates[0])
}

fn normalize_display_path(path: PathBuf) -> PathBuf {
    let canonical = fs::canonicalize(&path).unwrap_or(path);

    #[cfg(windows)]
    {
        let mut components = canonical.components();
        if let Some(Component::Prefix(prefix)) = components.next() {
            if let std::path::Prefix::VerbatimDisk(drive) = prefix.kind() {
                let mut clean = PathBuf::from(format!("{}:\\", drive as char));
                for comp in components {
                    clean.push(comp);
                }
                return clean;
            }
        }
    }

    canonical
}

fn list_upload_files(dir: &Path) -> HashSet<String> {
    let mut set = HashSet::new();
    let Ok(entries) = fs::read_dir(dir) else {
        return set;
    };
    for entry in entries.flatten() {
        let Ok(ft) = entry.file_type() else {
            continue;
        };
        if !ft.is_file() {
            continue;
        }
        let file_name = entry.file_name();
        let Some(name) = file_name.to_str() else {
            continue;
        };
        if name.starts_with('.') {
            continue;
        }
        set.insert(format!("/uploads/{name}"));
    }
    set
}

fn spawn_uploads_watcher(state: AppState, uploads_dir: PathBuf) {
    tokio::spawn(async move {
        let mut known = list_upload_files(&uploads_dir);

        loop {
            sleep(Duration::from_millis(1200)).await;
            let current = list_upload_files(&uploads_dir);

            let removed: Vec<String> = known.difference(&current).cloned().collect();
            known = current;

            if removed.is_empty() {
                continue;
            }

            let Ok(entries) = fs::read_dir(&state.sections_dir) else {
                continue;
            };

            for entry in entries.flatten() {
                let path = entry.path();
                if path.extension().and_then(|s| s.to_str()) != Some("json") {
                    continue;
                }
                let Some(section_name) = path.file_stem().and_then(|s| s.to_str()) else {
                    continue;
                };

                let Ok(raw) = fs::read_to_string(&path) else {
                    continue;
                };
                let Ok(mut doc) = serde_json::from_str::<serde_json::Value>(&raw) else {
                    continue;
                };

                let Some(data) = doc.get_mut("data").and_then(|v| v.as_object_mut()) else {
                    continue;
                };

                let current_src = data
                    .get("backgroundSrc")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();

                if current_src.is_empty() || !removed.contains(&current_src) {
                    continue;
                }

                data.insert("backgroundSrc".to_string(), serde_json::json!(""));
                data.insert("backgroundType".to_string(), serde_json::json!("image"));
                data.insert("videoPosterSrc".to_string(), serde_json::json!(""));

                let updated_at = chrono::Utc::now().to_rfc3339();
                doc["updatedAt"] = serde_json::json!(updated_at);
                doc["updatedBy"] = serde_json::json!("fs-watcher");

                let serialized = match serde_json::to_string_pretty(&doc) {
                    Ok(s) => s,
                    Err(_) => continue,
                };
                let tmp_path = path.with_extension("json.tmp");
                if fs::write(&tmp_path, serialized).is_ok() && fs::rename(&tmp_path, &path).is_ok() {
                    let event = serde_json::json!({
                        "type": "section_updated",
                        "section": section_name,
                        "updatedAt": updated_at,
                        "updatedBy": "fs-watcher",
                        "removedMedia": current_src,
                        "data": doc["data"],
                    });
                    let _ = state.tx.send(event.to_string());
                }
            }
        }
    });
}

#[tokio::main]
async fn main() {
    let data_dir = normalize_display_path(resolve_repo_path(&["data", "server/data"]));

    let sections_dir = match std::env::var("SECTIONS_DIR") {
        Ok(v) if !v.trim().is_empty() => PathBuf::from(v.trim()),
        _ => resolve_repo_path(&[
            "../public/data/sections",
            "public/data/sections",
            "./staging/data/sections",
        ]),
    };
    let uploads_dir = match std::env::var("UPLOADS_DIR") {
        Ok(v) if !v.trim().is_empty() => PathBuf::from(v.trim()),
        _ => resolve_repo_path(&[
            "../public/uploads",
            "public/uploads",
            "./staging/uploads",
        ]),
    };

    fs::create_dir_all(&sections_dir).expect("failed to create SECTIONS_DIR");
    fs::create_dir_all(&uploads_dir).expect("failed to create UPLOADS_DIR");

    let sections_dir = normalize_display_path(sections_dir);
    let uploads_dir = normalize_display_path(uploads_dir);

    println!("SECTIONS_DIR = {}", sections_dir.display());
    println!("UPLOADS_DIR  = {}", uploads_dir.display());

    let db_path = std::env::var("STAFF_DB_PATH")
        .ok()
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| {
            data_dir
                .join("staff.db")
                .to_string_lossy()
                .into_owned()
        });
    let conn = storage::init_db(&db_path).expect("failed to open staff.db");

    let (tx, _) = broadcast::channel::<String>(256);

    let state = AppState {
        db: Arc::new(Mutex::new(conn)),
        sections_dir,
        tx,
    };

    spawn_uploads_watcher(state.clone(), uploads_dir.clone());

    let cors = CorsLayer::new()
        .allow_origin([
            HeaderValue::from_static("http://localhost:5173"),
            HeaderValue::from_static("http://127.0.0.1:5173"),
        ])
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION])
        .allow_credentials(true);

    let app = Router::new()
        .route("/api/auth/login", post(routes::auth::login))
        .route("/api/auth/me", get(routes::auth::me))
        .route("/api/auth/logout", post(routes::auth::logout))
        .route(
            "/api/sections/{section}",
            get(routes::sections::get_section).put(routes::sections::update_section),
        )
        .route("/api/upload", post(routes::upload::upload_media))
        .route("/api/ws", get(routes::ws::ws_updates))
        .route(
            "/api/games",
            get(routes::sections::list_games).post(routes::sections::upsert_game),
        )
        .route("/api/media", get(routes::media::list_media))
        .route("/api/media/rename", post(routes::media::rename_media))
        .route("/api/media/{name}", delete(routes::media::delete_media))
        .route("/api/media/purge-unused", post(routes::media::purge_unused_media))
        .nest_service("/uploads", ServeDir::new(uploads_dir))
        .layer(DefaultBodyLimit::max(210 * 1024 * 1024))
        .layer(cors)
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("0.0.0.0:8787")
        .await
        .expect("failed to bind 0.0.0.0:8787");
    println!("BlueReforge Rust server listening on http://0.0.0.0:8787");
    axum::serve(listener, app).await.unwrap();
}