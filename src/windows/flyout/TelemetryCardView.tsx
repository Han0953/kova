import { useMemo, useRef } from "react";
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
  LiquidGlassCanvas,
  type LiquidPointerState,
} from "@/components/ui/LiquidGlassCanvas";
import { getTranslations } from "@/i18n/translations";
import {
  formatNetworkSpeed,
  formatPercent,
  formatTemp,
  formatWatts,
  getLoadTone,
  getThermalTone,
  type MetricTone,
} from "@/lib/formatters";
import type {
  AppTheme,
  Language,
  TelemetryConfig,
  TelemetrySnapshot,
} from "@/types/kova";

interface TelemetryCardViewProps {
  config: TelemetryConfig;
  snapshot: TelemetrySnapshot | null;
  language?: Language;
  theme?: AppTheme;
  previewMode?: boolean;
  captureRefreshToken?: number;
  onOpenDashboard?: (tab?: string) => void;
  onQuit?: () => void;
}

function toneTextClass(tone: MetricTone, isLight: boolean): string {
  switch (tone) {
    case "hot":
      return isLight ? "text-[#DC2626]" : "text-[#F87171]";
    case "warm":
      return isLight ? "text-[#D97706]" : "text-[#FBBF24]";
    case "normal":
      return isLight ? "text-[#059669]" : "text-[#34D399]";
    case "muted":
      return isLight ? "text-[#64748B]" : "text-[#7B8498]";
  }
}

function toneBarColor(tone: MetricTone, isLight: boolean): string {
  switch (tone) {
    case "hot":
      return isLight ? "#DC2626" : "#F87171";
    case "warm":
      return isLight ? "#D97706" : "#FBBF24";
    case "normal":
      return isLight ? "#1E293B" : "#D8E0EE";
    case "muted":
      return isLight ? "#94A3B8" : "#4B5568";
  }
}

export function TelemetryCardView({
  config,
  snapshot,
  language = "en",
  theme = "dark",
  previewMode = false,
  captureRefreshToken = 0,
  onOpenDashboard,
  onQuit,
}: TelemetryCardViewProps) {
  const tr = getTranslations(language);
  const isLight = theme === "light";
  const isGlass = config.surfaceStyle === "liquidGlass";
  const cardRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<LiquidPointerState>({
    x: 166,
    y: 120,
    hovered: false,
  });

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

  const liveCaptureConfig = useMemo(
    () => ({
      windowLabel: "flyout" as const,
      getRect: () => {
        const el = cardRef.current;
        if (!el) return { x: 2, y: 2, width: 332, height: 280 };
        const r = el.getBoundingClientRect();
        return {
          x: Math.max(0, r.left),
          y: Math.max(0, r.top),
          width: Math.max(16, r.width),
          height: Math.max(16, r.height),
        };
      },
      intervalMs: 260,
      enabled: !previewMode && isGlass,
      refreshToken: captureRefreshToken,
    }),
    [previewMode, isGlass, captureRefreshToken]
  );

  // Surface styling — strictly ZERO outer drop shadow on all modes
  const cardSurfaceStyle: React.CSSProperties = isGlass
    ? {
        backgroundColor: "transparent",
        borderColor: isLight
          ? "rgba(255, 255, 255, 0.72)"
          : "rgba(255, 255, 255, 0.34)",
      }
    : isLight
      ? {
          backgroundColor: "#FFFFFF",
          borderColor: "rgba(15, 23, 42, 0.12)",
        }
      : {
          backgroundColor: "rgba(15, 18, 25, 0.98)",
          borderColor: "rgba(255, 255, 255, 0.11)",
        };

  const tileClass = isGlass
    ? isLight
      ? "rounded-xl border border-white/75 bg-white/46 p-2.5 transition-colors hover:bg-white/62"
      : "rounded-xl border border-white/[0.2] bg-black/[0.22] p-2.5 transition-colors hover:bg-black/[0.3]"
    : isLight
      ? "rounded-xl border border-slate-900/[0.08] bg-[#F4F6FA] p-2.5 transition-colors hover:border-slate-900/[0.16]"
      : "rounded-xl border border-white/[0.07] bg-[#151922] p-2.5 transition-colors hover:border-white/[0.15]";

  const tileInnerShadow: React.CSSProperties | undefined = isGlass
    ? {
        boxShadow: isLight
          ? "inset 0 1px 0 rgba(255, 255, 255, 0.92)"
          : "inset 0 1px 0 rgba(255, 255, 255, 0.24)",
      }
    : undefined;

  const textPrimary = isLight ? "text-[#0F172A]" : "text-[#F3F5F9]";
  const textBody = isLight ? "text-[#334155]" : "text-[#DCE3F0]";
  const textSecondary = isLight ? "text-[#475569]" : "text-[#BCC5D6]";
  const textMuted = isLight ? "text-[#64748B]" : "text-[#94A0B5]";
  const trackBg = isGlass
    ? isLight
      ? "bg-slate-900/14"
      : "bg-white/22"
    : isLight
      ? "bg-slate-900/[0.09]"
      : "bg-white/[0.08]";
  const actionBtnClass = isLight
    ? "kova-pressable flex h-7 w-7 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-900/[0.08] hover:text-[#0F172A]"
    : "kova-pressable flex h-7 w-7 items-center justify-center rounded-lg text-[#B4BECE] hover:bg-white/[0.12] hover:text-[#F3F5F9]";
  const downColor = isLight ? "text-[#0284C7]" : "text-[#38BDF8]";
  const upColor = isLight ? "text-[#7C3AED]" : "text-[#A78BFA]";

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isGlass || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.hovered = true;
  };

  return (
    <div
      ref={cardRef}
      data-testid="kova-flyout-card"
      data-theme={theme}
      data-surface-style={config.surfaceStyle}
      onPointerEnter={() => {
        pointerRef.current.hovered = true;
      }}
      onPointerLeave={() => {
        pointerRef.current.hovered = false;
      }}
      onPointerMove={handlePointerMove}
      className={`relative w-[332px] overflow-hidden rounded-[18px] border shadow-none ${textPrimary}`}
      style={cardSurfaceStyle}
    >
      {/* Option 1: Real GPU WebGL Snell's Law Optical Liquid Glass Layer */}
      {isGlass && (
        <div
          data-testid="flyout-liquid-glass-sheen"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <LiquidGlassCanvas
            mode="flyout"
            theme={theme}
            cornerRadius={18}
            className="h-full w-full"
            liveCapture={liveCaptureConfig}
            pointerRef={pointerRef}
          />
        </div>
      )}

      {/* Minimal Header — Clean, No Divider Line */}
      <div className="relative z-10 flex items-center justify-between px-3.5 pt-3 pb-1">
        <div className="flex items-center gap-2">
          <KovaMarkIcon
            size={17}
            className={isLight ? "text-[#F3F5F9]" : "text-[#E5EAF3]"}
          />
          <span
            className={`text-[12.5px] font-semibold tracking-[0.01em] ${textPrimary}`}
          >
            Kova
          </span>
          <span
            aria-label={snapshot ? tr.status.live : tr.status.loading}
            className={`h-1.5 w-1.5 rounded-full ${
              snapshot
                ? isLight
                  ? "bg-[#059669]"
                  : "bg-[#34D399]"
                : "bg-[#7B8498]"
            }`}
          />
        </div>

        <div className="flex items-center gap-1">
          {!previewMode && onOpenDashboard && (
            <button
              type="button"
              aria-label={tr.flyout.openDashboardAria}
              title={tr.flyout.openDashboardAria}
              onClick={() => onOpenDashboard("telemetry")}
              className={actionBtnClass}
            >
              <SystemIcon size={14} />
            </button>
          )}
          {!previewMode && onQuit && (
            <button
              type="button"
              aria-label={tr.flyout.quitAria}
              title={tr.flyout.quitAria}
              onClick={onQuit}
              className={`kova-pressable flex h-7 w-7 items-center justify-center rounded-lg ${
                isLight
                  ? "text-[#475569] hover:bg-[#DC2626]/12 hover:text-[#DC2626]"
                  : "text-[#B4BECE] hover:bg-[#F87171]/18 hover:text-[#F87171]"
              }`}
            >
              <PowerIcon size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Clean Metrics Body (No Footer Clutter, Zero Drop Shadow) */}
      <div className="relative z-10 px-3 pt-2 pb-3">
        {!hasAnyMetric ? (
          <div
            data-testid="flyout-empty-state"
            className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center ${
              isLight
                ? "border-slate-900/15 bg-slate-900/[0.02]"
                : "border-white/18 bg-black/[0.14]"
            }`}
          >
            <p className={`text-[12.5px] font-medium ${textBody}`}>
              {tr.flyout.emptyTitle}
            </p>
            {!previewMode && onOpenDashboard && (
              <button
                type="button"
                onClick={() => onOpenDashboard("telemetry")}
                className={`kova-pressable mt-3 rounded-lg border px-3 py-1.5 text-[11.5px] font-medium ${
                  isLight
                    ? "border-slate-900/15 bg-slate-900/[0.06] text-[#0F172A] hover:bg-slate-900/[0.11]"
                    : "border-white/18 bg-white/[0.1] text-[#F3F5F9] hover:bg-white/[0.16]"
                }`}
              >
                {tr.flyout.emptyAction}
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
                className={`h-[72px] animate-pulse rounded-xl border ${
                  isLight
                    ? "border-slate-900/[0.07] bg-slate-900/[0.04]"
                    : "border-white/[0.08] bg-white/[0.05]"
                }`}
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
                  className={tileClass}
                  style={tileInnerShadow}
                >
                  <div
                    className={`flex items-center justify-between ${textSecondary}`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <CpuIcon size={13} />
                      CPU
                    </span>
                    {vm.cpuTemp && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${toneTextClass(cpuTempTone, isLight)}`}
                      >
                        {formatTemp(snapshot.cpu.tempCelsius, config.tempUnit)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <span
                      className={`kova-tabular text-[19px] font-semibold tracking-[-0.02em] ${textPrimary}`}
                    >
                      {vm.cpuUsage
                        ? formatPercent(snapshot.cpu.usagePercent)
                        : formatTemp(snapshot.cpu.tempCelsius, config.tempUnit)}
                    </span>
                  </div>
                  {vm.cpuUsage && (
                    <div
                      className={`mt-2 h-1 w-full overflow-hidden rounded-full ${trackBg}`}
                    >
                      <div
                        className="h-full origin-left rounded-full"
                        style={{
                          width: "100%",
                          transform: `scaleX(${Math.max(0.02, snapshot.cpu.usagePercent / 100)})`,
                          backgroundColor: toneBarColor(cpuTone, isLight),
                          transition:
                            "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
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
                  className={tileClass}
                  style={tileInnerShadow}
                >
                  <div
                    className={`flex items-center justify-between ${textSecondary}`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <GpuIcon size={13} />
                      GPU
                    </span>
                    {vm.gpuTemp && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${toneTextClass(gpuTempTone, isLight)}`}
                      >
                        {formatTemp(snapshot.gpu.tempCelsius, config.tempUnit)}
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5">
                    <span
                      className={`kova-tabular text-[19px] font-semibold tracking-[-0.02em] ${textPrimary}`}
                    >
                      {vm.gpuUsage
                        ? formatPercent(snapshot.gpu.usagePercent)
                        : formatTemp(snapshot.gpu.tempCelsius, config.tempUnit)}
                    </span>
                  </div>
                  {vm.gpuUsage && (
                    <div
                      className={`mt-2 h-1 w-full overflow-hidden rounded-full ${trackBg}`}
                    >
                      <div
                        className="h-full origin-left rounded-full"
                        style={{
                          width: "100%",
                          transform: `scaleX(${Math.max(0.02, (snapshot.gpu.usagePercent ?? 0) / 100)})`,
                          backgroundColor: toneBarColor(gpuTone, isLight),
                          transition:
                            "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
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
                  className={tileClass}
                  style={tileInnerShadow}
                >
                  <div
                    className={`flex items-center justify-between ${textSecondary}`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <RamIcon size={13} />
                      RAM
                    </span>
                    <span className={`kova-tabular text-[10.5px] ${textMuted}`}>
                      {snapshot.ram.usedGb.toFixed(1)}/
                      {snapshot.ram.totalGb.toFixed(0)} GB
                    </span>
                  </div>
                  <div className="mt-1.5">
                    <span
                      className={`kova-tabular text-[19px] font-semibold tracking-[-0.02em] ${textPrimary}`}
                    >
                      {formatPercent(snapshot.ram.usagePercent)}
                    </span>
                  </div>
                  <div
                    className={`mt-2 h-1 w-full overflow-hidden rounded-full ${trackBg}`}
                  >
                    <div
                      className="h-full origin-left rounded-full"
                      style={{
                        width: "100%",
                        transform: `scaleX(${Math.max(0.02, snapshot.ram.usagePercent / 100)})`,
                        backgroundColor: toneBarColor(ramTone, isLight),
                        transition:
                          "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                      }}
                    />
                  </div>
                </motion.div>
              )}

              {showBattery && (
                <motion.div
                  layout
                  data-testid="flyout-tile-battery"
                  className={tileClass}
                  style={tileInnerShadow}
                >
                  <div
                    className={`flex items-center justify-between ${textSecondary}`}
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-medium">
                      <BatteryIcon
                        size={13}
                        charging={snapshot.battery?.status === "charging"}
                      />
                      {tr.flyout.battery}
                    </span>
                    {snapshot.battery && (
                      <span
                        className={`kova-tabular text-[11px] font-medium ${
                          snapshot.battery.status === "charging"
                            ? isLight
                              ? "text-[#059669]"
                              : "text-[#34D399]"
                            : snapshot.battery.percent <= 20
                              ? isLight
                                ? "text-[#DC2626]"
                                : "text-[#F87171]"
                              : textBody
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
                        <span
                          className={`kova-tabular text-[19px] font-semibold tracking-[-0.02em] ${textPrimary}`}
                        >
                          {snapshot.battery.percent}%
                        </span>
                        <span className={`truncate text-[10.5px] ${textMuted}`}>
                          {tr.batteryStatus[snapshot.battery.status]}
                        </span>
                      </div>
                      <div
                        className={`mt-2 h-1 w-full overflow-hidden rounded-full ${trackBg}`}
                      >
                        <div
                          className="h-full origin-left rounded-full"
                          style={{
                            width: "100%",
                            transform: `scaleX(${Math.max(0.02, snapshot.battery.percent / 100)})`,
                            backgroundColor:
                              snapshot.battery.status === "charging"
                                ? isLight
                                  ? "#059669"
                                  : "#34D399"
                                : snapshot.battery.percent <= 20
                                  ? isLight
                                    ? "#DC2626"
                                    : "#F87171"
                                  : isLight
                                    ? "#1E293B"
                                    : "#D8E0EE",
                            transition:
                              "transform 360ms cubic-bezier(0.23, 1, 0.32, 1)",
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="mt-2">
                      <p className={`text-[13px] font-medium ${textBody}`}>
                        {tr.flyout.acPower}
                      </p>
                      <p className={`text-[10.5px] ${textMuted}`}>
                        {tr.flyout.noBattery}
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
                className={`flex items-center justify-between px-3 py-2.5 ${tileClass.replace("p-2.5", "")}`}
                style={tileInnerShadow}
              >
                <div className={`flex items-center gap-2 ${textSecondary}`}>
                  <NetworkIcon size={14} />
                  <span className="text-[11.5px] font-medium">
                    {tr.flyout.network}
                  </span>
                </div>
                <div className="flex items-center gap-3.5 text-[12px] font-medium">
                  <span
                    className={`kova-tabular flex items-center gap-1 ${downColor}`}
                  >
                    <span aria-hidden="true">↓</span>
                    {formatNetworkSpeed(snapshot.network.downloadBytesPerSec)}
                  </span>
                  <span
                    className={`kova-tabular flex items-center gap-1 ${upColor}`}
                  >
                    <span aria-hidden="true">↑</span>
                    {formatNetworkSpeed(snapshot.network.uploadBytesPerSec)}
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
