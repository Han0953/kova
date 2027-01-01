use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter};

use crate::state::AppState;
use crate::windows::notch::{resolve_target_monitor, sync_notch_window, NOTCH_WINDOW_LABEL};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FullscreenPayload {
    pub is_fullscreen: bool,
}

#[cfg(target_os = "windows")]
fn detect_fullscreen_on_target(app: &AppHandle, monitor_id: &str) -> bool {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::Shell::{
        SHQueryUserNotificationState, QUNS_BUSY, QUNS_PRESENTATION_MODE,
        QUNS_RUNNING_D3D_FULL_SCREEN,
    };
    use windows::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetWindowRect, GetWindowThreadProcessId,
    };

    // 1. Fast OS-level check for exclusive fullscreen / presentation mode.
    unsafe {
        if let Ok(state) = SHQueryUserNotificationState() {
            if state == QUNS_RUNNING_D3D_FULL_SCREEN
                || state == QUNS_PRESENTATION_MODE
                || state == QUNS_BUSY
            {
                return true;
            }
        }

        // 2. Borderless fullscreen check (e.g. YouTube / browser / games in borderless fullscreen).
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return false;
        }

        // Ignore our own windows (Kova Dashboard / Flyout / Notch).
        let mut pid: u32 = 0;
        let _ = GetWindowThreadProcessId(hwnd, Some(&mut pid));
        if pid == std::process::id() {
            return false;
        }

        // Ignore Windows desktop wallpaper & taskbar shell windows.
        let mut class_buf = [0u16; 128];
        let len = GetClassNameW(hwnd, &mut class_buf);
        if len > 0 {
            let class_name = String::from_utf16_lossy(&class_buf[..len as usize]);
            if matches!(
                class_name.as_str(),
                "Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd"
            ) {
                return false;
            }
        }

        let mut fg_rect = RECT::default();
        if GetWindowRect(hwnd, &mut fg_rect).is_err() {
            return false;
        }

        if let Some(mon) = resolve_target_monitor(app, monitor_id) {
            let mon_right = mon.x + mon.width as i32;
            let mon_bottom = mon.y + mon.height as i32;
            let covers_monitor = fg_rect.left <= mon.x + 2
                && fg_rect.top <= mon.y + 2
                && fg_rect.right >= mon_right - 2
                && fg_rect.bottom >= mon_bottom - 2;
            return covers_monitor;
        }
    }

    false
}

#[cfg(not(target_os = "windows"))]
fn detect_fullscreen_on_target(_app: &AppHandle, _monitor_id: &str) -> bool {
    false
}

pub fn spawn_fullscreen_watcher(app: AppHandle, state: Arc<AppState>) {
    tauri::async_runtime::spawn(async move {
        let mut last_state = false;

        loop {
            let cfg = state.get_config();
            if !cfg.notch.enabled || !cfg.notch.auto_hide_fullscreen {
                if last_state {
                    last_state = false;
                    state.set_fullscreen(false);
                }
                tokio::time::sleep(Duration::from_millis(800)).await;
                continue;
            }

            let is_fs = detect_fullscreen_on_target(&app, &cfg.notch.monitor_id);
            if is_fs != last_state {
                last_state = is_fs;
                state.set_fullscreen(is_fs);
                let _ = app.emit_to(
                    NOTCH_WINDOW_LABEL,
                    "kova://fullscreen-changed",
                    FullscreenPayload {
                        is_fullscreen: is_fs,
                    },
                );
                sync_notch_window(&app, &state);
            }

            tokio::time::sleep(Duration::from_millis(600)).await;
        }
    });
}
