import { useState } from "react";
import {
  BatteryIcon,
  CpuIcon,
  GpuIcon,
  MusicNoteIcon,
  NetworkIcon,
  NextTrackIcon,
  NotchIcon,
  PauseIcon,
  PlayIcon,
  PrevTrackIcon,
  RamIcon,
  TrayIconGlyph,
} from "@/components/icons/KovaIcons";
import { SparklineChart, SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import { FAKE_PLAYLIST } from "@/lib/fakeSimulator";
import {
  formatNetworkSpeed,
  formatPercent,
  formatTemp,
  formatWatts,
} from "@/lib/formatters";
import type {
  KovaConfig,
  MediaAction,
  MediaState,
  PartialKovaConfig,
  TelemetrySnapshot,
} from "@/types/kova";
import { ConcaveNotchShell } from "@/windows/notch/ConcaveNotchShell";

interface OverviewTabProps {
  config: KovaConfig;
  media: MediaState | null;
  snapshot: TelemetrySnapshot | null;
  history: TelemetrySnapshot[];
  onUpdateConfig: (partial: PartialKovaConfig) => Promise<KovaConfig>;
  onMediaControl: (action: MediaAction) => void;
}

type PreviewModeChoice = "live" | "idle" | "compact" | "expanded";

export function OverviewTab({
  config,
  media,
  snapshot,
  history,
  onUpdateConfig,
  onMediaControl,
}: OverviewTabProps) {
  const tr = getTranslations(config.system.language);
  const isLight = config.system.theme === "light";
  const isNotchGlass = config.notch.surfaceStyle === "liquidGlass";
  const [previewChoice, setPreviewChoice] =
    useState<PreviewModeChoice>("expanded");
  const [simTrackIdx, setSimTrackIdx] = useState(0);
  const [simPlaying, setSimPlaying] = useState(true);

  const previewMedia: MediaState | null =
    previewChoice === "live"
      ? media
      : previewChoice === "idle"
        ? null
        : {
            ...FAKE_PLAYLIST[simTrackIdx % FAKE_PLAYLIST.length]!,
            status: simPlaying ? "playing" : "paused",
            updatedAtMs: Date.now(),
          };

  const handlePreviewMediaControl = (action: MediaAction) => {
    if (previewChoice === "live") {
      onMediaControl(action);
      return;
    }
    if (action === "play_pause") {
      setSimPlaying((p) => !p);
    } else if (action === "next") {
      setSimTrackIdx((i) => (i + 1) % FAKE_PLAYLIST.length);
      setSimPlaying(true);
    } else if (action === "prev") {
      setSimTrackIdx(
        (i) => (i - 1 + FAKE_PLAYLIST.length) % FAKE_PLAYLIST.length
      );
      setSimPlaying(true);
    }
  };

  const cpuSeries = history.map((h) => h.cpu.usagePercent);
  const gpuSeries = history.map((h) => h.gpu.usagePercent ?? 0);
  const ramSeries = history.map((h) => h.ram.usagePercent);
  const netDownSeries = history.map(
    (h) => h.network.downloadBytesPerSec / 1024
  );

  // Preview backdrop adapts cleanly so both Obsidian and Liquid Glass refraction shine
  const previewBackdropStyle: React.CSSProperties = isNotchGlass
    ? {
        backgroundImage:
          "linear-gradient(rgba(226, 238, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(226, 238, 255, 0.08) 1px, transparent 1px), radial-gradient(circle at 24% 24%, rgba(96, 165, 250, 0.42), transparent 48%), radial-gradient(circle at 76% 68%, rgba(139, 92, 246, 0.36), transparent 50%), linear-gradient(180deg, #1A2538 0%, #111827 100%)",
        backgroundSize: "22px 22px, 22px 22px, 100% 100%, 100% 100%, 100% 100%",
      }
    : isLight
      ? {
          background:
            "radial-gradient(ellipse at top, rgba(15, 23, 42, 0.06), transparent 68%), linear-gradient(180deg, #DDE3EC 0%, #CFD7E3 100%)",
        }
      : {
          background:
            "radial-gradient(ellipse at top, rgba(255, 255, 255, 0.045), transparent 68%), linear-gradient(180deg, #141923 0%, #0C0F16 100%)",
        };

  return (
    <div className="space-y-4">
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--kova-text-primary)]">
        {tr.overview.title}
      </h1>

      {/* Primary Activation Switches */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] px-4 py-3.5 transition-colors hover:border-[var(--kova-border-hover)]">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                config.notch.enabled
                  ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                  : "border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-muted)]"
              }`}
            >
              <NotchIcon size={17} />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
                {tr.overview.notchCardTitle}
              </p>
              <p className="text-[11px] text-[var(--kova-text-muted)]">
                {config.notch.enabled
                  ? tr.overview.notchActive
                  : tr.overview.notchInactive}
              </p>
            </div>
          </div>
          <SpringSwitch
            id="switch-overview-notch"
            checked={config.notch.enabled}
            ariaLabel={tr.overview.notchCardTitle}
            onChange={(enabled) => {
              onUpdateConfig({ notch: { enabled } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] px-4 py-3.5 transition-colors hover:border-[var(--kova-border-hover)]">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                config.telemetry.trayEnabled
                  ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                  : "border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-muted)]"
              }`}
            >
              <TrayIconGlyph size={17} />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
                {tr.overview.trayCardTitle}
              </p>
              <p className="text-[11px] text-[var(--kova-text-muted)]">
                {config.telemetry.trayEnabled
                  ? tr.overview.trayActive
                  : tr.overview.trayInactive}
              </p>
            </div>
          </div>
          <SpringSwitch
            id="switch-overview-tray"
            checked={config.telemetry.trayEnabled}
            ariaLabel={tr.overview.trayCardTitle}
            onChange={(trayEnabled) => {
              onUpdateConfig({ telemetry: { trayEnabled } }).catch(() => {});
            }}
          />
        </div>
      </div>

      {/* Interactive Notch Live Preview */}
      <section className="overflow-hidden rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <h2 className="text-[12.5px] font-semibold text-[var(--kova-text-body)]">
            {tr.overview.previewTitle}
          </h2>
          <div
            role="tablist"
            aria-label={tr.overview.previewTitle}
            className="flex items-center gap-1 rounded-lg border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] p-0.5"
          >
            {(
              [
                { id: "live", label: tr.overview.previewLive },
                { id: "idle", label: tr.overview.previewIdle },
                { id: "compact", label: tr.overview.previewCompact },
                { id: "expanded", label: tr.overview.previewExpanded },
              ] as const
            ).map((opt) => {
              const active = previewChoice === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPreviewChoice(opt.id)}
                  className={`kova-pressable rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                      : "text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simulated Top Display Bezel */}
        <div
          className="relative flex min-h-[192px] flex-col items-center justify-start pb-4"
          style={previewBackdropStyle}
        >
          <div className="h-[3px] w-full bg-[#050507]" />
          <div className="w-full">
            <ConcaveNotchShell
              config={config.notch}
              media={previewMedia}
              language={config.system.language}
              forcedState={
                previewChoice === "live" ? undefined : previewChoice
              }
              previewMode
              onMediaControl={handlePreviewMediaControl}
            />
          </div>
        </div>
      </section>

      {/* Telemetry + Now Playing Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
          {/* CPU */}
          <div className="rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 transition-colors hover:border-[var(--kova-border-hover)]">
            <div className="flex items-center justify-between text-[var(--kova-text-secondary)]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <CpuIcon size={14} /> CPU
              </span>
              <span className="kova-tabular text-[12px] font-medium text-[var(--kova-text-body)]">
                {snapshot
                  ? formatTemp(
                      snapshot.cpu.tempCelsius,
                      config.telemetry.tempUnit
                    )
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[24px] font-semibold tracking-[-0.025em] text-[var(--kova-text-primary)]">
              {snapshot ? formatPercent(snapshot.cpu.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={cpuSeries}
                max={100}
                strokeColor={isLight ? "#1E293B" : "#D8E0EE"}
                ariaLabel="CPU usage"
              />
            </div>
          </div>

          {/* GPU */}
          <div className="rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 transition-colors hover:border-[var(--kova-border-hover)]">
            <div className="flex items-center justify-between text-[var(--kova-text-secondary)]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <GpuIcon size={14} /> GPU
              </span>
              <span className="kova-tabular text-[12px] font-medium text-[var(--kova-text-body)]">
                {snapshot
                  ? formatTemp(
                      snapshot.gpu.tempCelsius,
                      config.telemetry.tempUnit
                    )
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[24px] font-semibold tracking-[-0.025em] text-[var(--kova-text-primary)]">
              {snapshot ? formatPercent(snapshot.gpu.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={gpuSeries}
                max={100}
                strokeColor={isLight ? "#475569" : "#94A3B8"}
                ariaLabel="GPU usage"
              />
            </div>
          </div>

          {/* RAM */}
          <div className="rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 transition-colors hover:border-[var(--kova-border-hover)]">
            <div className="flex items-center justify-between text-[var(--kova-text-secondary)]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <RamIcon size={14} /> RAM
              </span>
              <span className="kova-tabular text-[11.5px] text-[var(--kova-text-muted)]">
                {snapshot
                  ? `${snapshot.ram.usedGb.toFixed(1)} / ${snapshot.ram.totalGb.toFixed(0)} GB`
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[22px] font-semibold tracking-[-0.025em] text-[var(--kova-text-primary)]">
              {snapshot ? formatPercent(snapshot.ram.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={ramSeries}
                max={100}
                strokeColor={isLight ? "#64748B" : "#A1A8B8"}
                height={32}
                ariaLabel="RAM usage"
              />
            </div>
          </div>

          {/* Battery & Network */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 transition-colors hover:border-[var(--kova-border-hover)]">
            <div>
              <div className="flex items-center justify-between text-[var(--kova-text-secondary)]">
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  <BatteryIcon
                    size={14}
                    charging={snapshot?.battery?.status === "charging"}
                  />
                  {tr.overview.batteryCard}
                </span>
                {snapshot?.battery && (
                  <span
                    className="kova-tabular text-[12px] font-medium"
                    style={{
                      color:
                        snapshot.battery.status === "charging"
                          ? "var(--kova-ok)"
                          : "var(--kova-text-body)",
                    }}
                  >
                    {formatWatts(
                      snapshot.battery.watts,
                      snapshot.battery.status
                    )}
                  </span>
                )}
              </div>
              {snapshot?.battery ? (
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="kova-tabular text-[22px] font-semibold tracking-[-0.025em] text-[var(--kova-text-primary)]">
                    {snapshot.battery.percent}%
                  </span>
                  <span className="text-[11.5px] text-[var(--kova-text-muted)]">
                    {tr.batteryStatus[snapshot.battery.status]}
                  </span>
                </div>
              ) : (
                <p className="mt-1.5 text-[14px] font-medium text-[var(--kova-text-secondary)]">
                  {tr.overview.acPower}
                </p>
              )}
            </div>

            <div className="mt-3 border-t border-[var(--kova-border-hairline)] pt-2.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="flex items-center gap-1.5 text-[var(--kova-text-secondary)]">
                  <NetworkIcon size={13} /> {tr.overview.networkCard}
                </span>
                <div className="kova-tabular flex items-center gap-2.5 font-medium">
                  <span style={{ color: "var(--kova-down)" }}>
                    ↓{" "}
                    {snapshot
                      ? formatNetworkSpeed(snapshot.network.downloadBytesPerSec)
                      : "0 KB/s"}
                  </span>
                  <span style={{ color: "var(--kova-up)" }}>
                    ↑{" "}
                    {snapshot
                      ? formatNetworkSpeed(snapshot.network.uploadBytesPerSec)
                      : "0 KB/s"}
                  </span>
                </div>
              </div>
              <div className="mt-1.5">
                <SparklineChart
                  values={netDownSeries}
                  max={2048}
                  strokeColor={isLight ? "#0284C7" : "#38BDF8"}
                  height={22}
                  ariaLabel="Network download"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Now Playing Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[12.5px] font-semibold text-[var(--kova-text-body)]">
                {tr.overview.mediaTitle}
              </h2>
              {media && (
                <span className="rounded-md border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] px-1.5 py-0.5 text-[10.5px] text-[var(--kova-text-secondary)]">
                  {media.sourceApp}
                </span>
              )}
            </div>

            {media ? (
              <div className="mt-4 flex flex-col items-center text-center">
                {media.thumbnailDataUrl ? (
                  <img
                    src={media.thumbnailDataUrl}
                    alt={media.title}
                    width={84}
                    height={84}
                    className="h-[84px] w-[84px] rounded-2xl object-cover ring-1 ring-black/10 dark:ring-white/12"
                  />
                ) : (
                  <div className="flex h-[84px] w-[84px] items-center justify-center rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-muted)]">
                    <MusicNoteIcon size={28} />
                  </div>
                )}
                <p className="mt-3 line-clamp-2 text-[13.5px] font-semibold text-[var(--kova-text-primary)]">
                  {media.title}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-[var(--kova-text-secondary)]">
                  {media.artist || media.album || tr.overview.nowPlayingFallback}
                </p>
              </div>
            ) : (
              <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] px-4 py-8 text-center">
                <MusicNoteIcon
                  size={22}
                  className="text-[var(--kova-text-muted)]"
                />
                <p className="mt-2.5 text-[12.5px] font-medium text-[var(--kova-text-secondary)]">
                  {tr.overview.mediaEmpty}
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3 border-t border-[var(--kova-border-hairline)] pt-3">
            <button
              type="button"
              aria-label={tr.media.prevAria}
              disabled={!media?.canPrev}
              onClick={() => onMediaControl("prev")}
              className="kova-pressable flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-body)] hover:bg-[var(--kova-control-hover)] disabled:opacity-35"
            >
              <PrevTrackIcon size={15} />
            </button>
            <button
              type="button"
              aria-label={
                media?.status === "playing"
                  ? tr.media.pauseAria
                  : tr.media.playAria
              }
              disabled={!media?.canPlayPause}
              onClick={() => onMediaControl("play_pause")}
              className="kova-pressable flex h-9 w-11 items-center justify-center rounded-xl disabled:opacity-35"
              style={{
                backgroundColor: "var(--kova-accent-btn-bg)",
                color: "var(--kova-accent-btn-fg)",
              }}
            >
              {media?.status === "playing" ? (
                <PauseIcon size={15} />
              ) : (
                <PlayIcon size={15} />
              )}
            </button>
            <button
              type="button"
              aria-label={tr.media.nextAria}
              disabled={!media?.canNext}
              onClick={() => onMediaControl("next")}
              className="kova-pressable flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-body)] hover:bg-[var(--kova-control-hover)] disabled:opacity-35"
            >
              <NextTrackIcon size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
