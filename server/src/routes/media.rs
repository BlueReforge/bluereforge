use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;
use std::fs;
use std::path::{Path as FsPath, PathBuf};

use crate::routes::auth::get_authenticated_staff;
use crate::storage::AppState;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaEntry {
    pub name: String,
    pub url: String,
    pub size_bytes: u64,
    pub is_used: bool,
    pub used_in: Vec<String>,
}

#[derive(Deserialize)]
pub struct RenameMediaRequest {
    pub from_name: String,
    pub to_name: String,
}

fn sanitize_filename(name: &str) -> Option<String> {
    let trimmed = name.trim();
    if trimmed.is_empty() || trimmed.contains('/') || trimmed.contains('\\') || trimmed.contains("..") {
        return None;
    }
    Some(trimmed.to_string())
}

fn collect_json_strings(val: &Value, out: &mut Vec<String>) {
    match val {
        Value::String(s) => out.push(s.clone()),
        Value::Array(arr) => arr.iter().for_each(|v| collect_json_strings(v, out)),
        Value::Object(map) => map.values().for_each(|v| collect_json_strings(v, out)),
        _ => {}
    }
}

fn replace_json_strings(val: &mut Value, from_url: &str, to_url: &str) -> bool {
    let mut changed = false;
    match val {
        Value::String(s) if s == from_url => {
            *s = to_url.to_string();
            changed = true;
        }
        Value::Array(arr) => {
            for v in arr {
                if replace_json_strings(v, from_url, to_url) {
                    changed = true;
                }
            }
        }
        Value::Object(map) => {
            for v in map.values_mut() {
                if replace_json_strings(v, from_url, to_url) {
                    changed = true;
                }
            }
        }
        _ => {}
    }
    changed
}

fn scan_usage(sections_dir: &FsPath) -> std::collections::HashMap<String, Vec<String>> {
    let mut map = std::collections::HashMap::<String, Vec<String>>::new();
    let Ok(entries) = fs::read_dir(sections_dir) else {
        return map;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("json") {
            continue;
        }
        let label = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("section")
            .to_string();
        let Ok(raw) = fs::read_to_string(&path) else {
            continue;
        };
        let Ok(val) = serde_json::from_str::<Value>(&raw) else {
            continue;
        };
        let mut strings = Vec::new();
        collect_json_strings(&val, &mut strings);
        for s in strings {
            if let Some(name) = s.strip_prefix("/uploads/") {
                map.entry(name.to_string()).or_default().push(label.clone());
            }
        }
    }
    for refs in map.values_mut() {
        refs.sort();
        refs.dedup();
    }
    map
}

fn resolve_uploads_dir(sections_dir: &FsPath) -> PathBuf {
    if let Some(parent) = sections_dir.parent() {
        if parent.file_name().and_then(|s| s.to_str()) == Some("data") {
            if let Some(public_dir) = parent.parent() {
                return public_dir.join("uploads");
            }
        }
        if parent.file_name().and_then(|s| s.to_str()) == Some("public") {
            return parent.join("uploads");
        }
    }
    sections_dir.join("uploads")
}

pub async fn list_media(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    if get_authenticated_staff(&state, &headers).is_none() {
        return StatusCode::UNAUTHORIZED.into_response();
    }

    let uploads_dir = resolve_uploads_dir(&state.sections_dir);
    let usage = scan_usage(&state.sections_dir);
    let mut items = Vec::new();

    match fs::read_dir(&uploads_dir) {
        Ok(entries) => {
            for entry in entries.flatten() {
                let Ok(ft) = entry.file_type() else { continue };
                if !ft.is_file() { continue; }
                let Some(name) = entry.file_name().to_str().map(str::to_string) else { continue };
                if name.starts_with('.') { continue; }
                let size_bytes = entry.metadata().map(|m| m.len()).unwrap_or(0);
                let used_in = usage.get(&name).cloned().unwrap_or_default();
                items.push(MediaEntry {
                    url: format!("/uploads/{name}"),
                    is_used: !used_in.is_empty(),
                    used_in,
                    name,
                    size_bytes,
                });
            }
        }
        Err(err) => {
            eprintln!("list_media failed for {:?}: {err}", uploads_dir);
            return (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({
                    "error": format!("read_dir failed: {err}"),
                    "uploadsDir": uploads_dir.display().to_string(),
                })),
            )
                .into_response();
        }
    }

    items.sort_by(|a, b| a.name.cmp(&b.name));
    (StatusCode::OK, Json(serde_json::json!({ "files": items }))).into_response()
}

pub async fn rename_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(req): Json<RenameMediaRequest>,
) -> impl IntoResponse {
    if get_authenticated_staff(&state, &headers).is_none() {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let Some(from_name) = sanitize_filename(&req.from_name) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "Nom de fichier invalide." })),
        )
            .into_response();
    };
    let Some(to_name) = resolve_target_filename(&from_name, &req.to_name) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({ "error": "Nom de fichier invalide." })),
        )
            .into_response();
    };
    let uploads_dir = resolve_uploads_dir(&state.sections_dir);
    let src = uploads_dir.join(&from_name);
    let dst = uploads_dir.join(&to_name);
    if !src.exists() || dst.exists() {
        return (StatusCode::CONFLICT, Json(serde_json::json!({ "error": "Fichier source introuvable ou cible déjà existante." }))).into_response();
    }
    if fs::rename(&src, &dst).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    let from_url = format!("/uploads/{from_name}");
    let to_url = format!("/uploads/{to_name}");
    if let Ok(entries) = fs::read_dir(&state.sections_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|s| s.to_str()) != Some("json") { continue; }
            let Ok(raw) = fs::read_to_string(&path) else { continue; };
            let Ok(mut val) = serde_json::from_str::<Value>(&raw) else { continue; };
            if replace_json_strings(&mut val, &from_url, &to_url) {
                let _ = fs::write(&path, serde_json::to_string_pretty(&val).unwrap_or_default());
            }
        }
    }
    let _ = state.tx.send(serde_json::json!({ "type": "media_updated", "action": "rename", "from": from_url, "to": to_url }).to_string());
    (StatusCode::OK, Json(serde_json::json!({ "name": to_name, "url": to_url }))).into_response()
}

pub async fn delete_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(name): Path<String>,
) -> impl IntoResponse {
    if get_authenticated_staff(&state, &headers).is_none() {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let Some(safe) = sanitize_filename(&name) else {
        return StatusCode::BAD_REQUEST.into_response();
    };
    let path = resolve_uploads_dir(&state.sections_dir).join(&safe);
    if !path.exists() {
        return StatusCode::NOT_FOUND.into_response();
    }
    if fs::remove_file(&path).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }
    let _ = state.tx.send(serde_json::json!({ "type": "media_updated", "action": "delete", "name": safe }).to_string());
    StatusCode::NO_CONTENT.into_response()
}

pub async fn purge_unused_media(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    if get_authenticated_staff(&state, &headers).is_none() {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let uploads_dir = resolve_uploads_dir(&state.sections_dir);
    let usage = scan_usage(&state.sections_dir);
    let used_names: HashSet<String> = usage.keys().cloned().collect();
    let mut deleted = Vec::new();

    if let Ok(entries) = fs::read_dir(&uploads_dir) {
        for entry in entries.flatten() {
            let Ok(ft) = entry.file_type() else { continue };
            if !ft.is_file() { continue; }
            let Some(name) = entry.file_name().to_str().map(str::to_string) else { continue };
            if name.starts_with('.') || used_names.contains(&name) { continue; }
            if fs::remove_file(entry.path()).is_ok() {
                deleted.push(name);
            }
        }
    }
    let _ = state.tx.send(serde_json::json!({ "type": "media_updated", "action": "purge", "deletedCount": deleted.len() }).to_string());
    (StatusCode::OK, Json(serde_json::json!({ "deleted": deleted }))).into_response()
}

fn resolve_target_filename(from_name: &str, to_name: &str) -> Option<String> {
    let safe_from = sanitize_filename(from_name)?;
    let safe_to = sanitize_filename(to_name)?;

    let from_ext = FsPath::new(&safe_from)
        .extension()
        .and_then(|e| e.to_str())
        .filter(|e| !e.is_empty());

    let to_path = FsPath::new(&safe_to);
    let to_stem = to_path
        .file_stem()
        .and_then(|s| s.to_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())?;

    match from_ext {
        Some(ext) => Some(format!("{to_stem}.{ext}")),
        None => Some(to_stem.to_string()),
    }
}