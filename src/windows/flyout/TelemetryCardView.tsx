import { motion } from "motion/react";
import {
  BatteryIcon,
  CpuIcon,
  GpuIcon,
  KovaMarkIcon,
  NetworkIcon,
  PowerIcon,
  RamIcon,
  SystemIcon,
} from "@/components/icons/KovaIcons";
import {
  formatBatteryStatusLabel,
  formatNetworkSpeed,
  formatPercent,
  formatTemp,
  formatWatts,
  getLoadTone,
  getThermalTone,
  type MetricTone,
} from "@/lib/formatters";
import type { TelemetryConfig, TelemetrySnapshot } from "@/types/kova";

interface TelemetryCardViewProps {
  config: TelemetryConfig;
  snapshot: TelemetrySnapshot | null;
  previewMode?: boolean;
  onOpenDashboard?: (tab?: string) => void;
  onQuit?: () => void;
}

function toneTextClass(tone: MetricTone): string {
  switch (tone) {
    case "hot":
      return "text-[#F87171]";
    case "warm":
      return "text-[#FBBF24]";
    case "normal":
      return "text-[#34D399]";
    case "muted":
      return "text-[#7B8498]";
  }
}

function toneBarColor(tone: MetricTone): string {
  switch (tone) {
    case "hot":
      return "#F87171";
    case "warm":
      return "#FBBF24";
    case "normal":
      return "#D8E0EE";
    case "muted":
      return "#4B5568";
  }
}

export function TelemetryCardView({
  config,
  snapshot,
  previewMode = false,
  onOpenDashboard,
  onQuit,
}: TelemetryCardViewProps) {
  const vm = config.visibleMetrics;
  const showCpu = vm.cpuUsage || vm.cpuTemp;
  const showGpu = vm.gpuUsage || vm.gpuTemp;
  const showRam = vm.ramUsage;
  const showBattery = vm.battery;
  const showNetwork = vm.network;

  const hasAnyMetric =
    showCpu || showGpu || showRam || showBattery || showNetwork;

  const cpuTone = snapshot ? getLoadTone(snapshot.cpu.usagePercent) : "muted";
  const cpuTempTone = snapshot
    ? getThermalTone(snapshot.cpu.tempCelsius)
    : "muted";
  const gpuTone = snapshot ? getLoadTone(snapshot.gpu.usagePercent) : "muted";
  const gpuTempTone = snapshot
    ? getThermalTone(snapshot.gpu.tempCelsius)
    : "muted";
  const ramTone = snapshot ? getLoadTone(snapshot.ram.usagePercent) : "muted";

  return (
    <div
      data-testid="kova-flyout-card"
      className="w-[336px] overflow-hidden rounded-[18px] border border-white/[0.11] bg-[#10131A]/95 text-[#F3F5F9] shadow-[0_18px_42px_rgba(0,0,0,0.62)] backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <KovaMarkIcon size={18} className="text-[#E5EAF3]" />
          <span className="text-[12.5px] font-semibold tracking-[0.02em] text-[#F3F5F9]">
            Kova
          </span>
          <span className="flex items-center gap-1.5 rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10.5px] font-medium text-[#A1A8B8]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                snapshot ? "bg-[#34D399]" : "bg-[#7B8498]"
              }`}
            />
            {snapshot ? "Live" : "Memuat"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {!previewMode && onOpenDashboard && (
            <button
              type="button"
              aria-label="Buka Dashboard dan Pengaturan"
              title="Buka Dashboard & Pengaturan"
              onClick={() => onOpenDashboard("telemetry")}
              className="kova-pressable flex h-7 w-7 items-center justify-center rounded-lg text-[#A1A8B8] hover:bg-white/[0.08] hover:text-[#F3F5F9]"
            >
              <SystemIcon size={14} />
            </button>
          )}
          {!previewMode && onQuit && (
            <button
              type="button"
              aria-label="Keluar dari Kova"
              title="Keluar dari Kova"
              onClick={onQuit}
              className="kova-pressable flex h-7 w-7 items-center justify-center rounded-lg text-[#A1A8B8] hover:bg-[#F87171]/15 hover:text-[#F87171]"
            >
              <PowerIcon size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-3">
        {!hasAnyMetric ? (
          <div
            data-testid="flyout-empty-state"
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center"
          >
            <p className="text-[12.5px] font-medium text-[#D6DCE8]">
              Belum ada metrik yang dipilih
            </p>
            <p className="mt-1 text-[11px] text-[#7B8498]">
              Aktifkan minimal satu sensor di pengaturan Telemetry agar muncul
              di kartu ini.
            </p>
            {!previewMode && onOpenDashboard && (
              <button
                type="button"
                onClick={() => onOpenDashboard("telemetry")}
                className="kova-pressable mt-3 rounded-lg border border-white/14 bg-white/[0.07] px-3 py-1.5 text-[11.5px] font-medium text-[#F3F5F9] hover:bg-white/[0.12]"
              >
                Atur Metrik di Settings
              </button>
            )}
          </div>
        ) : !snapshot ? (
          <div
            data-testid="flyout-loading-state"
            className="grid grid-cols-2 gap-2"
          >
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-[74px] animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.03]"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {showCpu && (
                <motion.div
                  layout
                  data-testid="flyout-tile-cpu"
                  className="rounded-xl border border-white/[0.07] bg-[#151922] p-2.5 transition-colors hover:border-white/[0.15]"
                >
                  <div className="flex items-center justify-between text-[#8E96A8]">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <CpuIcon size={13} />
                      CPU
                    </span>
                    {vm.cpuTemp && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${toneTextClass(cpuTempTone)}`}
                      >
                        {formatTemp(snapshot.cpu.tempCelsius, config.tempUnit)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="kova-tabular text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
                      {vm.cpuUsage
                        ? formatPercent(snapshot.cpu.usagePercent)
                        : formatTemp(snapshot.cpu.tempCelsius, config.tempUnit)}
                    </span>
                  </div>
                  {vm.cpuUsage && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full origin-left rounded-full"
                        style={{
                          width: "100%",
                          transform: `scaleX(${Math.max(0.02, snapshot.cpu.usagePercent / 100)})`,
                          backgroundColor: toneBarColor(cpuTone),
                          transition: "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              )}

              {showGpu && (
                <motion.div
                  layout
                  data-testid="flyout-tile-gpu"
                  className="rounded-xl border border-white/[0.07] bg-[#151922] p-2.5 transition-colors hover:border-white/[0.15]"
                >
                  <div className="flex items-center justify-between text-[#8E96A8]">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <GpuIcon size={13} />
                      GPU
                    </span>
                    {vm.gpuTemp && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${toneTextClass(gpuTempTone)}`}
                      >
                        {formatTemp(snapshot.gpu.tempCelsius, config.tempUnit)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="kova-tabular text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
                      {vm.gpuUsage
                        ? formatPercent(snapshot.gpu.usagePercent)
                        : formatTemp(snapshot.gpu.tempCelsius, config.tempUnit)}
                    </span>
                  </div>
                  {vm.gpuUsage && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full origin-left rounded-full"
                        style={{
                          width: "100%",
                          transform: `scaleX(${Math.max(0.02, (snapshot.gpu.usagePercent ?? 0) / 100)})`,
                          backgroundColor: toneBarColor(gpuTone),
                          transition: "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                        }}
                      />
                    </div>
                  )}
                </motion.div>
              )}

              {showRam && (
                <motion.div
                  layout
                  data-testid="flyout-tile-ram"
                  className="rounded-xl border border-white/[0.07] bg-[#151922] p-2.5 transition-colors hover:border-white/[0.15]"
                >
                  <div className="flex items-center justify-between text-[#8E96A8]">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <RamIcon size={13} />
                      RAM
                    </span>
                    <span className="kova-tabular text-[10.5px] text-[#7B8498]">
                      {snapshot.ram.usedGb.toFixed(1)}/{snapshot.ram.totalGb.toFixed(0)} GB
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <span className="kova-tabular text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
                      {formatPercent(snapshot.ram.usagePercent)}
                    </span>
                  </div>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full origin-left rounded-full"
                      style={{
                        width: "100%",
                        transform: `scaleX(${Math.max(0.02, snapshot.ram.usagePercent / 100)})`,
                        backgroundColor: toneBarColor(ramTone),
                        transition: "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                      }}
                    />
                  </div>
                </motion.div>
              )}

              {showBattery && (
                <motion.div
                  layout
                  data-testid="flyout-tile-battery"
                  className="rounded-xl border border-white/[0.07] bg-[#151922] p-2.5 transition-colors hover:border-white/[0.15]"
                >
                  <div className="flex items-center justify-between text-[#8E96A8]">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <BatteryIcon
                        size={13}
                        charging={snapshot.battery?.status === "charging"}
                      />
                      Baterai
                    </span>
                    {snapshot.battery && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${
                          snapshot.battery.status === "charging"
                            ? "text-[#34D399]"
                            : snapshot.battery.percent <= 20
                              ? "text-[#F87171]"
                              : "text-[#D6DCE8]"
                        }`}
                      >
                        {formatWatts(
                          snapshot.battery.watts,
                          snapshot.battery.status
                        )}
                      </span>
                    )}
                  </div>
                  {snapshot.battery ? (
                    <>
                      <div className="mt-1.5 flex items-baseline justify-between gap-1">
                        <span className="kova-tabular text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
                          {snapshot.battery.percent}%
                        </span>
                        <span className="truncate text-[10.5px] text-[#7B8498]">
                          {formatBatteryStatusLabel(snapshot.battery.status)}
                        </span>
                      </div>
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full origin-left rounded-full"
                          style={{
                            width: "100%",
                            transform: `scaleX(${Math.max(0.02, snapshot.battery.percent / 100)})`,
                            backgroundColor:
                              snapshot.battery.status === "charging"
                                ? "#34D399"
                                : snapshot.battery.percent <= 20
                                  ? "#F87171"
                                  : "#D8E0EE",
                            transition:
                              "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="mt-2">
                      <p className="text-[13px] font-medium text-[#D6DCE8]">
                        Daya AC
                      </p>
                      <p className="text-[10.5px] text-[#7B8498]">
                        Tanpa baterai
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {showNetwork && (
              <motion.div
                layout
                data-testid="flyout-tile-network"
                className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#151922] px-3 py-2.5 transition-colors hover:border-white/[0.15]"
              >
                <div className="flex items-center gap-2 text-[#8E96A8]">
                  <NetworkIcon size={14} />
                  <span className="text-[11.5px] font-medium">Jaringan</span>
                </div>
                <div className="flex items-center gap-3.5 text-[12px] font-medium">
                  <span className="kova-tabular flex items-center gap-1 text-[#38BDF8]">
                    <span aria-hidden="true">↓</span>
                    {formatNetworkSpeed(snapshot.network.downloadBytesPerSec)}
                  </span>
                  <span className="kova-tabular flex items-center gap-1 text-[#A78BFA]">
                    <span aria-hidden="true">↑</span>
                    {formatNetworkSpeed(snapshot.network.uploadBytesPerSec)}
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>

      {/* Footer status */}
      <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-3.5 py-2 text-[10.5px] text-[#7B8498]">
        <span className="truncate">{snapshot?.gpu.name || "Kova Telemetry"}</span>
        <span className="kova-tabular shrink-0">
          {config.pollingIntervalMs / 1000}s
        </span>
      </div>
    </div>
  );
}
