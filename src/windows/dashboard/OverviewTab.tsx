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
import { FAKE_PLAYLIST } from "@/lib/fakeSimulator";
import {
  formatBatteryStatusLabel,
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
  const netDownSeries = history.map((h) => h.network.downloadBytesPerSec / 1024);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
            Dashboard
          </h1>
          <p className="mt-0.5 text-[12.5px] text-[#8E96A8]">
            Kontrol aktivasi overlay Notch, System Tray, dan pantauan performa
            real-time.
          </p>
        </div>
      </div>

      {/* Primary Activation Switches (Manual Start Controls) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.15]">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                config.notch.enabled
                  ? "border-white/20 bg-white/[0.09] text-[#F3F5F9]"
                  : "border-white/[0.07] bg-white/[0.03] text-[#7B8498]"
              }`}
            >
              <NotchIcon size={18} />
            </div>
            <div>
              <p className="text-[13.5px] font-medium text-[#F3F5F9]">
                Top-Center Notch
              </p>
              <p className="text-[11.5px] text-[#7B8498]">
                {config.notch.enabled
                  ? "Aktif menyatu di tengah atas layar"
                  : "Nonaktif, aktifkan secara manual"}
              </p>
            </div>
          </div>
          <SpringSwitch
            id="switch-overview-notch"
            checked={config.notch.enabled}
            ariaLabel="Aktifkan Top-Center Notch"
            onChange={(enabled) => {
              onUpdateConfig({ notch: { enabled } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.15]">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                config.telemetry.trayEnabled
                  ? "border-white/20 bg-white/[0.09] text-[#F3F5F9]"
                  : "border-white/[0.07] bg-white/[0.03] text-[#7B8498]"
              }`}
            >
              <TrayIconGlyph size={18} />
            </div>
            <div>
              <p className="text-[13.5px] font-medium text-[#F3F5F9]">
                System Tray Telemetry
              </p>
              <p className="text-[11.5px] text-[#7B8498]">
                {config.telemetry.trayEnabled
                  ? "Aktif: klik ikon tray untuk popup card"
                  : "Nonaktif, aktifkan secara manual"}
              </p>
            </div>
          </div>
          <SpringSwitch
            id="switch-overview-tray"
            checked={config.telemetry.trayEnabled}
            ariaLabel="Aktifkan System Tray Telemetry"
            onChange={(trayEnabled) => {
              onUpdateConfig({ telemetry: { trayEnabled } }).catch(() => {});
            }}
          />
        </div>
      </div>

      {/* Interactive Notch Live Preview & Sandbox */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#11141B]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-[#F3F5F9]">
              Pratinjau Interaktif Notch
            </h2>
            <p className="text-[11px] text-[#7B8498]">
              Arahkan kursor ke poni di bawah untuk mencoba animasi morphing dan
              ambient light tipis.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Mode pratinjau Notch"
            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] p-0.5"
          >
            {(
              [
                { id: "live", label: "Live Asli" },
                { id: "idle", label: "Idle" },
                { id: "compact", label: "Compact" },
                { id: "expanded", label: "Expanded" },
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
                      ? "bg-white/[0.12] text-[#F3F5F9]"
                      : "text-[#8E96A8] hover:text-[#D6DCE8]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Simulated Laptop Top Screen Frame */}
        <div className="relative flex min-h-[176px] flex-col items-center justify-start bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.045),_transparent_68%),linear-gradient(180deg,_#141923_0%,_#0C0F16_100%)] pb-4">
          {/* Thin top display bezel bar */}
          <div className="h-[3px] w-full bg-[#050507]" />
          <div className="w-full">
            <ConcaveNotchShell
              config={config.notch}
              media={previewMedia}
              forcedState={
                previewChoice === "live" ? undefined : previewChoice
              }
              previewMode
              onMediaControl={handlePreviewMediaControl}
            />
          </div>
        </div>
      </section>

      {/* Asymmetric Telemetry + Media Grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Telemetry Sparkline Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
          {/* CPU */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.14]">
            <div className="flex items-center justify-between text-[#8E96A8]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <CpuIcon size={14} /> CPU
              </span>
              <span className="kova-tabular text-[12px] font-medium text-[#A1A8B8]">
                {snapshot
                  ? formatTemp(
                      snapshot.cpu.tempCelsius,
                      config.telemetry.tempUnit
                    )
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[24px] font-semibold tracking-[-0.025em] text-[#F3F5F9]">
              {snapshot ? formatPercent(snapshot.cpu.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={cpuSeries}
                max={100}
                strokeColor="#D8E0EE"
                ariaLabel="Grafik penggunaan CPU"
              />
            </div>
          </div>

          {/* GPU */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.14]">
            <div className="flex items-center justify-between text-[#8E96A8]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <GpuIcon size={14} /> GPU
              </span>
              <span className="kova-tabular text-[12px] font-medium text-[#A1A8B8]">
                {snapshot
                  ? formatTemp(
                      snapshot.gpu.tempCelsius,
                      config.telemetry.tempUnit
                    )
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[24px] font-semibold tracking-[-0.025em] text-[#F3F5F9]">
              {snapshot ? formatPercent(snapshot.gpu.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={gpuSeries}
                max={100}
                strokeColor="#94A3B8"
                ariaLabel="Grafik penggunaan GPU"
              />
            </div>
          </div>

          {/* RAM + Battery Compact Row */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.14]">
            <div className="flex items-center justify-between text-[#8E96A8]">
              <span className="flex items-center gap-1.5 text-[12px] font-medium">
                <RamIcon size={14} /> RAM
              </span>
              <span className="kova-tabular text-[11.5px] text-[#7B8498]">
                {snapshot
                  ? `${snapshot.ram.usedGb.toFixed(1)} / ${snapshot.ram.totalGb.toFixed(0)} GB`
                  : "--"}
              </span>
            </div>
            <p className="kova-tabular mt-1 text-[22px] font-semibold tracking-[-0.025em] text-[#F3F5F9]">
              {snapshot ? formatPercent(snapshot.ram.usagePercent) : "--%"}
            </p>
            <div className="mt-2">
              <SparklineChart
                values={ramSeries}
                max={100}
                strokeColor="#A1A8B8"
                height={32}
                ariaLabel="Grafik penggunaan RAM"
              />
            </div>
          </div>

          {/* Battery & Network */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 transition-colors hover:border-white/[0.14]">
            <div>
              <div className="flex items-center justify-between text-[#8E96A8]">
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  <BatteryIcon
                    size={14}
                    charging={snapshot?.battery?.status === "charging"}
                  />
                  Baterai & Daya
                </span>
                {snapshot?.battery && (
                  <span
                    className={`kova-tabular text-[12px] font-medium ${
                      snapshot.battery.status === "charging"
                        ? "text-[#34D399]"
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
              {snapshot?.battery ? (
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="kova-tabular text-[22px] font-semibold tracking-[-0.025em] text-[#F3F5F9]">
                    {snapshot.battery.percent}%
                  </span>
                  <span className="text-[11.5px] text-[#7B8498]">
                    {formatBatteryStatusLabel(snapshot.battery.status)}
                  </span>
                </div>
              ) : (
                <p className="mt-1.5 text-[14px] font-medium text-[#A1A8B8]">
                  Daya AC (Tanpa Baterai)
                </p>
              )}
            </div>

            <div className="mt-3 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="flex items-center gap-1.5 text-[#8E96A8]">
                  <NetworkIcon size={13} /> Jaringan
                </span>
                <div className="kova-tabular flex items-center gap-2.5 font-medium">
                  <span className="text-[#38BDF8]">
                    ↓{" "}
                    {snapshot
                      ? formatNetworkSpeed(snapshot.network.downloadBytesPerSec)
                      : "0 KB/s"}
                  </span>
                  <span className="text-[#A78BFA]">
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
                  strokeColor="#38BDF8"
                  height={22}
                  ariaLabel="Grafik kecepatan unduh jaringan"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Now Playing Real GSMTC Status Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-[12.5px] font-semibold text-[#F3F5F9]">
                Media Aktif (GSMTC)
              </h2>
              {media && (
                <span className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10.5px] text-[#A1A8B8]">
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
                    className="h-[84px] w-[84px] rounded-2xl object-cover ring-1 ring-white/12"
                  />
                ) : (
                  <div className="flex h-[84px] w-[84px] items-center justify-center rounded-2xl bg-white/[0.05] text-[#7B8498] ring-1 ring-white/10">
                    <MusicNoteIcon size={28} />
                  </div>
                )}
                <p className="mt-3 line-clamp-2 text-[13.5px] font-semibold text-[#F3F5F9]">
                  {media.title}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-[#8E96A8]">
                  {media.artist || media.album || "Sedang diputar"}
                </p>
              </div>
            ) : (
              <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-4 py-7 text-center">
                <MusicNoteIcon size={22} className="text-[#6E778B]" />
                <p className="mt-2.5 text-[12.5px] font-medium text-[#C4CBD9]">
                  Belum ada media diputar
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#7B8498]">
                  Putar musik atau video di Chrome, Edge, Firefox, atau Spotify
                  untuk memicu overlay otomatis.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              aria-label="Lagu sebelumnya"
              disabled={!media?.canPrev}
              onClick={() => onMediaControl("prev")}
              className="kova-pressable flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#D6DCE8] hover:bg-white/[0.09] disabled:opacity-35"
            >
              <PrevTrackIcon size={15} />
            </button>
            <button
              type="button"
              aria-label={
                media?.status === "playing" ? "Jeda media" : "Putar media"
              }
              disabled={!media?.canPlayPause}
              onClick={() => onMediaControl("play_pause")}
              className="kova-pressable flex h-9 w-11 items-center justify-center rounded-xl bg-[#E5EAF3] text-[#0A0C10] hover:bg-white disabled:opacity-35"
            >
              {media?.status === "playing" ? (
                <PauseIcon size={15} />
              ) : (
                <PlayIcon size={15} />
              )}
            </button>
            <button
              type="button"
              aria-label="Lagu berikutnya"
              disabled={!media?.canNext}
              onClick={() => onMediaControl("next")}
              className="kova-pressable flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-[#D6DCE8] hover:bg-white/[0.09] disabled:opacity-35"
            >
              <NextTrackIcon size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
