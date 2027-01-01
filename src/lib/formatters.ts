import type { BatteryStatusKind, MediaState, TempUnit } from "@/types/kova";

export type MetricTone = "normal" | "warm" | "hot" | "muted";

export function formatTemp(celsius: number | null, unit: TempUnit): string {
  if (celsius === null || !Number.isFinite(celsius)) {
    return `--°${unit}`;
  }
  const value = unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
  return `${Math.round(value)}°${unit}`;
}

export function formatPercent(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "--%";
  }
  return `${Math.round(Math.max(0, Math.min(100, value)))}%`;
}

export function formatWatts(
  watts: number | null,
  status: BatteryStatusKind
): string {
  if (watts === null || !Number.isFinite(watts)) {
    return "-- W";
  }
  const abs = Math.abs(watts).toFixed(1);
  if (status === "charging" && watts > 0.05) {
    return `+${abs} W`;
  }
  if (status === "discharging" && watts > 0.05) {
    return `-${abs} W`;
  }
  return `${abs} W`;
}

export function formatBatteryStatusLabel(status: BatteryStatusKind): string {
  switch (status) {
    case "charging":
      return "Mengisi daya";
    case "discharging":
      return "Baterai";
    case "full":
      return "Penuh (AC)";
    case "pluggedIn":
      return "Terhubung AC";
  }
}

export function formatNetworkSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) {
    return "0 KB/s";
  }
  const kb = bytesPerSec / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB/s`;
  }
  const mb = kb / 1024;
  if (mb < 100) {
    return `${mb.toFixed(1)} MB/s`;
  }
  return `${Math.round(mb)} MB/s`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "0:00";
  }
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const secStr = secs.toString().padStart(2, "0");
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secStr}`;
  }
  return `${mins}:${secStr}`;
}

export function interpolateMediaPosition(
  media: MediaState | null,
  nowMs: number
): number {
  if (!media) {
    return 0;
  }
  if (media.status !== "playing") {
    return Math.max(
      0,
      media.durationSecs > 0
        ? Math.min(media.positionSecs, media.durationSecs)
        : media.positionSecs
    );
  }
  const elapsedSecs = Math.max(0, (nowMs - media.updatedAtMs) / 1000);
  const projected = media.positionSecs + elapsedSecs;
  if (media.durationSecs > 0) {
    return Math.max(0, Math.min(projected, media.durationSecs));
  }
  return Math.max(0, projected);
}

export function getLoadTone(percent: number | null): MetricTone {
  if (percent === null || !Number.isFinite(percent)) {
    return "muted";
  }
  if (percent >= 85) {
    return "hot";
  }
  if (percent >= 65) {
    return "warm";
  }
  return "normal";
}

export function getThermalTone(celsius: number | null): MetricTone {
  if (celsius === null || !Number.isFinite(celsius)) {
    return "muted";
  }
  if (celsius >= 82) {
    return "hot";
  }
  if (celsius >= 70) {
    return "warm";
  }
  return "normal";
}

export function hexToRgbTuple(hex: string): string {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return "203, 213, 225";
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

/**
 * Normalizes an arbitrary RGB triplet into a refined, saturation-capped light tint
 * suitable for Kova's subtle ambient rim light (prevents harsh neon/AI-slop glow).
 */
export function clampRgbToSubtleAmbient(
  r: number,
  g: number,
  b: number
): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, v));
  const cr = clampByte(r) / 255;
  const cg = clampByte(g) / 255;
  const cb = clampByte(b) / 255;

  const max = Math.max(cr, cg, cb);
  const min = Math.min(cr, cg, cb);
  const avg = (max + min) / 2;

  // Pull extreme saturation softly toward cool silver neutral.
  const desatFactor = 0.52;
  let nr = avg + (cr - avg) * desatFactor;
  let ng = avg + (cg - avg) * desatFactor;
  let nb = avg + (cb - avg) * desatFactor;

  // Lift very dark album colors so the thin rim reflection stays perceptible.
  const lum = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
  if (lum < 0.45) {
    const lift = (0.58 - lum) * 0.85;
    nr = Math.min(0.92, nr + lift);
    ng = Math.min(0.92, ng + lift);
    nb = Math.min(0.92, nb + lift);
  }

  return `${Math.round(nr * 255)}, ${Math.round(ng * 255)}, ${Math.round(nb * 255)}`;
}
