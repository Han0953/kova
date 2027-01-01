use std::sync::Arc;

use tauri::{AppHandle, Emitter, State};
use tauri_plugin_autostart::ManagerExt;

use crate::config::{save_config, KovaConfig, PartialKovaConfig};
use crate::media::{gsmtc, MediaAction, MediaState};
use crate::state::AppState;
use crate::telemetry::TelemetrySnapshot;
use crate::tray::{show_dashboard, sync_tray_icon};
use crate::windows::flyout::{hide_flyout, resize_flyout_height};
use crate::windows::geometry::InteractiveRect;
use crate::windows::notch::sync_notch_window;
use crate::windows::{list_monitors, MonitorInfo};

#[tauri::command]
pub fn get_config(state: State<'_, Arc<AppState>>) -> KovaConfig {
    state.get_config()
}

#[tauri::command]
pub fn update_config(
    app: AppHandle,
    state: State<'_, Arc<AppState>>,
    partial: PartialKovaConfig,
) -> Result<KovaConfig, String> {
    let prev = state.get_config();
    let mut next = prev.clone();
    next.apply_partial(partial);

    if next.system.auto_start != prev.system.auto_start {
        let manager = app.autolaunch();
        if next.system.auto_start {
            manager
                .enable()
                .map_err(|e| format!("Gagal mengaktifkan Auto-Start Windows: {e}"))?;
        } else {
            let _ = manager.disable();
        }
    }

    state.set_config(next.clone());
    save_config(&app, &next)?;

    sync_notch_window(&app, state.inner());
    sync_tray_icon(&app, state.inner(), next.telemetry.tray_enabled)?;

    let _ = app.emit("kova://config-updated", next.clone());
    Ok(next)
}

#[tauri::command]
pub fn reset_config(
    app: AppHandle,
    state: State<'_, Arc<AppState>>,
) -> Result<KovaConfig, String> {
    let default_cfg = KovaConfig::default();
    let _ = app.autolaunch().disable();

    state.set_config(default_cfg.clone());
    save_config(&app, &default_cfg)?;

    sync_notch_window(&app, state.inner());
    sync_tray_icon(&app, state.inner(), default_cfg.telemetry.tray_enabled)?;

    let _ = app.emit("kova://config-updated", default_cfg.clone());
    Ok(default_cfg)
}

#[tauri::command]
pub fn get_monitors(app: AppHandle) -> Vec<MonitorInfo> {
    list_monitors(&app)
}

#[tauri::command]
pub fn get_media_state(state: State<'_, Arc<AppState>>) -> Option<MediaState> {
    state.get_latest_media()
}

#[tauri::command]
pub async fn media_control(action: MediaAction) -> Result<(), String> {
    gsmtc::dispatch_media_control(action).await
}

#[tauri::command]
pub fn get_telemetry_snapshot(state: State<'_, Arc<AppState>>) -> Option<TelemetrySnapshot> {
    state.notify_telemetry_wake();
    state.get_latest_telemetry()
}

#[tauri::command]
pub fn set_notch_interactive_rect(state: State<'_, Arc<AppState>>, rect: InteractiveRect) {
    state.set_notch_rect(rect);
}

#[tauri::command]
pub fn set_flyout_height(app: AppHandle, height: f64) {
    resize_flyout_height(&app, height);
}

#[tauri::command]
pub fn dismiss_flyout(app: AppHandle, state: State<'_, Arc<AppState>>) {
    hide_flyout(&app, state.inner(), false);
}

#[tauri::command]
pub fn open_dashboard(
    app: AppHandle,
    state: State<'_, Arc<AppState>>,
    tab: Option<String>,
) {
    hide_flyout(&app, state.inner(), false);
    show_dashboard(&app, state.inner(), tab.as_deref());
}

#[tauri::command]
pub fn toggle_notch_visibility(
    app: AppHandle,
    state: State<'_, Arc<AppState>>,
) -> Result<bool, String> {
    let mut cfg = state.get_config();
    cfg.notch.enabled = !cfg.notch.enabled;
    let enabled = cfg.notch.enabled;
    state.set_config(cfg.clone());
    save_config(&app, &cfg)?;
    sync_notch_window(&app, state.inner());
    let _ = app.emit("kova://config-updated", cfg);
    Ok(enabled)
}

#[tauri::command]
pub fn quit_app(app: AppHandle) {
    app.exit(0);
}
