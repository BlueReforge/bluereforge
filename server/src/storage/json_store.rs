use serde_json::Value;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub const ALLOWED_SECTIONS: [&str; 13] = [
    "hero",
    "section1",
    "section2",
    "section3",
    "section4",
    "section5",
    "section6",
    "about",
    "careers",
    "games",
    "minecraft",
    "news",
    "support",
];

pub fn is_valid_section(section: &str) -> bool {
    ALLOWED_SECTIONS.contains(&section)
}

pub fn section_file_path(sections_dir: &Path, section: &str) -> PathBuf {
    sections_dir.join(format!("{section}.json"))
}

pub fn read_section_json(sections_dir: &Path, section: &str) -> io::Result<Value> {
    let path = section_file_path(sections_dir, section);
    if !path.exists() {
        return Ok(serde_json::json!({
            "section": section,
            "updatedAt": null,
            "updatedBy": null,
            "data": {}
        }));
    }
    let raw = fs::read_to_string(path)?;
    let parsed: Value = serde_json::from_str(&raw)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;
    Ok(parsed)
}

pub fn write_section_json_atomic(
    sections_dir: &Path,
    section: &str,
    payload: &Value,
) -> io::Result<PathBuf> {
    fs::create_dir_all(sections_dir)?;
    let target_path = section_file_path(sections_dir, section);
    let tmp_path = sections_dir.join(format!(".{section}.json.tmp"));

    let formatted = serde_json::to_string_pretty(payload)
        .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;

    fs::write(&tmp_path, formatted)?;
    fs::rename(&tmp_path, &target_path)?;
    Ok(target_path)
}