use crate::telemetry::{milliwatts_to_watts, round_one_decimal, BatteryMetrics, BatteryStatusKind};

#[cfg(target_os = "windows")]
mod win_battery {
    use super::*;
    use serde::Deserialize;
    use windows::Win32::System::Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS};
    use wmi::{COMLibrary, WMIConnection};

    #[derive(Debug, Deserialize)]
    #[serde(rename_all = "PascalCase")]
    struct WmiBatteryStatus {
        charging: Option<bool>,
        discharging: Option<bool>,
        charge_rate: Option<u32>,
        discharge_rate: Option<u32>,
        voltage: Option<u32>,
    }

    pub struct BatteryCollector {
        wmi_conn: Option<WMIConnection>,
        has_wmi_watt: bool,
    }

    impl BatteryCollector {
        pub fn new() -> Self {
            let wmi_conn = COMLibrary::without_security()
                .or_else(|_| COMLibrary::new())
                .ok()
                .and_then(|com| WMIConnection::with_namespace_path(r"root\WMI", com).ok());
            let has_wmi_watt = wmi_conn.is_some();
            Self {
                wmi_conn,
                has_wmi_watt,
            }
        }

        pub fn source_label(&self) -> String {
            if self.has_wmi_watt {
                "Win32 Power + WMI BatteryStatus".to_string()
            } else {
                "Win32 Power (Watt tidak diekspos)".to_string()
            }
        }

        pub fn sample(&mut self) -> Option<BatteryMetrics> {
            let mut power = SYSTEM_POWER_STATUS::default();
            unsafe {
                if GetSystemPowerStatus(&mut power).is_err() {
                    return None;
                }
            }

            // BatteryFlag == 128 indicates no system battery (desktop PC).
            if (power.BatteryFlag & 128) != 0 || power.BatteryLifePercent == 255 {
                return None;
            }

            let percent = power.BatteryLifePercent.min(100);
            let ac_online = power.ACLineStatus == 1;
            let charging_flag = (power.BatteryFlag & 8) != 0;

            let mut watts: Option<f32> = None;
            let mut voltage_v: Option<f32> = None;
            let mut status = if charging_flag {
                BatteryStatusKind::Charging
            } else if ac_online && percent >= 98 {
                BatteryStatusKind::Full
            } else if ac_online {
                BatteryStatusKind::PluggedIn
            } else {
                BatteryStatusKind::Discharging
            };

            if let Some(conn) = &self.wmi_conn {
                if let Ok(rows) = conn.raw_query::<WmiBatteryStatus>(
                    "SELECT Charging, Discharging, ChargeRate, DischargeRate, Voltage FROM BatteryStatus",
                ) {
                    if let Some(row) = rows.first() {
                        if let Some(mv) = row.voltage {
                            if mv > 0 && mv < 100_000 {
                                voltage_v = Some(round_one_decimal((mv as f32) / 1000.0));
                            }
                        }

                        if row.charging.unwrap_or(false) {
                            status = BatteryStatusKind::Charging;
                            if let Some(cr) = row.charge_rate {
                                watts = milliwatts_to_watts(cr);
                            }
                        } else if row.discharging.unwrap_or(false) {
                            status = BatteryStatusKind::Discharging;
                            if let Some(dr) = row.discharge_rate {
                                watts = milliwatts_to_watts(dr);
                            }
                        } else {
                            // Plugged in & idle/full: prefer any non-zero rate if reported.
                            watts = row
                                .charge_rate
                                .and_then(milliwatts_to_watts)
                                .or_else(|| row.discharge_rate.and_then(milliwatts_to_watts))
                                .or(Some(0.0));
                        }
                    }
                }
            }

            Some(BatteryMetrics {
                percent,
                watts,
                voltage_v,
                status,
            })
        }
    }

    impl Default for BatteryCollector {
        fn default() -> Self {
            Self::new()
        }
    }
}

#[cfg(target_os = "windows")]
pub use win_battery::BatteryCollector;

#[cfg(not(target_os = "windows"))]
pub struct BatteryCollector;

#[cfg(not(target_os = "windows"))]
impl BatteryCollector {
    pub fn new() -> Self {
        Self
    }
    pub fn source_label(&self) -> String {
        "Tidak didukung".to_string()
    }
    pub fn sample(&mut self) -> Option<BatteryMetrics> {
        None
    }
}
