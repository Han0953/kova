import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  buildFakeTelemetrySnapshot,
  FAKE_PLAYLIST,
} from "@/lib/fakeSimulator";
import { DEFAULT_CONFIG, type MediaState } from "@/types/kova";
import { TelemetryCardView } from "@/windows/flyout/TelemetryCardView";
import { ConcaveNotchShell } from "@/windows/notch/ConcaveNotchShell";

const sampleMedia: MediaState = {
  ...FAKE_PLAYLIST[0]!,
  updatedAtMs: Date.now(),
};

describe("ConcaveNotchShell", () => {
  it("renders idle state when no media is active and hides on fullscreen", () => {
    const { rerender } = render(
      <ConcaveNotchShell
        config={{ ...DEFAULT_CONFIG.notch, enabled: true }}
        media={null}
        onMediaControl={vi.fn()}
      />
    );
    expect(screen.getByTestId("notch-stage").getAttribute("data-visual-state")).toBe(
      "idle"
    );

    rerender(
      <ConcaveNotchShell
        config={{ ...DEFAULT_CONFIG.notch, enabled: true, autoHideFullscreen: true }}
        media={sampleMedia}
        isFullscreen
        onMediaControl={vi.fn()}
      />
    );
    expect(screen.getByTestId("notch-stage").getAttribute("data-visual-state")).toBe(
      "hidden"
    );
  });

  it("morphs from compact to expanded on hover, dispatches playback controls, and causes zero re-renders on pointermove", () => {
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
    expect(stage.getAttribute("data-visual-state")).toBe("expanded");

    const rendersBeforeMove = Number(stage.getAttribute("data-render-count"));
    for (let i = 0; i < 15; i += 1) {
      fireEvent.pointerMove(shell, { clientX: 50 + i * 12, clientY: 40 });
    }
    const rendersAfterMove = Number(stage.getAttribute("data-render-count"));
    expect(rendersAfterMove).toBe(rendersBeforeMove);

    fireEvent.click(screen.getByTestId("notch-play-pause"));
    expect(onControl).toHaveBeenCalledWith("play_pause");
  });
});

describe("TelemetryCardView", () => {
  it("renders selected metrics, desktop AC fallback, unavailable temps, loading, and empty state", () => {
    const normalSnap = buildFakeTelemetrySnapshot("normal", 1);
    const { rerender } = render(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={normalSnap}
      />
    );
    expect(screen.getByTestId("flyout-tile-cpu")).toBeTruthy();
    expect(screen.getByTestId("flyout-tile-gpu")).toBeTruthy();
    expect(screen.getByTestId("flyout-tile-battery")).toBeTruthy();
    expect(screen.getByTestId("flyout-tile-network")).toBeTruthy();

    // Desktop PC without battery
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={buildFakeTelemetrySnapshot("desktopNoBattery", 1)}
      />
    );
    expect(screen.getByText("Daya AC")).toBeTruthy();

    // Unavailable temperature sensor fallback
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={buildFakeTelemetrySnapshot("sensorUnavailable", 1)}
      />
    );
    expect(screen.getAllByText("--°C").length).toBeGreaterThanOrEqual(2);

    // Loading state
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={null}
      />
    );
    expect(screen.getByTestId("flyout-loading-state")).toBeTruthy();

    // Empty state when user disables all metrics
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
      />
    );
    expect(screen.getByTestId("flyout-empty-state")).toBeTruthy();
  });
});
