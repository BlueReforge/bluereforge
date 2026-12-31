use axum::{
    extract::{Multipart, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use chrono::Utc;
use rand::{distributions::Alphanumeric, Rng};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;

use crate::routes::auth::get_authenticated_staff;
use crate::storage::AppState;

const MAX_IMAGE_BYTES: usize = 60 * 1024 * 1024; // 60 Mo
const MAX_VIDEO_BYTES: usize = 200 * 1024 * 1024; // 200 Mo

#[derive(Serialize)]
pub struct UploadResponse {
    pub url: String,
    pub media_type: String,
    pub filename: String,
    pub bytes: usize,
}

fn detect_allowed_ext(content_type: &str, orig_name: &str) -> Option<(&'static str, &'static str)> {
    let ext = orig_name
        .rsplit('.')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();

    match ext.as_str() {
        "png" => return Some(("image", "png")),
        "jpg" => return Some(("image", "jpg")),
        "jpeg" => return Some(("image", "jpeg")),
        "webp" => return Some(("image", "webp")),
        "gif" => return Some(("image", "gif")),
        "mp4" => return Some(("video", "mp4")),
        "webm" => return Some(("video", "webm")),
        "mkv" => return Some(("video", "mkv")),
        "mov" => return Some(("video", "mov")),
        _ => {}
    }

    match content_type {
        "image/png" => Some(("image", "png")),
        "image/jpeg" | "image/jpg" => Some(("image", "jpg")),
        "image/webp" => Some(("image", "webp")),
        "image/gif" => Some(("image", "gif")),
        "video/mp4" => Some(("video", "mp4")),
        "video/webm" => Some(("video", "webm")),
        "video/x-matroska" => Some(("video", "mkv")),
        "video/quicktime" => Some(("video", "mov")),
        _ => None,
    }
}

pub async fn upload_media(
    State(state): State<AppState>,
    headers: HeaderMap,
    mut multipart: Multipart,
) -> impl IntoResponse {
    if get_authenticated_staff(&state, &headers).is_none() {
        return (
            StatusCode::UNAUTHORIZED,
            Json(serde_json::json!({ "error": "Session expirée. Reconnecte-toi sur /s." })),
        )
            .into_response();
    }

    let upload_dir = match std::env::var("UPLOADS_DIR") {
        Ok(v) if !v.trim().is_empty() => PathBuf::from(v),
        _ => ["../public/uploads", "public/uploads", "./staging/uploads"]
            .iter()
            .map(PathBuf::from)
            .find(|p| p.exists())
            .unwrap_or_else(|| PathBuf::from("../public/uploads")),
    };
    if fs::create_dir_all(&upload_dir).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    while let Ok(Some(field)) = multipart.next_field().await {
        if field.name() != Some("file") {
            continue;
        }

        let content_type = field.content_type().unwrap_or("").to_string();
        let orig_name = field.file_name().unwrap_or("").to_string();

        let (media_type, ext) = match detect_allowed_ext(&content_type, &orig_name) {
            Some(pair) => pair,
            None => {
                return (
                    StatusCode::BAD_REQUEST,
                    Json(serde_json::json!({
                        "error": "Format non supporté (PNG, JPG, JPEG, WEBP, GIF, MP4, WEBM, MKV, MOV)."
                    })),
                )
                    .into_response();
            }
        };

        let bytes = match field.bytes().await {
            Ok(b) => b,
            Err(_) => {
                return (
                    StatusCode::PAYLOAD_TOO_LARGE,
                    Json(serde_json::json!({ "error": "Le fichier dépasse la taille maximale autorisée." })),
                )
                    .into_response();
            }
        };

        if media_type == "image" && bytes.len() > MAX_IMAGE_BYTES {
            return (
                StatusCode::PAYLOAD_TOO_LARGE,
                Json(serde_json::json!({ "error": "L'image dépasse 60 Mo." })),
            )
                .into_response();
        }
        if media_type == "video" && bytes.len() > MAX_VIDEO_BYTES {
            return (
                StatusCode::PAYLOAD_TOO_LARGE,
                Json(serde_json::json!({ "error": "La vidéo dépasse 200 Mo." })),
            )
                .into_response();
        }

        let suffix: String = rand::thread_rng()
            .sample_iter(&Alphanumeric)
            .take(8)
            .map(char::from)
            .collect();
        let filename = format!("media-{}-{}.{}", Utc::now().timestamp(), suffix, ext);
        let full_path = upload_dir.join(&filename);

        if fs::write(&full_path, &bytes).is_err() {
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }

        return (
            StatusCode::OK,
            Json(UploadResponse {
                url: format!("/uploads/{filename}"),
                media_type: media_type.to_string(),
                filename,
                bytes: bytes.len(),
            }),
        )
            .into_response();
    }

    (
        StatusCode::BAD_REQUEST,
        Json(serde_json::json!({ "error": "Aucun fichier reçu." })),
    )
        .into_response()
}