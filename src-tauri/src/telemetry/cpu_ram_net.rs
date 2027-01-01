use std::time::Instant;

use sysinfo::{CpuRefreshKind, MemoryRefreshKind, Networks, RefreshKind, System};

use crate::telemetry::{round_one_decimal, NetworkMetrics, RamMetrics};

pub struct SysCollector {
    system: System,
    networks: Networks,
    last_net_sample: Instant,
}

impl SysCollector {
    pub fn new() -> Self {
        let refresh = RefreshKind::nothing()
            .with_cpu(CpuRefreshKind::nothing().with_cpu_usage())
            .with_memory(MemoryRefreshKind::nothing().with_ram());
        let mut system = System::new_with_specifics(refresh);
        system.refresh_cpu_usage();
        system.refresh_memory();
        let networks = Networks::new_with_refreshed_list();
        Self {
            system,
            networks,
            last_net_sample: Instant::now(),
        }
    }

    pub fn sample(&mut self) -> (f32, RamMetrics, NetworkMetrics) {
        self.system.refresh_cpu_usage();
        self.system.refresh_memory();
        self.networks.refresh(true);

        let cpu_usage = self.system.global_cpu_usage();

        let total_bytes = self.system.total_memory();
        let used_bytes = self.system.used_memory();
        let total_gb = (total_bytes as f64) / 1_073_741_824.0;
        let used_gb = (used_bytes as f64) / 1_073_741_824.0;
        let ram_pct = if total_bytes > 0 {
            ((used_bytes as f64 / total_bytes as f64) * 100.0) as f32
        } else {
            0.0
        };

        let elapsed = self.last_net_sample.elapsed().as_secs_f64().max(0.2);
        self.last_net_sample = Instant::now();

        let mut rx_bytes: u64 = 0;
        let mut tx_bytes: u64 = 0;
        for (name, data) in &self.networks {
            let lower = name.to_lowercase();
            if lower.contains("loopback") {
                continue;
            }
            rx_bytes = rx_bytes.saturating_add(data.received());
            tx_bytes = tx_bytes.saturating_add(data.transmitted());
        }

        let ram = RamMetrics {
            usage_percent: round_one_decimal(ram_pct.clamp(0.0, 100.0)),
            used_gb: round_one_decimal(used_gb as f32),
            total_gb: round_one_decimal(total_gb as f32),
        };
        let net = NetworkMetrics {
            download_bytes_per_sec: (rx_bytes as f64) / elapsed,
            upload_bytes_per_sec: (tx_bytes as f64) / elapsed,
        };

        (cpu_usage, ram, net)
    }
}

impl Default for SysCollector {
    fn default() -> Self {
        Self::new()
    }
}
