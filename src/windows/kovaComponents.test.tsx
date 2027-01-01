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
  STATE_DIMENSIONS,
} from "@/windows/notch/ConcaveNotchShell";

const sampleMedia: MediaState = {
  ...FAKE_PLAYLIST[0]!,
  updatedAtMs: Date.now(),
};

describe("ConcaveNotchShell", () => {
  it("generates a single unified seam-free SVG path and uses enlarged dimensions", () => {
    const fillD = buildUnifiedNotchFillPath(168, 30, 14, 13);
    const strokeD = buildUnifiedNotchStrokePath(168, 30, 14, 13);
    expect(fillD.startsWith("M 0 0")).toBe(true);
    expect(fillD.endsWith("Z")).toBe(true);
    expect(strokeD.endsWith("Z")).toBe(false);
    expect(STATE_DIMENSIONS.idle.width).toBeGreaterThanOrEqual(160);
    expect(STATE_DIMENSIONS.compact.width).toBeGreaterThanOrEqual(300);
    expect(STATE_DIMENSIONS.expanded.width).toBeGreaterThanOrEqual(410);
  });

  it("renders a clean idle silhouette with no inner bar/line and hides on fullscreen", () => {
    const { container, rerender } = render(
      <ConcaveNotchShell
        config={{ ...DEFAULT_CONFIG.notch, enabled: true }}
        media={null}
        onMediaControl={vi.fn()}
      />
    );
    expect(
      screen.getByTestId("notch-stage").getAttribute("data-visual-state")
    ).toBe("idle");
    // No media layer and no horizontal idle line inside idle state
    expect(screen.queryByTestId("notch-media-persistent")).toBeNull();
    expect(container.querySelectorAll("span").length).toBe(0);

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

  it("keeps artwork, title, and equalizer continuously mounted (zero blink) across compact <-> expanded transitions and causes zero re-renders on pointermove", () => {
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

      const artworkNodeBefore = screen.getByTestId("notch-media-artwork");
      const titleNodeBefore = screen.getByTestId("notch-media-title");
      const eqNodeBefore = screen.getByTestId("notch-media-eq");

      fireEvent.pointerEnter(shell);
      act(() => {
        vi.advanceTimersByTime(100);
      });
      expect(stage.getAttribute("data-visual-state")).toBe("expanded");

      // Exact same DOM node references prove zero unmounting/blinking during morph
      expect(screen.getByTestId("notch-media-artwork")).toBe(artworkNodeBefore);
      expect(screen.getByTestId("notch-media-title")).toBe(titleNodeBefore);
      expect(screen.getByTestId("notch-media-eq")).toBe(eqNodeBefore);

      const rendersBeforeMove = Number(stage.getAttribute("data-render-count"));
      for (let i = 0; i < 15; i += 1) {
        fireEvent.pointerMove(shell, { clientX: 50 + i * 12, clientY: 40 });
      }
      const rendersAfterMove = Number(stage.getAttribute("data-render-count"));
      expect(rendersAfterMove).toBe(rendersBeforeMove);

      fireEvent.click(screen.getByTestId("notch-play-pause"));
      expect(onControl).toHaveBeenCalledWith("play_pause");

      // Collapse back to compact: elements remain the exact same mounted nodes
      fireEvent.pointerLeave(shell);
      act(() => {
        vi.advanceTimersByTime(260);
      });
      expect(stage.getAttribute("data-visual-state")).toBe("compact");
      expect(screen.getByTestId("notch-media-artwork")).toBe(artworkNodeBefore);
      expect(screen.getByTestId("notch-media-title")).toBe(titleNodeBefore);
      expect(screen.getByTestId("notch-media-eq")).toBe(eqNodeBefore);
    } finally {
      vi.useRealTimers();
    }
  });

  it("renders optical water-droplet Liquid Glass layers when surfaceStyle is liquidGlass", () => {
    render(
      <ConcaveNotchShell
        config={{
          ...DEFAULT_CONFIG.notch,
          enabled: true,
          surfaceStyle: "liquidGlass",
        }}
        media={sampleMedia}
        onMediaControl={vi.fn()}
      />
    );
    expect(
      screen.getByTestId("notch-stage").getAttribute("data-surface-style")
    ).toBe("liquidGlass");
    expect(screen.getByTestId("notch-liquid-glass-fx")).toBeTruthy();
  });
});

describe("TelemetryCardView", () => {
  it("renders with zero outer drop shadow, supports Dark/Light & Liquid Glass, EN/ID, and handles all edge states", () => {
    const normalSnap = buildFakeTelemetrySnapshot("normal", 1);
    const { rerender } = render(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={normalSnap}
        language="en"
        theme="dark"
      />
    );
    const card = screen.getByTestId("kova-flyout-card");
    expect(card.className).toContain("shadow-none");
    expect(card.className).not.toContain("shadow-[");
    expect(screen.getByTestId("flyout-tile-cpu")).toBeTruthy();
    expect(screen.getByText("Battery")).toBeTruthy();
    expect(screen.getByText("Network")).toBeTruthy();
    expect(screen.queryByText("AMD Radeon(TM) Graphics")).toBeNull();
    expect(screen.queryByText("1s")).toBeNull();

    // Light + Liquid Glass mode
    rerender(
      <TelemetryCardView
        config={{ ...DEFAULT_CONFIG.telemetry, surfaceStyle: "liquidGlass" }}
        snapshot={normalSnap}
        language="en"
        theme="light"
      />
    );
    expect(screen.getByTestId("kova-flyout-card").getAttribute("data-theme")).toBe(
      "light"
    );
    expect(
      screen.getByTestId("kova-flyout-card").getAttribute("data-surface-style")
    ).toBe("liquidGlass");
    expect(screen.getByTestId("flyout-liquid-glass-sheen")).toBeTruthy();

    // Switch to Indonesian
    rerender(
      <TelemetryCardView
        config={DEFAULT_CONFIG.telemetry}
        snapshot={normalSnap}
        language="id"
        theme="dark"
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
