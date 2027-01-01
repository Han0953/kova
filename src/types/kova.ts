export type GlowMode = "adaptive" | "neutral" | "accent";
export type TempUnit = "C" | "F";
export type Language = "en" | "id";
export type AppTheme = "dark" | "light";
export type NotchSurfaceStyle = "obsidian" | "liquidGlass";
export type FlyoutSurfaceStyle = "solid" | "liquidGlass";
export type PlaybackStatus = "playing" | "paused" | "stopped";
export type MediaAction = "play_pause" | "next" | "prev";
export type BatteryStatusKind = "charging" | "discharging" | "full" | "pluggedIn";
export type DashboardTab = "overview" | "notch" | "telemetry" | "system";
export type WindowKind = "main" | "notch" | "flyout";

export interface NotchConfig {
  enabled: boolean;
  monitorId: string;
  offsetX: number;
  offsetY: number;
  scale: number;
  autoHideFullscreen: boolean;
  glowEnabled: boolean;
  glowMode: GlowMode;
  glowAccent: string;
  glowIntensity: number;
  showIdlePill: boolean;
  surfaceStyle: NotchSurfaceStyle;
}

export interface VisibleMetrics {
  cpuUsage: boolean;
  cpuTemp: boolean;
  gpuUsage: boolean;
  gpuTemp: boolean;
  ramUsage: boolean;
  battery: boolean;
  network: boolean;
}

export interface TelemetryConfig {
  trayEnabled: boolean;
  pollingIntervalMs: 1000 | 2000 | 3000;
  tempUnit: TempUnit;
  surfaceStyle: FlyoutSurfaceStyle;
  visibleMetrics: VisibleMetrics;
}

export interface SystemConfig {
  autoStart: boolean;
  startMinimized: boolean;
  language: Language;
  theme: AppTheme;
}

export interface KovaConfig {
  notch: NotchConfig;
  telemetry: TelemetryConfig;
  system: SystemConfig;
}

export interface PartialKovaConfig {
  notch?: Partial<NotchConfig>;
  telemetry?: Partial<Omit<TelemetryConfig, "visibleMetrics">> & {
    visibleMetrics?: Partial<VisibleMetrics>;
  };
  system?: Partial<SystemConfig>;
}

export interface MediaState {
  title: string;
  artist: string;
  album: string;
  sourceApp: string;
  status: PlaybackStatus;
  positionSecs: number;
  durationSecs: number;
  updatedAtMs: number;
  thumbnailDataUrl: string | null;
  canPlayPause: boolean;
  canNext: boolean;
  canPrev: boolean;
}

export interface CpuMetrics {
  usagePercent: number;
  tempCelsius: number | null;
}

export interface GpuMetrics {
  usagePercent: number | null;
  tempCelsius: number | null;
  name: string;
}

export interface RamMetrics {
  usagePercent: number;
  usedGb: number;
  totalGb: number;
}

export interface BatteryMetrics {
  percent: number;
  watts: number | null;
  voltageV: number | null;
  status: BatteryStatusKind;
}

export interface NetworkMetrics {
  downloadBytesPerSec: number;
  uploadBytesPerSec: number;
}

export interface SensorDiagnostics {
  gpuUsageSource: string;
  gpuTempSource: string;
  cpuTempSource: string;
  batteryWattSource: string;
}

export interface TelemetrySnapshot {
  timestampMs: number;
  cpu: CpuMetrics;
  gpu: GpuMetrics;
  ram: RamMetrics;
  battery: BatteryMetrics | null;
  network: NetworkMetrics;
  diagnostics: SensorDiagnostics;
}

export interface InteractiveRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MonitorInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  scaleFactor: number;
  isPrimary: boolean;
}

export type FakeMediaScenario = "idle" | "playing" | "paused";
export type FakeTelemetryScenario =
  | "normal"
  | "heavyLoad"
  | "charging"
  | "desktopNoBattery"
  | "sensorUnavailable";

export const DEFAULT_CONFIG: KovaConfig = {
  notch: {
    enabled: false,
    monitorId: "primary",
    offsetX: 0,
    offsetY: 0,
    scale: 1.0,
    autoHideFullscreen: true,
    glowEnabled: true,
    glowMode: "adaptive",
    glowAccent: "#CBD5E1",
    glowIntensity: 0.65,
    showIdlePill: true,
    surfaceStyle: "obsidian",
  },
  telemetry: {
    trayEnabled: false,
    pollingIntervalMs: 1000,
    tempUnit: "C",
    surfaceStyle: "solid",
    visibleMetrics: {
      cpuUsage: true,
      cpuTemp: true,
      gpuUsage: true,
      gpuTemp: true,
      ramUsage: true,
      battery: true,
      network: true,
    },
  },
  system: {
    autoStart: false,
    startMinimized: true,
    language: "en",
    theme: "dark",
  },
};
