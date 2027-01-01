pub mod backdrop;
pub mod flyout;
pub mod fullscreen;
pub mod geometry;
pub mod notch;

use serde::Serialize;
use tauri::AppHandle;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfo {
    pub id: String,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub scale_factor: f64,
    pub is_primary: bool,
}

pub fn list_monitors(app: &AppHandle) -> Vec<MonitorInfo> {
    let primary = app.primary_monitor().ok().flatten();
    let primary_pos = primary.as_ref().map(|m| *m.position());

    let monitors = app.available_monitors().unwrap_or_default();
    monitors
        .into_iter()
        .enumerate()
        .map(|(idx, m)| {
            let pos = *m.position();
            let size = *m.size();
            let is_primary = primary_pos.map(|p| p == pos).unwrap_or(idx == 0);
            let raw_name = m
                .name()
                .map(|s| s.to_string())
                .unwrap_or_else(|| format!("Monitor {}", idx + 1));
            let clean_name = raw_name.trim_start_matches(r"\\.\").to_string();
            let id = if is_primary {
                "primary".to_string()
            } else {
                format!("monitor-{idx}")
            };
            MonitorInfo {
                id,
                name: if is_primary {
                    format!("{clean_name} (Utama)")
                } else {
                    clean_name
                },
                width: size.width,
                height: size.height,
                scale_factor: m.scale_factor(),
                is_primary,
            }
        })
        .collect()
}
