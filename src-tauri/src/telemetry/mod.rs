pub mod battery_wmi;
pub mod cpu_ram_net;
pub mod gpu_pdh;
pub mod thermal;

use std::sync::Arc;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter};

use crate::state::AppState;
use crate::tray::MAIN_WINDOW_LABEL;
use crate::windows::flyout::FLYOUT_WINDOW_LABEL;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuMetrics {
    pub usage_percent: f32,
    pub temp_celsius: Option<f32>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuMetrics {
    pub usage_percent: Option<f32>,
    pub temp_celsius: Option<f32>,
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RamMetrics {
    pub usage_percent: f32,
    pub used_gb: f32,
    pub total_gb: f32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BatteryStatusKind {
    Charging,
    Discharging,
    Full,
    PluggedIn,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatteryMetrics {
    pub percent: u8,
    pub watts: Option<f32>,
    pub voltage_v: Option<f32>,
    pub status: BatteryStatusKind,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkMetrics {
    pub download_bytes_per_sec: f64,
    pub upload_bytes_per_sec: f64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SensorDiagnostics {
    pub gpu_usage_source: String,
    pub gpu_temp_source: String,
    pub cpu_temp_source: String,
    pub battery_watt_source: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TelemetrySnapshot {
    pub timestamp_ms: u64,
    pub cpu: CpuMetrics,
    pub gpu: GpuMetrics,
    pub ram: RamMetrics,
    pub battery: Option<BatteryMetrics>,
    pub network: NetworkMetrics,
    pub diagnostics: SensorDiagnostics,
}

pub fn round_one_decimal(val: f32) -> f32 {
    if !val.is_finite() {
        return 0.0;
    }
    (val * 10.0).round() / 10.0
}

pub fn milliwatts_to_watts(milliwatts: u32) -> Option<f32> {
    if milliwatts == 0 || milliwatts == u32::MAX {
        return None;
    }
    Some(round_one_decimal((milliwatts as f32) / 1000.0))
}

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn spawn_telemetry_worker(app: AppHandle, state: Arc<AppState>) {
    // Pin telemetry collectors (WMI COM, PDH, AMD ADL / NVIDIA NVML) to one dedicated OS thread.
    let _ = std::thread::Builder::new()
        .name("kova-telemetry".to_string())
        .spawn(move || {
            let mut sys_collector = cpu_ram_net::SysCollector::new();
            let mut gpu_collector = gpu_pdh::GpuPdhCollector::new();
            let mut battery_collector = battery_wmi::BatteryCollector::new();
            let mut thermal_collector = thermal::ThermalCollector::new();

            // Warm up CPU/PDH baseline once without emitting heavy traffic.
            let _ = sys_collector.sample();
            let _ = gpu_collector.sample_usage();

            loop {
                if !state.is_telemetry_consumer_active() {
                    // Adaptive Sleep: near-zero CPU when both Flyout and Dashboard are hidden.
                    state.wait_for_telemetry_wake(None);
                    continue;
                }

                let (cpu_pct, ram, network) = sys_collector.sample();
                let gpu_usage = gpu_collector.sample_usage();
                let battery = battery_collector.sample();
                let temps = thermal_collector.sample();

                let snapshot = TelemetrySnapshot {
                    timestamp_ms: now_ms(),
                    cpu: CpuMetrics {
                        usage_percent: round_one_decimal(cpu_pct.clamp(0.0, 100.0)),
                        temp_celsius: temps.cpu_celsius.map(round_one_decimal),
                    },
                    gpu: GpuMetrics {
                        usage_percent: gpu_usage.map(|u| round_one_decimal(u.clamp(0.0, 100.0))),
                        temp_celsius: temps.gpu_celsius.map(round_one_decimal),
                        name: temps.gpu_name.clone(),
                    },
                    ram,
                    battery,
                    network,
                    diagnostics: SensorDiagnostics {
                        gpu_usage_source: if gpu_usage.is_some() {
                            "Windows PDH (GPU Engine)".to_string()
                        } else {
                            "Tidak tersedia".to_string()
                        },
                        gpu_temp_source: temps.gpu_source,
                        cpu_temp_source: temps.cpu_source,
                        battery_watt_source: battery_collector.source_label(),
                    },
                };

                state.set_latest_telemetry(snapshot.clone());

                if state.is_flyout_visible() {
                    let _ = app.emit_to(
                        FLYOUT_WINDOW_LABEL,
                        "kova://telemetry-updated",
                        snapshot.clone(),
                    );
                }
                if state.is_dashboard_visible() {
                    let _ = app.emit_to(MAIN_WINDOW_LABEL, "kova://telemetry-updated", snapshot);
                }

                let interval_ms = state.get_config().telemetry.polling_interval_ms.clamp(500, 5000);
                state.wait_for_telemetry_wake(Some(Duration::from_millis(interval_ms)));
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_milliwatts_cleanly() {
        assert_eq!(milliwatts_to_watts(11420), Some(11.4));
        assert_eq!(milliwatts_to_watts(0), None);
        assert_eq!(milliwatts_to_watts(u32::MAX), None);
    }

    #[test]
    fn rounds_and_guards_non_finite() {
        assert_eq!(round_one_decimal(42.56), 42.6);
        assert_eq!(round_one_decimal(f32::NAN), 0.0);
        assert_eq!(round_one_decimal(f32::INFINITY), 0.0);
    }

    #[test]
    #[ignore]
    fn probe_real_windows_hardware_sensors() {
        let mut sys = cpu_ram_net::SysCollector::new();
        let mut gpu = gpu_pdh::GpuPdhCollector::new();
        let mut bat = battery_wmi::BatteryCollector::new();
        let mut thm = thermal::ThermalCollector::new();

        let _ = sys.sample();
        let _ = gpu.sample_usage();
        std::thread::sleep(Duration::from_millis(450));

        let (cpu_pct, ram, net) = sys.sample();
        let gpu_pct = gpu.sample_usage();
        let battery = bat.sample();
        let temps = thm.sample();

        println!("=== REAL HARDWARE SENSOR PROBE ===");
        println!("CPU Usage   : {:.1}%", cpu_pct);
        println!("CPU Temp    : {:?} ({})", temps.cpu_celsius, temps.cpu_source);
        println!("GPU Name    : {}", temps.gpu_name);
        println!("GPU Usage   : {:?}%", gpu_pct);
        println!("GPU Temp    : {:?} ({})", temps.gpu_celsius, temps.gpu_source);
        println!(
            "RAM         : {:.1}% ({:.1}/{:.1} GB)",
            ram.usage_percent, ram.used_gb, ram.total_gb
        );
        println!("Battery     : {:?} ({})", battery, bat.source_label());
        println!(
            "Network     : down={:.0} B/s up={:.0} B/s",
            net.download_bytes_per_sec, net.upload_bytes_per_sec
        );

        assert!(ram.total_gb > 1.0);
        assert!(cpu_pct.is_finite());
        assert!(net.download_bytes_per_sec.is_finite());
    }
}
