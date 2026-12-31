use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use chrono::Utc;
use serde::Deserialize;
use serde_json::Value;

use crate::routes::auth::get_authenticated_staff;
use crate::storage::{
    json_store::{is_valid_section, read_section_json, write_section_json_atomic},
    AppState,
};

#[derive(Deserialize)]
pub struct UpdateSectionRequest {
    pub data: Value,
}

pub async fn get_section(
    State(state): State<AppState>,
    Path(section): Path<String>,
) -> impl IntoResponse {
    if !is_valid_section(&section) {
        return (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "Section inconnue." })),
        )
            .into_response();
    }

    match read_section_json(&state.sections_dir, &section) {
        Ok(doc) => (StatusCode::OK, Json(doc)).into_response(),
        Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

pub async fn update_section(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(section): Path<String>,
    Json(payload): Json<UpdateSectionRequest>,
) -> impl IntoResponse {
    let staff = match get_authenticated_staff(&state, &headers) {
        Some(u) => u,
        None => {
            return (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({ "error": "Session expirée. Reconnecte-toi sur /s." })),
            )
                .into_response();
        }
    };

    if !is_valid_section(&section) {
        return (
            StatusCode::NOT_FOUND,
            Json(serde_json::json!({ "error": "Section inconnue." })),
        )
            .into_response();
    }

    let updated_at = Utc::now().to_rfc3339();
    let doc = serde_json::json!({
        "section": section,
        "updatedAt": updated_at,
        "updatedBy": staff.username,
        "data": payload.data,
    });

    if write_section_json_atomic(&state.sections_dir, &section, &doc).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    let ws_event = serde_json::json!({
        "type": "section_updated",
        "section": section,
        "updatedAt": updated_at,
        "updatedBy": staff.username,
        "data": payload.data,
    });
    let _ = state.tx.send(ws_event.to_string());

    (StatusCode::OK, Json(doc)).into_response()
}

pub async fn list_games(State(state): State<AppState>) -> impl IntoResponse {
    match read_section_json(&state.sections_dir, "games") {
        Ok(doc) => {
            let games = doc
                .get("data")
                .and_then(|d| d.get("games").cloned().or_else(|| d.get("items").cloned()))
                .or_else(|| doc.get("games").cloned())
                .unwrap_or_else(|| serde_json::json!([]));
            (StatusCode::OK, Json(serde_json::json!({ "games": games }))).into_response()
        }
        Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

pub async fn upsert_game(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(game): Json<Value>,
) -> impl IntoResponse {
    let staff = match get_authenticated_staff(&state, &headers) {
        Some(u) => u,
        None => {
            return (
                StatusCode::UNAUTHORIZED,
                Json(serde_json::json!({ "error": "Session expirée. Reconnecte-toi sur /s." })),
            )
                .into_response();
        }
    };

    let slug = game
        .get("slug")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("game");

    let mut existing_doc = read_section_json(&state.sections_dir, "games").unwrap_or_else(|_| {
        serde_json::json!({ "section": "games", "data": { "games": [] } })
    });

    let mut games: Vec<Value> = existing_doc
        .get("data")
        .and_then(|d| d.get("games"))
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    games.retain(|item| item.get("slug").and_then(|v| v.as_str()) != Some(slug));
    games.insert(0, game.clone());

    let updated_at = Utc::now().to_rfc3339();
    existing_doc = serde_json::json!({
        "section": "games",
        "updatedAt": updated_at,
        "updatedBy": staff.username,
        "data": { "games": games },
    });

    if write_section_json_atomic(&state.sections_dir, "games", &existing_doc).is_err() {
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    let ws_event = serde_json::json!({
        "type": "section_updated",
        "section": "games",
        "updatedAt": updated_at,
        "updatedBy": staff.username,
        "data": existing_doc["data"],
    });
    let _ = state.tx.send(ws_event.to_string());

    (StatusCode::OK, Json(game)).into_response()
}