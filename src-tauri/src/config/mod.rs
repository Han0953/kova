use serde::{Deserialize, Serialize};
use tauri::AppHandle;
use tauri_plugin_store::StoreExt;

pub const CONFIG_STORE_FILE: &str = "kova-config.json";
pub const CONFIG_STORE_KEY: &str = "config";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GlowMode {
    #[default]
    Adaptive,
    Neutral,
    Accent,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
pub enum TempUnit {
    #[default]
    C,
    F,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AppTheme {
    #[default]
    Dark,
    Light,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum NotchSurfaceStyle {
    #[default]
    Obsidian,
    LiquidGlass,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum FlyoutSurfaceStyle {
    #[default]
    Solid,
    LiquidGlass,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct NotchConfig {
    pub enabled: bool,
    pub monitor_id: String,
    pub offset_x: i32,
    pub offset_y: i32,
    pub scale: f64,
    pub auto_hide_fullscreen: bool,
    pub glow_enabled: bool,
    pub glow_mode: GlowMode,
    pub glow_accent: String,
    pub glow_intensity: f64,
    pub show_idle_pill: bool,
    pub surface_style: NotchSurfaceStyle,
}

impl Default for NotchConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            monitor_id: "primary".to_string(),
            offset_x: 0,
            offset_y: 0,
            scale: 1.0,
            auto_hide_fullscreen: true,
            glow_enabled: true,
            glow_mode: GlowMode::Adaptive,
            glow_accent: "#CBD5E1".to_string(),
            glow_intensity: 0.65,
            show_idle_pill: true,
            surface_style: NotchSurfaceStyle::Obsidian,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct VisibleMetrics {
    pub cpu_usage: bool,
    pub cpu_temp: bool,
    pub gpu_usage: bool,
    pub gpu_temp: bool,
    pub ram_usage: bool,
    pub battery: bool,
    pub network: bool,
}

impl Default for VisibleMetrics {
    fn default() -> Self {
        Self {
            cpu_usage: true,
            cpu_temp: true,
            gpu_usage: true,
            gpu_temp: true,
            ram_usage: true,
            battery: true,
            network: true,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TelemetryConfig {
    pub tray_enabled: bool,
    pub polling_interval_ms: u64,
    pub temp_unit: TempUnit,
    pub surface_style: FlyoutSurfaceStyle,
    pub visible_metrics: VisibleMetrics,
}

impl Default for TelemetryConfig {
    fn default() -> Self {
        Self {
            tray_enabled: false,
            polling_interval_ms: 1000,
            temp_unit: TempUnit::C,
            surface_style: FlyoutSurfaceStyle::Solid,
            visible_metrics: VisibleMetrics::default(),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Language {
    #[default]
    En,
    Id,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct SystemConfig {
    pub auto_start: bool,
    pub start_minimized: bool,
    pub language: Language,
    pub theme: AppTheme,
}

impl Default for SystemConfig {
    fn default() -> Self {
        Self {
            auto_start: false,
            start_minimized: true,
            language: Language::En,
            theme: AppTheme::Dark,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct KovaConfig {
    pub notch: NotchConfig,
    pub telemetry: TelemetryConfig,
    pub system: SystemConfig,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct PartialNotchConfig {
    pub enabled: Option<bool>,
    pub monitor_id: Option<String>,
    pub offset_x: Option<i32>,
    pub offset_y: Option<i32>,
    pub scale: Option<f64>,
    pub auto_hide_fullscreen: Option<bool>,
    pub glow_enabled: Option<bool>,
    pub glow_mode: Option<GlowMode>,
    pub glow_accent: Option<String>,
    pub glow_intensity: Option<f64>,
    pub show_idle_pill: Option<bool>,
    pub surface_style: Option<NotchSurfaceStyle>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct PartialVisibleMetrics {
    pub cpu_usage: Option<bool>,
    pub cpu_temp: Option<bool>,
    pub gpu_usage: Option<bool>,
    pub gpu_temp: Option<bool>,
    pub ram_usage: Option<bool>,
    pub battery: Option<bool>,
    pub network: Option<bool>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct PartialTelemetryConfig {
    pub tray_enabled: Option<bool>,
    pub polling_interval_ms: Option<u64>,
    pub temp_unit: Option<TempUnit>,
    pub surface_style: Option<FlyoutSurfaceStyle>,
    pub visible_metrics: Option<PartialVisibleMetrics>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct PartialSystemConfig {
    pub auto_start: Option<bool>,
    pub start_minimized: Option<bool>,
    pub language: Option<Language>,
    pub theme: Option<AppTheme>,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct PartialKovaConfig {
    pub notch: Option<PartialNotchConfig>,
    pub telemetry: Option<PartialTelemetryConfig>,
    pub system: Option<PartialSystemConfig>,
}

impl KovaConfig {
    pub fn sanitize(&mut self) {
        self.notch.offset_x = self.notch.offset_x.clamp(-600, 600);
        self.notch.offset_y = self.notch.offset_y.clamp(0, 60);
        if !self.notch.scale.is_finite() {
            self.notch.scale = 1.0;
        }
        self.notch.scale = (self.notch.scale.clamp(0.85, 1.25) * 100.0).round() / 100.0;

        if !self.notch.glow_intensity.is_finite() {
            self.notch.glow_intensity = 0.65;
        }
        self.notch.glow_intensity =
            (self.notch.glow_intensity.clamp(0.0, 1.0) * 100.0).round() / 100.0;

        if self.notch.monitor_id.trim().is_empty() {
            self.notch.monitor_id = "primary".to_string();
        }
        if !is_valid_hex_color(&self.notch.glow_accent) {
            self.notch.glow_accent = "#CBD5E1".to_string();
        }

        self.telemetry.polling_interval_ms = match self.telemetry.polling_interval_ms {
            0..=1500 => 1000,
            1501..=2500 => 2000,
            _ => 3000,
        };
    }

    pub fn apply_partial(&mut self, partial: PartialKovaConfig) {
        if let Some(n) = partial.notch {
            if let Some(v) = n.enabled {
                self.notch.enabled = v;
            }
            if let Some(v) = n.monitor_id {
                self.notch.monitor_id = v;
            }
            if let Some(v) = n.offset_x {
                self.notch.offset_x = v;
            }
            if let Some(v) = n.offset_y {
                self.notch.offset_y = v;
            }
            if let Some(v) = n.scale {
                self.notch.scale = v;
            }
            if let Some(v) = n.auto_hide_fullscreen {
                self.notch.auto_hide_fullscreen = v;
            }
            if let Some(v) = n.glow_enabled {
                self.notch.glow_enabled = v;
            }
            if let Some(v) = n.glow_mode {
                self.notch.glow_mode = v;
            }
            if let Some(v) = n.glow_accent {
                self.notch.glow_accent = v;
            }
            if let Some(v) = n.glow_intensity {
                self.notch.glow_intensity = v;
            }
            if let Some(v) = n.show_idle_pill {
                self.notch.show_idle_pill = v;
            }
            if let Some(v) = n.surface_style {
                self.notch.surface_style = v;
            }
        }

        if let Some(t) = partial.telemetry {
            if let Some(v) = t.tray_enabled {
                self.telemetry.tray_enabled = v;
            }
            if let Some(v) = t.polling_interval_ms {
                self.telemetry.polling_interval_ms = v;
            }
            if let Some(v) = t.temp_unit {
                self.telemetry.temp_unit = v;
            }
            if let Some(v) = t.surface_style {
                self.telemetry.surface_style = v;
            }
            if let Some(m) = t.visible_metrics {
                if let Some(v) = m.cpu_usage {
                    self.telemetry.visible_metrics.cpu_usage = v;
                }
                if let Some(v) = m.cpu_temp {
                    self.telemetry.visible_metrics.cpu_temp = v;
                }
                if let Some(v) = m.gpu_usage {
                    self.telemetry.visible_metrics.gpu_usage = v;
                }
                if let Some(v) = m.gpu_temp {
                    self.telemetry.visible_metrics.gpu_temp = v;
                }
                if let Some(v) = m.ram_usage {
                    self.telemetry.visible_metrics.ram_usage = v;
                }
                if let Some(v) = m.battery {
                    self.telemetry.visible_metrics.battery = v;
                }
                if let Some(v) = m.network {
                    self.telemetry.visible_metrics.network = v;
                }
            }
        }

        if let Some(s) = partial.system {
            if let Some(v) = s.auto_start {
                self.system.auto_start = v;
            }
            if let Some(v) = s.start_minimized {
                self.system.start_minimized = v;
            }
            if let Some(v) = s.language {
                self.system.language = v;
            }
            if let Some(v) = s.theme {
                self.system.theme = v;
            }
        }

        self.sanitize();
    }
}

fn is_valid_hex_color(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 7
        && bytes[0] == b'#'
        && bytes[1..].iter().all(|b| b.is_ascii_hexdigit())
}

pub fn load_config(app: &AppHandle) -> KovaConfig {
    let Ok(store) = app.store(CONFIG_STORE_FILE) else {
        return KovaConfig::default();
    };
    let Some(raw) = store.get(CONFIG_STORE_KEY) else {
        return KovaConfig::default();
    };
    let mut cfg = serde_json::from_value::<KovaConfig>(raw).unwrap_or_default();
    cfg.sanitize();
    cfg
}

pub fn save_config(app: &AppHandle, config: &KovaConfig) -> Result<(), String> {
    let store = app
        .store(CONFIG_STORE_FILE)
        .map_err(|e| format!("Gagal membuka store konfigurasi: {e}"))?;
    let val =
        serde_json::to_value(config).map_err(|e| format!("Gagal serialisasi konfigurasi: {e}"))?;
    store.set(CONFIG_STORE_KEY, val);
    store
        .save()
        .map_err(|e| format!("Gagal menyimpan konfigurasi: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_starts_with_notch_and_tray_disabled() {
        let cfg = KovaConfig::default();
        assert!(!cfg.notch.enabled);
        assert!(!cfg.telemetry.tray_enabled);
        assert!(!cfg.system.auto_start);
        assert!(cfg.system.start_minimized);
        assert_eq!(cfg.system.language, Language::En);
        assert_eq!(cfg.system.theme, AppTheme::Dark);
        assert_eq!(cfg.notch.surface_style, NotchSurfaceStyle::Obsidian);
        assert_eq!(cfg.telemetry.surface_style, FlyoutSurfaceStyle::Solid);
        assert_eq!(cfg.notch.offset_x, 0);
        assert_eq!(cfg.notch.offset_y, 0);
        assert_eq!(cfg.telemetry.polling_interval_ms, 1000);
    }

    #[test]
    fn sanitize_clamps_out_of_range_and_invalid_values() {
        let mut cfg = KovaConfig::default();
        cfg.notch.offset_x = 9999;
        cfg.notch.offset_y = -40;
        cfg.notch.scale = 4.2;
        cfg.notch.glow_intensity = f64::NAN;
        cfg.notch.glow_accent = "not-a-color".to_string();
        cfg.notch.monitor_id = "   ".to_string();
        cfg.telemetry.polling_interval_ms = 5000;

        cfg.sanitize();

        assert_eq!(cfg.notch.offset_x, 600);
        assert_eq!(cfg.notch.offset_y, 0);
        assert_eq!(cfg.notch.scale, 1.25);
        assert_eq!(cfg.notch.glow_intensity, 0.65);
        assert_eq!(cfg.notch.glow_accent, "#CBD5E1");
        assert_eq!(cfg.notch.monitor_id, "primary");
        assert_eq!(cfg.telemetry.polling_interval_ms, 3000);
    }

    #[test]
    fn apply_partial_updates_only_specified_fields() {
        let mut cfg = KovaConfig::default();
        let partial: PartialKovaConfig = serde_json::from_str(
            r#"{
                "notch": { "enabled": true, "offsetX": -24, "glowMode": "neutral" },
                "telemetry": { "trayEnabled": true, "visibleMetrics": { "gpuTemp": false } }
            }"#,
        )
        .expect("valid json");

        cfg.apply_partial(partial);

        assert!(cfg.notch.enabled);
        assert_eq!(cfg.notch.offset_x, -24);
        assert_eq!(cfg.notch.glow_mode, GlowMode::Neutral);
        assert!(cfg.notch.auto_hide_fullscreen);
        assert!(cfg.telemetry.tray_enabled);
        assert!(!cfg.telemetry.visible_metrics.gpu_temp);
        assert!(cfg.telemetry.visible_metrics.cpu_usage);
    }
}
