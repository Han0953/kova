use std::sync::Arc;

use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

use crate::config::{save_config, Language};
use crate::state::AppState;
use crate::windows::flyout::{hide_flyout, toggle_flyout};
use crate::windows::notch::sync_notch_window;

pub const TRAY_ID: &str = "kova-tray";
pub const MAIN_WINDOW_LABEL: &str = "main";

pub fn show_dashboard(app: &AppHandle, state: &Arc<AppState>, tab: Option<&str>) {
    if let Some(win) = app.get_webview_window(MAIN_WINDOW_LABEL) {
        state.set_dashboard_visible(true);
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
        if let Some(target_tab) = tab {
            let _ = app.emit_to(MAIN_WINDOW_LABEL, "kova://navigate-tab", target_tab);
        }
    }
}

pub fn sync_tray_icon(app: &AppHandle, state: &Arc<AppState>, enabled: bool) -> Result<(), String> {
    if !enabled {
        hide_flyout(app, state, false);
        let _ = app.remove_tray_by_id(TRAY_ID);
        return Ok(());
    }

    let lang = state.get_config().system.language;
    let (open_label, toggle_label, quit_label) = match lang {
        Language::En => ("Open Dashboard", "Show / Hide Notch", "Quit Kova"),
        Language::Id => (
            "Buka Dashboard",
            "Tampilkan / Sembunyikan Notch",
            "Keluar dari Kova",
        ),
    };

    let open_item = MenuItemBuilder::with_id("open_dashboard", open_label)
        .build(app)
        .map_err(|e| e.to_string())?;
    let toggle_notch_item = MenuItemBuilder::with_id("toggle_notch", toggle_label)
        .build(app)
        .map_err(|e| e.to_string())?;
    let quit_item = MenuItemBuilder::with_id("quit_kova", quit_label)
        .build(app)
        .map_err(|e| e.to_string())?;

    let menu = MenuBuilder::new(app)
        .item(&open_item)
        .item(&toggle_notch_item)
        .separator()
        .item(&quit_item)
        .build()
        .map_err(|e| e.to_string())?;

    // If tray already exists, refresh its localized menu in-place without flickering the icon.
    if let Some(existing) = app.tray_by_id(TRAY_ID) {
        let _ = existing.set_menu(Some(menu));
        return Ok(());
    }

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .tooltip("Kova: Telemetry & Media")
        .menu(&menu)
        .show_menu_on_left_click(false);

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    let menu_state = Arc::clone(state);
    let click_state = Arc::clone(state);

    builder
        .on_menu_event(move |app_handle, event| match event.id().as_ref() {
            "open_dashboard" => {
                hide_flyout(app_handle, &menu_state, false);
                show_dashboard(app_handle, &menu_state, None);
            }
            "toggle_notch" => {
                let mut cfg = menu_state.get_config();
                cfg.notch.enabled = !cfg.notch.enabled;
                menu_state.set_config(cfg.clone());
                let _ = save_config(app_handle, &cfg);
                sync_notch_window(app_handle, &menu_state);
                let _ = app_handle.emit("kova://config-updated", cfg);
            }
            "quit_kova" => {
                app_handle.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(move |tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_flyout(tray.app_handle(), &click_state);
            }
        })
        .build(app)
        .map_err(|e| format!("Gagal membuat ikon system tray: {e}"))?;

    Ok(())
}
