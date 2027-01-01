use std::sync::Arc;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, WebviewWindow};

use crate::config::FlyoutSurfaceStyle;
use crate::state::AppState;
use crate::windows::backdrop::set_exclude_from_capture;
use crate::windows::geometry::{compute_flyout_window_pos, WorkAreaRect};

pub const FLYOUT_WINDOW_LABEL: &str = "flyout";
pub const FLYOUT_LOGICAL_WIDTH: f64 = 336.0;
const BLUR_TOGGLE_DEBOUNCE_MS: u64 = 260;

#[cfg(target_os = "windows")]
pub fn get_primary_work_area() -> Option<WorkAreaRect> {
    use std::ffi::c_void;
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::WindowsAndMessaging::{
        SystemParametersInfoW, SPI_GETWORKAREA, SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS,
    };

    let mut rect = RECT::default();
    unsafe {
        let ok = SystemParametersInfoW(
            SPI_GETWORKAREA,
            0,
            Some(&mut rect as *mut RECT as *mut c_void),
            SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0),
        );
        if ok.is_ok() {
            Some(WorkAreaRect {
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom,
            })
        } else {
            None
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn get_primary_work_area() -> Option<WorkAreaRect> {
    None
}

#[cfg(target_os = "windows")]
pub fn apply_flyout_win32_styles(window: &WebviewWindow) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{
        GetWindowLongPtrW, SetWindowLongPtrW, GWL_EXSTYLE, WS_EX_APPWINDOW, WS_EX_TOOLWINDOW,
    };

    if let Ok(hwnd_raw) = window.hwnd() {
        let hwnd = HWND(hwnd_raw.0);
        unsafe {
            let ex_style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
            let updated =
                (ex_style | (WS_EX_TOOLWINDOW.0 as isize)) & !(WS_EX_APPWINDOW.0 as isize);
            let _ = SetWindowLongPtrW(hwnd, GWL_EXSTYLE, updated);
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn apply_flyout_win32_styles(_window: &WebviewWindow) {}

/// Configures `WDA_EXCLUDEFROMCAPTURE` when Liquid Glass is active so our WebGL optical
/// refraction shader captures the live desktop *behind* the Flyout card with razor-sharp
/// anti-aliased rounded corners and zero OS drop shadow.
pub fn sync_flyout_backdrop(window: &WebviewWindow, style: FlyoutSurfaceStyle) {
    let is_glass = matches!(style, FlyoutSurfaceStyle::LiquidGlass);
    set_exclude_from_capture(window, is_glass);
}

pub fn sync_flyout_window_appearance(app: &AppHandle, state: &Arc<AppState>) {
    let Some(win) = app.get_webview_window(FLYOUT_WINDOW_LABEL) else {
        return;
    };
    let cfg = state.get_config();
    sync_flyout_backdrop(&win, cfg.telemetry.surface_style);
}

pub fn position_flyout(win: &WebviewWindow) {
    let scale = win.scale_factor().unwrap_or(1.0);
    let size = win
        .outer_size()
        .map(|s| (s.width as i32, s.height as i32))
        .unwrap_or((
            (FLYOUT_LOGICAL_WIDTH * scale).round() as i32,
            (420.0 * scale).round() as i32,
        ));

    if let Some(work_area) = get_primary_work_area() {
        let margin = (12.0 * scale).round() as i32;
        let (x, y) = compute_flyout_window_pos(work_area, size.0, size.1, margin);
        let _ = win.set_position(PhysicalPosition::new(x, y));
    }
}

pub fn resize_flyout_height(app: &AppHandle, state: &Arc<AppState>, logical_height: f64) {
    let Some(win) = app.get_webview_window(FLYOUT_WINDOW_LABEL) else {
        return;
    };
    let clamped_h = logical_height.clamp(160.0, 560.0);
    let _ = win.set_size(LogicalSize::new(FLYOUT_LOGICAL_WIDTH, clamped_h));
    position_flyout(&win);
    let cfg = state.get_config();
    sync_flyout_backdrop(&win, cfg.telemetry.surface_style);
}

pub fn toggle_flyout(app: &AppHandle, state: &Arc<AppState>) {
    let Some(win) = app.get_webview_window(FLYOUT_WINDOW_LABEL) else {
        return;
    };

    let visible = win.is_visible().unwrap_or(false);
    if visible {
        hide_flyout(app, state, false);
        return;
    }

    // Prevent race condition where clicking the tray icon first fires Focused(false)
    // and then fires TrayIconEvent::Click a few milliseconds later.
    if let Some(last_blur) = state.get_flyout_last_blur() {
        if last_blur.elapsed() < Duration::from_millis(BLUR_TOGGLE_DEBOUNCE_MS) {
            return;
        }
    }

    position_flyout(&win);
    state.set_flyout_visible(true);
    let _ = win.set_skip_taskbar(true);
    let _ = win.show();
    let _ = win.set_always_on_top(true);
    apply_flyout_win32_styles(&win);
    let cfg = state.get_config();
    sync_flyout_backdrop(&win, cfg.telemetry.surface_style);
    let _ = win.set_focus();
    let _ = app.emit_to(FLYOUT_WINDOW_LABEL, "kova://flyout-opened", true);
}

pub fn hide_flyout(app: &AppHandle, state: &Arc<AppState>, from_blur: bool) {
    if from_blur {
        state.set_flyout_last_blur(Instant::now());
    }
    state.set_flyout_visible(false);
    if let Some(win) = app.get_webview_window(FLYOUT_WINDOW_LABEL) {
        let _ = win.hide();
    }
}
