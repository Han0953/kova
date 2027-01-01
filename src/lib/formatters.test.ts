import { describe, expect, it } from "vitest";
import {
  clampRgbToSubtleAmbient,
  formatDuration,
  formatNetworkSpeed,
  formatTemp,
  formatWatts,
  interpolateMediaPosition,
} from "@/lib/formatters";
import type { MediaState } from "@/types/kova";

describe("formatters", () => {
  it("formats temperatures across Celsius, Fahrenheit, and unavailable null", () => {
    expect(formatTemp(58.4, "C")).toBe("58°C");
    expect(formatTemp(58, "F")).toBe("136°F");
    expect(formatTemp(null, "C")).toBe("--°C");
    expect(formatTemp(null, "F")).toBe("--°F");
  });

  it("formats battery watts cleanly with charging/discharging signs", () => {
    expect(formatWatts(11.4, "discharging")).toBe("-11.4 W");
    expect(formatWatts(42.6, "charging")).toBe("+42.6 W");
    expect(formatWatts(0, "full")).toBe("0.0 W");
    expect(formatWatts(null, "discharging")).toBe("-- W");
  });

  it("formats network speeds cleanly from 0 KB/s to MB/s", () => {
    expect(formatNetworkSpeed(0)).toBe("0 KB/s");
    expect(formatNetworkSpeed(340 * 1024)).toBe("340 KB/s");
    expect(formatNetworkSpeed(2.45 * 1024 * 1024)).toBe("2.5 MB/s");
    expect(formatNetworkSpeed(-100)).toBe("0 KB/s");
  });

  it("formats durations including hours", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(78)).toBe("1:18");
    expect(formatDuration(3852)).toBe("1:04:12");
  });

  it("interpolates media position when playing, freezes when paused, and clamps at duration", () => {
    const base: MediaState = {
      title: "Track",
      artist: "Artist",
      album: "",
      sourceApp: "Chrome",
      status: "playing",
      positionSecs: 100,
      durationSecs: 120,
      updatedAtMs: 1_000_000,
      thumbnailDataUrl: null,
      canPlayPause: true,
      canNext: true,
      canPrev: true,
    };

    expect(interpolateMediaPosition(base, 1_005_000)).toBeCloseTo(105, 3);
    expect(interpolateMediaPosition(base, 1_050_000)).toBe(120);
    expect(
      interpolateMediaPosition({ ...base, status: "paused" }, 1_010_000)
    ).toBe(100);
  });

  it("softens harsh neon RGB into subtle ambient light tint", () => {
    const rgb = clampRgbToSubtleAmbient(255, 0, 255);
    const parts = rgb.split(",").map((p) => Number(p.trim()));
    expect(parts).toHaveLength(3);
    // Green channel must be pulled up so extreme magenta neon is desaturated.
    expect(parts[1]!).toBeGreaterThan(50);
  });
});
