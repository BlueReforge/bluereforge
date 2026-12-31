use axum::{
    extract::State,
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use chrono::{Duration, Utc};
use rand::{distributions::Alphanumeric, Rng};
use rusqlite::params;
use serde::{Deserialize, Serialize};

use crate::storage::{sha256_hex, AppState};

#[derive(Deserialize)]
pub struct LoginRequest {
    pub username: String,
    pub token: String,
    #[serde(default)]
    pub remember_me: bool,
}

#[derive(Serialize)]
pub struct StaffUser {
    pub id: i64,
    pub username: String,
    pub role: String,
}

#[derive(Serialize)]
struct AuthResponse {
    authenticated: bool,
    user: Option<StaffUser>,
    session_token: Option<String>,
    expires_at: Option<String>,
}

fn extract_bearer_token(headers: &HeaderMap) -> Option<String> {
    let auth = headers.get(header::AUTHORIZATION)?.to_str().ok()?.trim();
    auth.strip_prefix("Bearer ")
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
}

pub fn get_authenticated_staff(state: &AppState, headers: &HeaderMap) -> Option<StaffUser> {
    let raw_session = extract_bearer_token(headers)?;
    let session_hash = sha256_hex(&raw_session);
    let now_str = Utc::now().format("%Y-%m-%d %H:%M:%S").to_string();

    let db = state.db.lock().ok()?;
    db.query_row(
        "
        SELECT m.id, m.username, m.role
        FROM staff_sessions s
        JOIN staff_members m ON m.id = s.staff_id
        WHERE s.session_hash = ?1
          AND m.active = 1
          AND s.expires_at > ?2
        ",
        params![session_hash, now_str],
        |row| {
            Ok(StaffUser {
                id: row.get(0)?,
                username: row.get(1)?,
                role: row.get(2)?,
            })
        },
    )
    .ok()
}

pub async fn login(
    State(state): State<AppState>,
    Json(payload): Json<LoginRequest>,
) -> impl IntoResponse {
    let username = payload.username.trim().to_lowercase();
    let token_hash = sha256_hex(payload.token.trim());

    let staff = {
        let db = match state.db.lock() {
            Ok(g) => g,
            Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
        };

        let row = db.query_row(
            "
            SELECT id, username, role
            FROM staff_members
            WHERE lower(username) = ?1 AND token_hash = ?2 AND active = 1
            ",
            params![username, token_hash],
            |r| {
                Ok(StaffUser {
                    id: r.get(0)?,
                    username: r.get(1)?,
                    role: r.get(2)?,
                })
            },
        );

        match row {
            Ok(user) => user,
            Err(_) => {
                return (
                    StatusCode::UNAUTHORIZED,
                    Json(AuthResponse {
                        authenticated: false,
                        user: None,
                        session_token: None,
                        expires_at: None,
                    }),
                )
                    .into_response();
            }
        }
    };

    let raw_session: String = rand::thread_rng()
        .sample_iter(&Alphanumeric)
        .take(48)
        .map(char::from)
        .collect();
    let session_hash = sha256_hex(&raw_session);

    let ttl_hours = if payload.remember_me { 24 } else { 2 };
    let expires_dt = Utc::now() + Duration::hours(ttl_hours);
    let expires_db = expires_dt.format("%Y-%m-%d %H:%M:%S").to_string();

    {
        let db = match state.db.lock() {
            Ok(g) => g,
            Err(_) => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
        };
        if db
            .execute(
                "INSERT INTO staff_sessions (session_hash, staff_id, expires_at) VALUES (?1, ?2, ?3)",
                params![session_hash, staff.id, expires_db],
            )
            .is_err()
        {
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    }

    (
        StatusCode::OK,
        Json(AuthResponse {
            authenticated: true,
            user: Some(staff),
            session_token: Some(raw_session),
            expires_at: Some(expires_dt.to_rfc3339()),
        }),
    )
        .into_response()
}

pub async fn me(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    match get_authenticated_staff(&state, &headers) {
        Some(user) => (
            StatusCode::OK,
            Json(AuthResponse {
                authenticated: true,
                user: Some(user),
                session_token: None,
                expires_at: None,
            }),
        )
            .into_response(),
        None => (
            StatusCode::UNAUTHORIZED,
            Json(AuthResponse {
                authenticated: false,
                user: None,
                session_token: None,
                expires_at: None,
            }),
        )
            .into_response(),
    }
}

pub async fn logout(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    if let Some(raw_session) = extract_bearer_token(&headers) {
        let session_hash = sha256_hex(&raw_session);
        if let Ok(db) = state.db.lock() {
            let _ = db.execute(
                "DELETE FROM staff_sessions WHERE session_hash = ?1",
                params![session_hash],
            );
        }
    }

    (
        StatusCode::OK,
        Json(AuthResponse {
            authenticated: false,
            user: None,
            session_token: None,
            expires_at: None,
        }),
    )
}