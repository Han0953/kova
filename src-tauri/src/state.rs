use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Condvar, Mutex};
use std::time::{Duration, Instant};

use crate::config::KovaConfig;
use crate::media::MediaState;
use crate::telemetry::TelemetrySnapshot;
use crate::windows::geometry::InteractiveRect;

pub struct AppState {
    config: Mutex<KovaConfig>,
    notch_rect: Mutex<InteractiveRect>,
    flyout_visible: AtomicBool,
    dashboard_visible: AtomicBool,
    is_fullscreen: AtomicBool,
    flyout_last_blur: Mutex<Option<Instant>>,
    latest_media: Mutex<Option<MediaState>>,
    latest_telemetry: Mutex<Option<TelemetrySnapshot>>,
    wake_lock: Mutex<u64>,
    wake_cv: Condvar,
}

impl AppState {
    pub fn new(config: KovaConfig) -> Self {
        Self {
            config: Mutex::new(config),
            notch_rect: Mutex::new(InteractiveRect::default()),
            flyout_visible: AtomicBool::new(false),
            dashboard_visible: AtomicBool::new(false),
            is_fullscreen: AtomicBool::new(false),
            flyout_last_blur: Mutex::new(None),
            latest_media: Mutex::new(None),
            latest_telemetry: Mutex::new(None),
            wake_lock: Mutex::new(0),
            wake_cv: Condvar::new(),
        }
    }

    pub fn notify_telemetry_wake(&self) {
        if let Ok(mut seq) = self.wake_lock.lock() {
            *seq = seq.wrapping_add(1);
            self.wake_cv.notify_all();
        }
    }

    pub fn wait_for_telemetry_wake(&self, timeout: Option<Duration>) {
        if let Ok(guard) = self.wake_lock.lock() {
            let start_seq = *guard;
            match timeout {
                Some(dur) => {
                    let _ = self
                        .wake_cv
                        .wait_timeout_while(guard, dur, |seq| *seq == start_seq);
                }
                None => {
                    drop(self.wake_cv.wait_while(guard, |seq| {
                        *seq == start_seq && !self.is_telemetry_consumer_active()
                    }));
                }
            }
        }
    }

    pub fn get_config(&self) -> KovaConfig {
        self.config
            .lock()
            .map(|guard| guard.clone())
            .unwrap_or_default()
    }

    pub fn set_config(&self, config: KovaConfig) {
        if let Ok(mut guard) = self.config.lock() {
            *guard = config;
        }
        self.notify_telemetry_wake();
    }

    pub fn get_notch_rect(&self) -> InteractiveRect {
        self.notch_rect
            .lock()
            .map(|guard| *guard)
            .unwrap_or_default()
    }

    pub fn set_notch_rect(&self, rect: InteractiveRect) {
        if let Ok(mut guard) = self.notch_rect.lock() {
            *guard = rect;
        }
    }

    pub fn set_flyout_visible(&self, visible: bool) {
        self.flyout_visible.store(visible, Ordering::SeqCst);
        if visible {
            self.notify_telemetry_wake();
        }
    }

    pub fn is_flyout_visible(&self) -> bool {
        self.flyout_visible.load(Ordering::SeqCst)
    }

    pub fn set_dashboard_visible(&self, visible: bool) {
        self.dashboard_visible.store(visible, Ordering::SeqCst);
        if visible {
            self.notify_telemetry_wake();
        }
    }

    pub fn is_dashboard_visible(&self) -> bool {
        self.dashboard_visible.load(Ordering::SeqCst)
    }

    pub fn is_telemetry_consumer_active(&self) -> bool {
        self.is_flyout_visible() || self.is_dashboard_visible()
    }

    pub fn set_fullscreen(&self, fullscreen: bool) {
        self.is_fullscreen.store(fullscreen, Ordering::SeqCst);
    }

    pub fn is_fullscreen(&self) -> bool {
        self.is_fullscreen.load(Ordering::SeqCst)
    }

    pub fn set_flyout_last_blur(&self, instant: Instant) {
        if let Ok(mut guard) = self.flyout_last_blur.lock() {
            *guard = Some(instant);
        }
    }

    pub fn get_flyout_last_blur(&self) -> Option<Instant> {
        self.flyout_last_blur.lock().ok().and_then(|g| *g)
    }

    pub fn set_latest_media(&self, media: Option<MediaState>) {
        if let Ok(mut guard) = self.latest_media.lock() {
            *guard = media;
        }
    }

    pub fn get_latest_media(&self) -> Option<MediaState> {
        self.latest_media.lock().ok().and_then(|g| g.clone())
    }

    pub fn set_latest_telemetry(&self, snap: TelemetrySnapshot) {
        if let Ok(mut guard) = self.latest_telemetry.lock() {
            *guard = Some(snap);
        }
    }

    pub fn get_latest_telemetry(&self) -> Option<TelemetrySnapshot> {
        self.latest_telemetry.lock().ok().and_then(|g| g.clone())
    }
}
