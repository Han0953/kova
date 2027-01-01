pub mod commands;
pub mod config;
pub mod media;
pub mod state;
pub mod telemetry;
pub mod tray;
pub mod windows;

use std::sync::Arc;

use tauri::{Emitter, Manager, WindowEvent};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};

use crate::config::{load_config, save_config};
use crate::state::AppState;
use crate::tray::{show_dashboard, sync_tray_icon, MAIN_WINDOW_LABEL};
use crate::windows::flyout::{apply_flyout_win32_styles, hide_flyout, FLYOUT_WINDOW_LABEL};
use crate::windows::fullscreen::spawn_fullscreen_watcher;
use crate::windows::notch::{
    apply_notch_win32_styles, spawn_notch_hit_test_loop, sync_notch_window, NOTCH_WINDOW_LABEL,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let launched_by_autostart = std::env::args().any(|arg| arg == "--autostart");

    tauri::Builder::default()
        // Single-instance MUST be registered first per Tauri v2 docs.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            let state = app.state::<Arc<AppState>>();
            show_dashboard(app, state.inner(), None);
        }))
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--autostart"]),
        ))
        .setup(move |app| {
            let mut cfg = load_config(app.handle());

            // Sync auto_start flag with actual OS autostart registry status.
            if let Ok(os_enabled) = app.autolaunch().is_enabled() {
                cfg.system.auto_start = os_enabled;
            }

            // Startup behavior per user specification:
            // - Launched via Windows Auto-Start (`--autostart`): Dashboard stays hidden,
            //   while Notch & System Tray activate automatically in background session.
            // - Launched manually: Show Dashboard only; Notch & Tray remain as manually
            //   configured (default OFF on initial launch until toggled ON by user).
            if launched_by_autostart {
                cfg.notch.enabled = true;
                cfg.telemetry.tray_enabled = true;
            }

            let state = Arc::new(AppState::new(cfg.clone()));
            app.manage(Arc::clone(&state));

            // Prepare Win32 styles for overlay windows upfront.
            if let Some(notch_win) = app.get_webview_window(NOTCH_WINDOW_LABEL) {
                let _ = notch_win.set_ignore_cursor_events(true);
                apply_notch_win32_styles(&notch_win);
            }
            if let Some(flyout_win) = app.get_webview_window(FLYOUT_WINDOW_LABEL) {
                apply_flyout_win32_styles(&flyout_win);
            }

            // Apply initial visibility rules.
            if launched_by_autostart {
                let _ = save_config(app.handle(), &cfg);
                sync_notch_window(app.handle(), &state);
                let _ = sync_tray_icon(app.handle(), &state, true);
                if !cfg.system.start_minimized {
                    show_dashboard(app.handle(), &state, None);
                }
            } else {
                sync_notch_window(app.handle(), &state);
                let _ = sync_tray_icon(app.handle(), &state, cfg.telemetry.tray_enabled);
                show_dashboard(app.handle(), &state, None);
            }

            // Start background workers.
            spawn_notch_hit_test_loop(app.handle().clone(), Arc::clone(&state));
            spawn_fullscreen_watcher(app.handle().clone(), Arc::clone(&state));
            media::gsmtc::spawn_media_worker(app.handle().clone(), Arc::clone(&state));
            telemetry::spawn_telemetry_worker(app.handle().clone(), Arc::clone(&state));

            let _ = app.emit("kova://config-updated", cfg);

            Ok(())
        })
        .on_window_event(|window, event| {
            let label = window.label();
            let app = window.app_handle();
            let state = app.state::<Arc<AppState>>();

            match event {
                WindowEvent::CloseRequested { api, .. } if label == MAIN_WINDOW_LABEL => {
                    // Closing Dashboard hides it to background; app stays alive unless Quit.
                    api.prevent_close();
                    state.set_dashboard_visible(false);
                    let _ = window.hide();
                }
                WindowEvent::Focused(false) if label == FLYOUT_WINDOW_LABEL => {
                    hide_flyout(app, state.inner(), true);
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_config,
            commands::update_config,
            commands::reset_config,
            commands::get_monitors,
            commands::get_media_state,
            commands::media_control,
            commands::get_telemetry_snapshot,
            commands::set_notch_interactive_rect,
            commands::set_flyout_height,
            commands::dismiss_flyout,
            commands::open_dashboard,
            commands::toggle_notch_visibility,
            commands::capture_window_backdrop,
            commands::quit_app,
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan aplikasi Kova");
}
