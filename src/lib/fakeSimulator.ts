import {
  DEFAULT_CONFIG,
  type FakeMediaScenario,
  type FakeTelemetryScenario,
  type KovaConfig,
  type MediaAction,
  type MediaState,
  type MonitorInfo,
  type PartialKovaConfig,
  type TelemetrySnapshot,
} from "@/types/kova";

function makeAlbumSvg(
  bgA: string,
  bgB: string,
  ring: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgA}"/>
        <stop offset="100%" stop-color="${bgB}"/>
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="22" fill="url(#g)"/>
    <circle cx="80" cy="80" r="46" fill="none" stroke="${ring}" stroke-width="2" opacity="0.55"/>
    <circle cx="80" cy="80" r="24" fill="${accent}" opacity="0.22"/>
    <circle cx="80" cy="80" r="7" fill="${accent}" opacity="0.9"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const FAKE_PLAYLIST: Omit<MediaState, "updatedAtMs">[] = [
  {
    title: "Midnight Telemetry (Lo-Fi Study Session)",
    artist: "Nujabes & Uyama Hiroto",
    album: "Modal Resonance",
    sourceApp: "Chrome",
    status: "playing",
    positionSecs: 78,
    durationSecs: 226,
    thumbnailDataUrl: makeAlbumSvg("#2A1F1A", "#121015", "#D9A066", "#E7B98A"),
    canPlayPause: true,
    canNext: true,
    canPrev: true,
  },
  {
    title: "Clear Horizon (Acoustic Sessions)",
    artist: "Koresma",
    album: "Northern Drift",
    sourceApp: "Spotify",
    status: "playing",
    positionSecs: 42,
    durationSecs: 198,
    thumbnailDataUrl: makeAlbumSvg("#17262E", "#0C1117", "#6FB1C8", "#9BD3E6"),
    canPlayPause: true,
    canNext: true,
    canPrev: true,
  },
  {
    title: "Rain on Anodized Glass",
    artist: "Rival Consoles",
    album: "Nocturne Tape",
    sourceApp: "Edge",
    status: "playing",
    positionSecs: 112,
    durationSecs: 264,
    thumbnailDataUrl: makeAlbumSvg("#1E2421", "#0D1012", "#68B999", "#8CE0BF"),
    canPlayPause: true,
    canNext: true,
    canPrev: true,
  },
];

export const FAKE_MONITORS: MonitorInfo[] = [
  {
    id: "primary",
    name: "DISPLAY1 (Utama)",
    width: 1920,
    height: 1080,
    scaleFactor: 1.25,
    isPrimary: true,
  },
  {
    id: "monitor-1",
    name: "DISPLAY2",
    width: 2560,
    height: 1440,
    scaleFactor: 1.0,
    isPrimary: false,
  },
];

export function buildFakeTelemetrySnapshot(
  scenario: FakeTelemetryScenario,
  tick: number
): TelemetrySnapshot {
  const wave = Math.sin(tick * 0.7);
  const wave2 = Math.cos(tick * 0.55);

  switch (scenario) {
    case "heavyLoad":
      return {
        timestampMs: Date.now(),
        cpu: {
          usagePercent: Number((86 + wave * 6).toFixed(1)),
          tempCelsius: Number((85 + wave2 * 2).toFixed(1)),
        },
        gpu: {
          usagePercent: Number((91 + wave2 * 4).toFixed(1)),
          tempCelsius: Number((83 + wave * 2).toFixed(1)),
          name: "AMD Radeon(TM) Graphics",
        },
        ram: {
          usagePercent: 84.5,
          usedGb: 13.5,
          totalGb: 16.0,
        },
        battery: {
          percent: 38,
          watts: Number((28.4 + wave * 1.4).toFixed(1)),
          voltageV: 11.4,
          status: "discharging",
        },
        network: {
          downloadBytesPerSec: 18_400_000 + wave * 2_200_000,
          uploadBytesPerSec: 2_600_000 + wave2 * 400_000,
        },
        diagnostics: {
          gpuUsageSource: "Simulasi (Heavy Load)",
          gpuTempSource: "Simulasi AMD ADL",
          cpuTempSource: "Simulasi Thermal",
          batteryWattSource: "Simulasi WMI BatteryStatus",
        },
      };

    case "charging":
      return {
        timestampMs: Date.now(),
        cpu: {
          usagePercent: Number((29 + wave * 5).toFixed(1)),
          tempCelsius: Number((54 + wave2 * 1.5).toFixed(1)),
        },
        gpu: {
          usagePercent: Number((14 + wave2 * 3).toFixed(1)),
          tempCelsius: Number((48 + wave * 1.2).toFixed(1)),
          name: "AMD Radeon(TM) Graphics",
        },
        ram: {
          usagePercent: 56.2,
          usedGb: 9.0,
          totalGb: 16.0,
        },
        battery: {
          percent: 72,
          watts: Number((42.6 + wave * 0.9).toFixed(1)),
          voltageV: 12.6,
          status: "charging",
        },
        network: {
          downloadBytesPerSec: 3_200_000 + wave * 650_000,
          uploadBytesPerSec: 420_000 + wave2 * 90_000,
        },
        diagnostics: {
          gpuUsageSource: "Simulasi Windows PDH",
          gpuTempSource: "Simulasi AMD ADL",
          cpuTempSource: "Simulasi Thermal",
          batteryWattSource: "Simulasi WMI (Charging)",
        },
      };

    case "desktopNoBattery":
      return {
        timestampMs: Date.now(),
        cpu: {
          usagePercent: Number((34 + wave * 6).toFixed(1)),
          tempCelsius: Number((61 + wave2 * 2).toFixed(1)),
        },
        gpu: {
          usagePercent: Number((22 + wave2 * 5).toFixed(1)),
          tempCelsius: Number((52 + wave * 1.5).toFixed(1)),
          name: "NVIDIA GeForce RTX 4070",
        },
        ram: {
          usagePercent: 48.0,
          usedGb: 15.4,
          totalGb: 32.0,
        },
        battery: null,
        network: {
          downloadBytesPerSec: 5_800_000 + wave * 900_000,
          uploadBytesPerSec: 1_100_000 + wave2 * 180_000,
        },
        diagnostics: {
          gpuUsageSource: "Simulasi Windows PDH",
          gpuTempSource: "Simulasi NVML",
          cpuTempSource: "Simulasi LHM WMI",
          batteryWattSource: "Tidak ada baterai (PC Desktop)",
        },
      };

    case "sensorUnavailable":
      return {
        timestampMs: Date.now(),
        cpu: {
          usagePercent: Number((21 + wave * 4).toFixed(1)),
          tempCelsius: null,
        },
        gpu: {
          usagePercent: Number((9 + wave2 * 3).toFixed(1)),
          tempCelsius: null,
          name: "AMD Radeon(TM) Graphics",
        },
        ram: {
          usagePercent: 60.4,
          usedGb: 9.7,
          totalGb: 16.0,
        },
        battery: {
          percent: 99,
          watts: 0.0,
          voltageV: 12.6,
          status: "full",
        },
        network: {
          downloadBytesPerSec: 145_000 + Math.abs(wave) * 80_000,
          uploadBytesPerSec: 28_000 + Math.abs(wave2) * 14_000,
        },
        diagnostics: {
          gpuUsageSource: "Windows PDH (GPU Engine)",
          gpuTempSource: "Fallback (tidak diekspos driver)",
          cpuTempSource: "Tidak diekspos tanpa Admin / LHM",
          batteryWattSource: "Win32 Power + WMI BatteryStatus",
        },
      };

    case "normal":
    default:
      return {
        timestampMs: Date.now(),
        cpu: {
          usagePercent: Number((24 + wave * 6).toFixed(1)),
          tempCelsius: Number((58 + wave2 * 2).toFixed(1)),
        },
        gpu: {
          usagePercent: Number((12 + wave2 * 4).toFixed(1)),
          tempCelsius: Number((49 + wave * 1.5).toFixed(1)),
          name: "AMD Radeon(TM) Graphics",
        },
        ram: {
          usagePercent: 61.8,
          usedGb: 9.9,
          totalGb: 16.0,
        },
        battery: {
          percent: 84,
          watts: Number((11.4 + wave * 0.8).toFixed(1)),
          voltageV: 12.2,
          status: "discharging",
        },
        network: {
          downloadBytesPerSec: 2_450_000 + wave * 480_000,
          uploadBytesPerSec: 340_000 + wave2 * 75_000,
        },
        diagnostics: {
          gpuUsageSource: "Windows PDH (GPU Engine)",
          gpuTempSource: "AMD ADL Native (atiadlxx.dll)",
          cpuTempSource: "Simulasi Thermal",
          batteryWattSource: "Win32 Power + WMI BatteryStatus",
        },
      };
  }
}

type Listener<T> = (payload: T) => void;

export class FakeKovaSimulator {
  private config: KovaConfig;
  private trackIndex = 0;
  private mediaScenario: FakeMediaScenario = "playing";
  private telemetryScenario: FakeTelemetryScenario = "normal";
  private media: MediaState | null;
  private telemetry: TelemetrySnapshot;
  private tick = 0;
  private isFullscreen = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  private configListeners = new Set<Listener<KovaConfig>>();
  private mediaListeners = new Set<Listener<MediaState | null>>();
  private telemetryListeners = new Set<Listener<TelemetrySnapshot>>();
  private fullscreenListeners = new Set<Listener<{ isFullscreen: boolean }>>();
  private navListeners = new Set<Listener<string>>();
  private flyoutDismissCount = 0;
  private quitCount = 0;

  constructor() {
    this.config = structuredClone(DEFAULT_CONFIG);
    // In standalone simulator mode (?sim=1), enable notch & tray if requested via query params.
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    if (params.get("window") === "notch") {
      this.config.notch.enabled = true;
    }
    if (params.get("media") === "idle") {
      this.mediaScenario = "idle";
    }
    const telParam = params.get("telemetry") as FakeTelemetryScenario | null;
    if (telParam) {
      this.telemetryScenario = telParam;
    }
    const themeParam = params.get("theme");
    if (themeParam === "light" || themeParam === "dark") {
      this.config.system.theme = themeParam;
    }
    const notchStyleParam = params.get("notchStyle");
    if (notchStyleParam === "liquidGlass" || notchStyleParam === "obsidian") {
      this.config.notch.surfaceStyle = notchStyleParam;
    }
    const flyoutStyleParam = params.get("flyoutStyle");
    if (flyoutStyleParam === "liquidGlass" || flyoutStyleParam === "solid") {
      this.config.telemetry.surfaceStyle = flyoutStyleParam;
    }
    const langParam = params.get("lang");
    if (langParam === "en" || langParam === "id") {
      this.config.system.language = langParam;
    }

    this.media = this.buildMediaFromScenario(this.mediaScenario);
    this.telemetry = buildFakeTelemetrySnapshot(this.telemetryScenario, 0);
    this.startLoop();
  }

  private buildMediaFromScenario(scenario: FakeMediaScenario): MediaState | null {
    if (scenario === "idle") {
      return null;
    }
    const base = FAKE_PLAYLIST[this.trackIndex % FAKE_PLAYLIST.length]!;
    return {
      ...base,
      status: scenario === "paused" ? "paused" : "playing",
      updatedAtMs: Date.now(),
    };
  }

  private startLoop() {
    if (this.intervalId) clearInterval(this.intervalId);
    this.intervalId = setInterval(() => {
      this.tick += 1;
      this.telemetry = buildFakeTelemetrySnapshot(
        this.telemetryScenario,
        this.tick
      );
      this.telemetryListeners.forEach((fn) => fn(this.telemetry));
    }, this.config.telemetry.pollingIntervalMs);
  }

  getConfig(): KovaConfig {
    return structuredClone(this.config);
  }

  updateConfig(partial: PartialKovaConfig): KovaConfig {
    const prevInterval = this.config.telemetry.pollingIntervalMs;
    this.config = {
      notch: { ...this.config.notch, ...(partial.notch ?? {}) },
      telemetry: {
        ...this.config.telemetry,
        ...(partial.telemetry ?? {}),
        visibleMetrics: {
          ...this.config.telemetry.visibleMetrics,
          ...(partial.telemetry?.visibleMetrics ?? {}),
        },
      },
      system: { ...this.config.system, ...(partial.system ?? {}) },
    };
    if (this.config.telemetry.pollingIntervalMs !== prevInterval) {
      this.startLoop();
    }
    const snap = this.getConfig();
    this.configListeners.forEach((fn) => fn(snap));
    return snap;
  }

  resetConfig(): KovaConfig {
    this.config = structuredClone(DEFAULT_CONFIG);
    this.startLoop();
    const snap = this.getConfig();
    this.configListeners.forEach((fn) => fn(snap));
    return snap;
  }

  getMediaState(): MediaState | null {
    return this.media ? { ...this.media } : null;
  }

  setMediaScenario(scenario: FakeMediaScenario) {
    this.mediaScenario = scenario;
    this.media = this.buildMediaFromScenario(scenario);
    this.mediaListeners.forEach((fn) => fn(this.getMediaState()));
  }

  setTelemetryScenario(scenario: FakeTelemetryScenario) {
    this.telemetryScenario = scenario;
    this.telemetry = buildFakeTelemetrySnapshot(scenario, this.tick);
    this.telemetryListeners.forEach((fn) => fn(this.telemetry));
  }

  setFullscreen(fullscreen: boolean) {
    this.isFullscreen = fullscreen;
    this.fullscreenListeners.forEach((fn) => fn({ isFullscreen: this.isFullscreen }));
  }

  mediaControl(action: MediaAction) {
    if (!this.media) return;
    if (action === "play_pause") {
      const now = Date.now();
      const elapsed =
        this.media.status === "playing"
          ? (now - this.media.updatedAtMs) / 1000
          : 0;
      const nextStatus = this.media.status === "playing" ? "paused" : "playing";
      this.media = {
        ...this.media,
        status: nextStatus,
        positionSecs: Math.min(
          this.media.durationSecs,
          this.media.positionSecs + elapsed
        ),
        updatedAtMs: now,
      };
    } else if (action === "next") {
      this.trackIndex = (this.trackIndex + 1) % FAKE_PLAYLIST.length;
      this.media = this.buildMediaFromScenario("playing");
    } else if (action === "prev") {
      this.trackIndex =
        (this.trackIndex - 1 + FAKE_PLAYLIST.length) % FAKE_PLAYLIST.length;
      this.media = this.buildMediaFromScenario("playing");
    }
    this.mediaListeners.forEach((fn) => fn(this.getMediaState()));
  }

  getTelemetrySnapshot(): TelemetrySnapshot {
    return this.telemetry;
  }

  dismissFlyout() {
    this.flyoutDismissCount += 1;
  }

  quitApp() {
    this.quitCount += 1;
  }

  getCounters() {
    return {
      flyoutDismissCount: this.flyoutDismissCount,
      quitCount: this.quitCount,
    };
  }

  onConfig(fn: Listener<KovaConfig>) {
    this.configListeners.add(fn);
    return () => {
      this.configListeners.delete(fn);
    };
  }

  onMedia(fn: Listener<MediaState | null>) {
    this.mediaListeners.add(fn);
    return () => {
      this.mediaListeners.delete(fn);
    };
  }

  onTelemetry(fn: Listener<TelemetrySnapshot>) {
    this.telemetryListeners.add(fn);
    return () => {
      this.telemetryListeners.delete(fn);
    };
  }

  onFullscreen(fn: Listener<{ isFullscreen: boolean }>) {
    this.fullscreenListeners.add(fn);
    return () => {
      this.fullscreenListeners.delete(fn);
    };
  }

  onNavigateTab(fn: Listener<string>) {
    this.navListeners.add(fn);
    return () => {
      this.navListeners.delete(fn);
    };
  }

  navigateTab(tab: string) {
    this.navListeners.forEach((fn) => fn(tab));
  }
}

let singletonSim: FakeKovaSimulator | null = null;

export function getFakeSimulator(): FakeKovaSimulator {
  if (!singletonSim) {
    singletonSim = new FakeKovaSimulator();
    if (typeof window !== "undefined") {
      (window as unknown as Record<string, unknown>).__KOVA_SIM__ = singletonSim;
    }
  }
  return singletonSim;
}
