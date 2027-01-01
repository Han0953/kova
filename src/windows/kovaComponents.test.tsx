import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  buildFakeTelemetrySnapshot,
  FAKE_PLAYLIST,
} from "@/lib/fakeSimulator";
import { DEFAULT_CONFIG, type MediaState } from "@/types/kova";
import { TelemetryCardView } from "@/windows/flyout/TelemetryCardView";
import {
  buildUnifiedNotchFillPath,
  buildUnifiedNotchStrokePath,
  ConcaveNotchShell,
} from "@/windows/notch/ConcaveNotchShell";

const sampleMedia: MediaState = {
  ...FAKE_PLAYLIST[0]!,
  updatedAtMs: Date.now(),
};

describe("ConcaveNotchShell", () => {
  it("generates a single unified seam-free SVG path for fill and outer stroke", () => {
    const fillD = buildUnifiedNotchFillPath(136, 24, 12, 12);
    const strokeD = buildUnifiedNotchStrokePath(136, 24, 12, 12);
    expect(fillD.startsWith("M 0 0")).toBe(true);
    expect(fillD.endsWith("Z")).toBe(true);
    expect(strokeD.endsWith("Z")).toBe(false);
  });

  it("renders idle state when no media is active and hides on fullscreen", () => {
    const { rerender } = render(
      <ConcaveNotchShell
        config={{ ...DEFAULT_CONFIG.notch, enabled: true }}
        media={null}
        onMediaControl={vi.fn()}
      />
    );
    expect(
      screen.getByTestId("notch-stage").getAttribute("data-visual-state")
    ).toBe("idle");

    rerender(
      <ConcaveNotchShell
        config={{
          ...DEFAULT_CONFIG.notch,
          enabled: true,
          autoHideFullscreen: true,
        }}
        media={sampleMedia}
        isFullscreen
        onMediaControl={vi.fn()}
      />
    );
    expect(
      screen.getByTestId("notch-stage").getAttribute("data-visual-state")
    ).toBe("hidden");
  });

  it("morphs smoothly from compact to expanded on hover, dispatches playback controls, and causes zero re-renders on pointermove", () => {
    vi.useFakeTimers();
    try {
      const onControl = vi.fn();
      render(
        <ConcaveNotchShell
          config={{ ...DEFAULT_CONFIG.notch, enabled: true }}
          media={sampleMedia}
          onMediaControl={onControl}
        />
      );

      const stage = screen.getByTestId("notch-stage");
      const shell = screen.getByTestId("kova-notch-shell");
      expect(stage.getAttribute("data-visual-state")).toBe("compact");

      fireEvent.pointerEnter(shell);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(stage.getAttribute("data-visual-state")).toBe("expanded");

      const rendersBeforeMove = Number(stage.getAttribute("data-render-count"));
      for (let i = 0; i < 15; i += 1) {
        fireEvent.pointerMove(shell, { clientX: 50 + i * 12, clientY: 40 });
      }
      const rendersAfterMove = Number(stage.getAttribute("data-render-count"));
      expect(rendersAfterMove).toBe(rendersBeforeMove);

      fireEvent.click(screen.getByTestId("notch-play-pause"));
      expect(onControl).toHaveBeenCalledWith("play_pause");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("TelemetryCardView", () => {
  it("defaults to English, removes GPU/1s footer clutter, supports Indonesian, and handles all edge states", () => {
    const normalSnap = buildFakeTelemetrySnapshot("normal", 1);
    const { rerender } = render(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={normalSnap}
        language="en"
      />
    );
    expect(screen.getByTestId("flyout-tile-cpu")).toBeTruthy();
    expect(screen.getByText("Battery")).toBeTruthy();
    expect(screen.getByText("Network")).toBeTruthy();
    // Verify removed GPU name & 1s footer clutter do NOT appear
    expect(screen.queryByText("AMD Radeon(TM) Graphics")).toBeNull();
    expect(screen.queryByText("1s")).toBeNull();

    // Switch to Indonesian
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={normalSnap}
        language="id"
      />
    );
    expect(screen.getByText("Baterai")).toBeTruthy();
    expect(screen.getByText("Jaringan")).toBeTruthy();

    // Desktop PC without battery (EN)
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={buildFakeTelemetrySnapshot("desktopNoBattery", 1)}
        language="en"
      />
    );
    expect(screen.getByText("AC Power")).toBeTruthy();

    // Unavailable temperature sensor fallback
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={buildFakeTelemetrySnapshot("sensorUnavailable", 1)}
        language="en"
      />
    );
    expect(screen.getAllByText("--°C").length).toBeGreaterThanOrEqual(2);

    // Loading state
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={null}
        language="en"
      />
    );
    expect(screen.getByTestId("flyout-loading-state")).toBeTruthy();

    // Empty state
    rerender(
      <TelemetryCardView
        config={{
          ...DEFAULT_CONFIG.telemetry,
          visibleMetrics: {
            cpuUsage: false,
            cpuTemp: false,
            gpuUsage: false,
            gpuTemp: false,
            ramUsage: false,
            battery: false,
            network: false,
          },
        }}
        snapshot={normalSnap}
        language="en"
      />
    );
    expect(screen.getByTestId("flyout-empty-state")).toBeTruthy();
  });
});
