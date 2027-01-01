use std::sync::Arc;
use std::time::Duration;

use tauri::{AppHandle, Manager, PhysicalPosition, WebviewWindow};

use crate::config::{KovaConfig, NotchSurfaceStyle};
use crate::state::AppState;
use crate::windows::backdrop::set_exclude_from_capture;
use crate::windows::geometry::{
    compute_notch_window_pos, is_cursor_inside_notch, MonitorRect,
};

pub const NOTCH_WINDOW_LABEL: &str = "notch";
pub const NOTCH_CANVAS_LOGICAL_WIDTH: f64 = 560.0;

#[cfg(target_os = "windows")]
pub fn apply_notch_win32_styles(window: &WebviewWindow) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongPtrW, SetWindowLongPtrW, SetWindowPos, GWL_EXSTYLE, SWP_FRAMECHANGED,
        SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_NOZORDER, WS_EX_APPWINDOW, WS_EX_NOACTIVATE,
        WS_EX_TOOLWINDOW,
    };

    if let Ok(hwnd_raw) = window.hwnd() {
        let hwnd = HWND(hwnd_raw.0);
        unsafe {
            let ex_style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
            let updated = (ex_style
                | (WS_EX_TOOLWINDOW.0 as isize)
                | (WS_EX_NOACTIVATE.0 as isize))
                & !(WS_EX_APPWINDOW.0 as isize);
            let _ = SetWindowLongPtrW(hwnd, GWL_EXSTYLE, updated);
            let _ = SetWindowPos(
                hwnd,
                None,
                0,
                0,
                0,
                0,
                SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE | SWP_FRAMECHANGED,
            );
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn apply_notch_win32_styles(_window: &WebviewWindow) {}

pub fn resolve_target_monitor(app: &AppHandle, monitor_id: &str) -> Option<MonitorRect> {
    let chosen = if monitor_id == "primary" {
        app.primary_monitor().ok().flatten()
    } else if let Some(idx_str) = monitor_id.strip_prefix("monitor-") {
        idx_str
            .parse::<usize>()
            .ok()
            .and_then(|idx| app.available_monitors().ok().and_then(|v| v.into_iter().nth(idx)))
            .or_else(|| app.primary_monitor().ok().flatten())
    } else {
        app.primary_monitor().ok().flatten()
    };

    chosen.map(|m| {
        let pos = m.position();
        let size = m.size();
        MonitorRect {
            x: pos.x,
            y: pos.y,
            width: size.width,
            height: size.height,
            scale_factor: m.scale_factor(),
        }
    })
}

pub fn position_notch_window(app: &AppHandle, config: &KovaConfig) {
    let Some(win) = app.get_webview_window(NOTCH_WINDOW_LABEL) else {
        return;
    };
    let Some(monitor) = resolve_target_monitor(app, &config.notch.monitor_id) else {
        return;
    };

    let (x, y) = compute_notch_window_pos(
        monitor,
        NOTCH_CANVAS_LOGICAL_WIDTH,
        config.notch.offset_x,
        config.notch.offset_y,
    );
    let _ = win.set_position(PhysicalPosition::new(x, y));
}

pub fn sync_notch_window(app: &AppHandle, state: &Arc<AppState>) {
    let Some(win) = app.get_webview_window(NOTCH_WINDOW_LABEL) else {
        return;
    };
    let cfg = state.get_config();
    let is_fullscreen = state.is_fullscreen();

    let should_show = cfg.notch.enabled && !(cfg.notch.auto_hide_fullscreen && is_fullscreen);
    let is_glass = matches!(cfg.notch.surface_style, NotchSurfaceStyle::LiquidGlass);
    set_exclude_from_capture(&win, is_glass);

    if should_show {
        position_notch_window(app, &cfg);
        let _ = win.set_skip_taskbar(true);
        let _ = win.show();
        let _ = win.set_always_on_top(true);
        let _ = win.set_ignore_cursor_events(true);
        // Apply Win32 WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE AFTER show/topmost/ignore_cursor
        // because tao may rewrite GWL_EXSTYLE during those transitions.
        apply_notch_win32_styles(&win);
    } else {
        let _ = win.set_ignore_cursor_events(true);
        apply_notch_win32_styles(&win);
        let _ = win.hide();
    }
}

#[cfg(target_os = "windows")]
fn get_cursor_pos_phys() -> Option<(i32, i32)> {
    use windows::Win32::Foundation::POINT;
    use windows::Win32::UI::WindowsAndMessaging::GetCursorPos;

    let mut pt = POINT::default();
    unsafe {
        if GetCursorPos(&mut pt).is_ok() {
            Some((pt.x, pt.y))
        } else {
            None
        }
    }
}

#[cfg(not(target_os = "windows"))]
fn get_cursor_pos_phys() -> Option<(i32, i32)> {
    None
}

/// Continuously monitors cursor proximity to the active notch bounding box so the transparent
/// area outside the notch remains click-through while hovering the notch works seamlessly.
pub fn spawn_notch_hit_test_loop(app: AppHandle, state: Arc<AppState>) {
    tauri::async_runtime::spawn(async move {
        let mut currently_interactive = false;

        loop {
            let cfg = state.get_config();
            let hidden_by_fs = cfg.notch.auto_hide_fullscreen && state.is_fullscreen();
            if !cfg.notch.enabled || hidden_by_fs {
                if currently_interactive {
                    if let Some(win) = app.get_webview_window(NOTCH_WINDOW_LABEL) {
                        let _ = win.set_ignore_cursor_events(true);
                        apply_notch_win32_styles(&win);
                    }
                    currently_interactive = false;
                }
                tokio::time::sleep(Duration::from_millis(250)).await;
                continue;
            }

            let Some(win) = app.get_webview_window(NOTCH_WINDOW_LABEL) else {
                tokio::time::sleep(Duration::from_millis(250)).await;
                continue;
            };

            let Some((cx, cy)) = get_cursor_pos_phys() else {
                tokio::time::sleep(Duration::from_millis(120)).await;
                continue;
            };

            let Ok(pos) = win.outer_position() else {
                tokio::time::sleep(Duration::from_millis(120)).await;
                continue;
            };
            let scale = win.scale_factor().unwrap_or(1.0);
            let rect = state.get_notch_rect();

            // Fast-path sleep when cursor is far below the top notch zone (near-zero CPU).
            let top_zone_limit = pos.y + (250.0 * scale).round() as i32;
            if cy > top_zone_limit {
                if currently_interactive {
                    let _ = win.set_ignore_cursor_events(true);
                    apply_notch_win32_styles(&win);
                    currently_interactive = false;
                }
                tokio::time::sleep(Duration::from_millis(110)).await;
                continue;
            }

            let hysteresis = if currently_interactive { 10.0 } else { 4.0 };
            let inside =
                is_cursor_inside_notch(cx, cy, pos.x, pos.y, scale, &rect, hysteresis);

            if inside != currently_interactive && win.set_ignore_cursor_events(!inside).is_ok() {
                apply_notch_win32_styles(&win);
                currently_interactive = inside;
            }

            tokio::time::sleep(Duration::from_millis(24)).await;
        }
    });
}
