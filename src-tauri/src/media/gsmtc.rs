use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Emitter};

use crate::media::{normalize_source_app_name, MediaAction, MediaState, PlaybackStatus};
use crate::state::AppState;
use crate::tray::MAIN_WINDOW_LABEL;
use crate::windows::notch::NOTCH_WINDOW_LABEL;

fn now_epoch_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(target_os = "windows")]
mod win_impl {
    use super::*;
    use base64::engine::general_purpose::STANDARD as BASE64;
    use base64::Engine;
    use windows::Media::Control::{
        GlobalSystemMediaTransportControlsSession,
        GlobalSystemMediaTransportControlsSessionManager,
        GlobalSystemMediaTransportControlsSessionPlaybackStatus,
    };
    use windows::Storage::Streams::{DataReader, IRandomAccessStreamReference};
    use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};

    fn pick_best_session(
        manager: &GlobalSystemMediaTransportControlsSessionManager,
    ) -> Option<GlobalSystemMediaTransportControlsSession> {
        if let Ok(sessions) = manager.GetSessions() {
            let count = sessions.Size().unwrap_or(0);
            for i in 0..count {
                if let Ok(session) = sessions.GetAt(i) {
                    if let Ok(info) = session.GetPlaybackInfo() {
                        if let Ok(status) = info.PlaybackStatus() {
                            if status
                                == GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing
                            {
                                return Some(session);
                            }
                        }
                    }
                }
            }
        }
        manager.GetCurrentSession().ok()
    }

    fn read_thumbnail_data_url(thumb_ref: &IRandomAccessStreamReference) -> Option<String> {
        let stream = thumb_ref.OpenReadAsync().ok()?.get().ok()?;
        let size = stream.Size().ok()? as usize;
        if size == 0 || size > 4 * 1024 * 1024 {
            return None;
        }
        let content_type = stream
            .ContentType()
            .ok()
            .map(|s| s.to_string())
            .filter(|s| s.starts_with("image/"))
            .unwrap_or_else(|| "image/png".to_string());

        let reader = DataReader::CreateDataReader(&stream).ok()?;
        let loaded = reader.LoadAsync(size as u32).ok()?.get().ok()? as usize;
        if loaded == 0 {
            return None;
        }
        let mut buf = vec![0u8; loaded];
        reader.ReadBytes(&mut buf).ok()?;
        let encoded = BASE64.encode(&buf);
        Some(format!("data:{content_type};base64,{encoded}"))
    }

    pub fn fetch_media_state(
        manager: &GlobalSystemMediaTransportControlsSessionManager,
        thumb_cache: &mut HashMap<String, Option<String>>,
    ) -> Option<MediaState> {
        let session = pick_best_session(manager)?;

        let playback_info = session.GetPlaybackInfo().ok()?;
        let raw_status = playback_info.PlaybackStatus().ok()?;
        let status = match raw_status {
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Playing => {
                PlaybackStatus::Playing
            }
            GlobalSystemMediaTransportControlsSessionPlaybackStatus::Paused => {
                PlaybackStatus::Paused
            }
            _ => PlaybackStatus::Stopped,
        };

        if status == PlaybackStatus::Stopped {
            return None;
        }

        let props = session.TryGetMediaPropertiesAsync().ok()?.get().ok()?;
        let title = props
            .Title()
            .ok()
            .map(|s| s.to_string())
            .unwrap_or_default()
            .trim()
            .to_string();
        if title.is_empty() {
            return None;
        }

        let artist = props
            .Artist()
            .ok()
            .map(|s| s.to_string())
            .unwrap_or_default()
            .trim()
            .to_string();
        let album = props
            .AlbumTitle()
            .ok()
            .map(|s| s.to_string())
            .unwrap_or_default()
            .trim()
            .to_string();
        let raw_app = session
            .SourceAppUserModelId()
            .ok()
            .map(|s| s.to_string())
            .unwrap_or_default();
        let source_app = normalize_source_app_name(&raw_app);

        let cache_key = format!("{source_app}|{title}|{artist}");
        let thumbnail_data_url = if let Some(cached) = thumb_cache.get(&cache_key) {
            cached.clone()
        } else {
            let fetched = match props.Thumbnail() {
                Ok(thumb) => read_thumbnail_data_url(&thumb),
                Err(_) => None,
            };
            if thumb_cache.len() > 24 {
                thumb_cache.clear();
            }
            thumb_cache.insert(cache_key, fetched.clone());
            fetched
        };

        let (position_secs, duration_secs) = match session.GetTimelineProperties() {
            Ok(tl) => {
                let start_ticks = tl.StartTime().map(|t| t.Duration).unwrap_or(0);
                let end_ticks = tl.EndTime().map(|t| t.Duration).unwrap_or(0);
                let pos_ticks = tl.Position().map(|t| t.Duration).unwrap_or(0);
                let dur = ((end_ticks - start_ticks).max(0) as f64) / 10_000_000.0;
                let pos = ((pos_ticks - start_ticks).max(0) as f64) / 10_000_000.0;
                (pos.clamp(0.0, dur.max(pos)), dur.max(0.0))
            }
            Err(_) => (0.0, 0.0),
        };

        let controls = playback_info.Controls().ok();
        let can_play_pause = controls
            .as_ref()
            .and_then(|c| c.IsPlayPauseToggleEnabled().ok())
            .unwrap_or(true);
        let can_next = controls
            .as_ref()
            .and_then(|c| c.IsNextEnabled().ok())
            .unwrap_or(true);
        let can_prev = controls
            .as_ref()
            .and_then(|c| c.IsPreviousEnabled().ok())
            .unwrap_or(true);

        Some(MediaState {
            title,
            artist,
            album,
            source_app,
            status,
            position_secs,
            duration_secs,
            updated_at_ms: now_epoch_ms(),
            thumbnail_data_url,
            can_play_pause,
            can_next,
            can_prev,
        })
    }

    pub fn send_control_blocking(action: MediaAction) -> Result<(), String> {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        }
        let manager = GlobalSystemMediaTransportControlsSessionManager::RequestAsync()
            .map_err(|e| format!("GSMTC tidak tersedia: {e}"))?
            .get()
            .map_err(|e| format!("Gagal menginisialisasi GSMTC: {e}"))?;

        let session = pick_best_session(&manager)
            .ok_or_else(|| "Tidak ada sesi media aktif saat ini".to_string())?;

        match action {
            MediaAction::PlayPause => {
                session
                    .TryTogglePlayPauseAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            MediaAction::Next => {
                session
                    .TrySkipNextAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
            MediaAction::Prev => {
                session
                    .TrySkipPreviousAsync()
                    .map_err(|e| e.to_string())?
                    .get()
                    .map_err(|e| e.to_string())?;
            }
        }
        Ok(())
    }

    pub fn run_thread_loop(app: AppHandle, state: Arc<AppState>) {
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        }

        let mut thumb_cache: HashMap<String, Option<String>> = HashMap::new();
        let mut last_signature: Option<String> = None;

        loop {
            let need_media = state.get_config().notch.enabled || state.is_dashboard_visible();
            if !need_media {
                std::thread::sleep(Duration::from_millis(900));
                continue;
            }

            let manager = match GlobalSystemMediaTransportControlsSessionManager::RequestAsync() {
                Ok(op) => match op.get() {
                    Ok(m) => m,
                    Err(_) => {
                        std::thread::sleep(Duration::from_secs(2));
                        continue;
                    }
                },
                Err(_) => {
                    std::thread::sleep(Duration::from_secs(2));
                    continue;
                }
            };

            loop {
                let active = state.get_config().notch.enabled || state.is_dashboard_visible();
                if !active {
                    break;
                }

                let current = fetch_media_state(&manager, &mut thumb_cache);
                let sig = current.as_ref().map(|m| {
                    format!(
                        "{}|{}|{}|{:?}|{}|{}",
                        m.source_app,
                        m.title,
                        m.artist,
                        m.status,
                        m.position_secs.round() as i64,
                        m.duration_secs.round() as i64
                    )
                });

                if sig != last_signature {
                    last_signature = sig;
                    state.set_latest_media(current.clone());
                    let _ =
                        app.emit_to(NOTCH_WINDOW_LABEL, "kova://media-updated", current.clone());
                    let _ = app.emit_to(MAIN_WINDOW_LABEL, "kova://media-updated", current);
                }

                std::thread::sleep(Duration::from_millis(550));
            }
        }
    }
}

pub fn spawn_media_worker(app: AppHandle, state: Arc<AppState>) {
    #[cfg(target_os = "windows")]
    {
        let _ = std::thread::Builder::new()
            .name("kova-gsmtc".to_string())
            .spawn(move || {
                win_impl::run_thread_loop(app, state);
            });
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = (app, state);
    }
}

pub async fn dispatch_media_control(action: MediaAction) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        tokio::task::spawn_blocking(move || win_impl::send_control_blocking(action))
            .await
            .map_err(|e| format!("Gagal menjalankan kontrol media: {e}"))?
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = action;
        Err("Kontrol media hanya didukung di Windows".to_string())
    }
}
