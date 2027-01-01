import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { FAKE_MONITORS, getFakeSimulator } from "@/lib/fakeSimulator";
import type {
  InteractiveRect,
  KovaConfig,
  MediaAction,
  MediaState,
  MonitorInfo,
  PartialKovaConfig,
  TelemetrySnapshot,
} from "@/types/kova";

export function isTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("sim") === "1") return false;
  return "__TAURI_INTERNALS__" in window;
}

export const kovaBridge = {
  async getConfig(): Promise<KovaConfig> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().getConfig();
    }
    return invoke<KovaConfig>("get_config");
  },

  async updateConfig(partial: PartialKovaConfig): Promise<KovaConfig> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().updateConfig(partial);
    }
    return invoke<KovaConfig>("update_config", { partial });
  },

  async resetConfig(): Promise<KovaConfig> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().resetConfig();
    }
    return invoke<KovaConfig>("reset_config");
  },

  async getMonitors(): Promise<MonitorInfo[]> {
    if (!isTauriRuntime()) {
      return FAKE_MONITORS;
    }
    return invoke<MonitorInfo[]>("get_monitors");
  },

  async getMediaState(): Promise<MediaState | null> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().getMediaState();
    }
    return invoke<MediaState | null>("get_media_state");
  },

  async mediaControl(action: MediaAction): Promise<void> {
    if (!isTauriRuntime()) {
      getFakeSimulator().mediaControl(action);
      return;
    }
    await invoke<void>("media_control", { action });
  },

  async getTelemetrySnapshot(): Promise<TelemetrySnapshot | null> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().getTelemetrySnapshot();
    }
    return invoke<TelemetrySnapshot | null>("get_telemetry_snapshot");
  },

  async setNotchInteractiveRect(rect: InteractiveRect): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>("set_notch_interactive_rect", { rect });
  },

  async setFlyoutHeight(height: number): Promise<void> {
    if (!isTauriRuntime()) return;
    await invoke<void>("set_flyout_height", { height });
  },

  async dismissFlyout(): Promise<void> {
    if (!isTauriRuntime()) {
      getFakeSimulator().dismissFlyout();
      return;
    }
    await invoke<void>("dismiss_flyout");
  },

  async openDashboard(tab?: string): Promise<void> {
    if (!isTauriRuntime()) {
      if (tab) getFakeSimulator().navigateTab(tab);
      return;
    }
    await invoke<void>("open_dashboard", { tab: tab ?? null });
  },

  async toggleNotchVisibility(): Promise<boolean> {
    if (!isTauriRuntime()) {
      const curr = getFakeSimulator().getConfig();
      const next = getFakeSimulator().updateConfig({
        notch: { enabled: !curr.notch.enabled },
      });
      return next.notch.enabled;
    }
    return invoke<boolean>("toggle_notch_visibility");
  },

  async captureWindowBackdrop(
    windowLabel: "notch" | "flyout",
    rect: InteractiveRect
  ): Promise<{ width: number; height: number; rgba: Uint8Array } | null> {
    if (!isTauriRuntime()) return null;
    try {
      const buf = await invoke<ArrayBuffer>("capture_window_backdrop", {
        windowLabel,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      });
      if (!buf || buf.byteLength <= 8) return null;
      const view = new DataView(buf);
      const width = view.getUint32(0, true);
      const height = view.getUint32(4, true);
      if (width === 0 || height === 0) return null;
      const expected = 8 + width * height * 4;
      if (buf.byteLength < expected) return null;
      return {
        width,
        height,
        rgba: new Uint8Array(buf, 8, width * height * 4),
      };
    } catch {
      return null;
    }
  },

  async quitApp(): Promise<void> {
    if (!isTauriRuntime()) {
      getFakeSimulator().quitApp();
      return;
    }
    await invoke<void>("quit_app");
  },

  async minimizeMainWindow(): Promise<void> {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().minimize();
  },

  async hideMainWindow(): Promise<void> {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().hide();
  },

  async startDraggingMainWindow(): Promise<void> {
    if (!isTauriRuntime()) return;
    await getCurrentWindow().startDragging();
  },

  async onConfigUpdated(cb: (cfg: KovaConfig) => void): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().onConfig(cb);
    }
    return listen<KovaConfig>("kova://config-updated", (e) => cb(e.payload));
  },

  async onMediaUpdated(
    cb: (media: MediaState | null) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().onMedia(cb);
    }
    return listen<MediaState | null>("kova://media-updated", (e) =>
      cb(e.payload)
    );
  },

  async onTelemetryUpdated(
    cb: (snap: TelemetrySnapshot) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().onTelemetry(cb);
    }
    return listen<TelemetrySnapshot>("kova://telemetry-updated", (e) =>
      cb(e.payload)
    );
  },

  async onFullscreenChanged(
    cb: (payload: { isFullscreen: boolean }) => void
  ): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().onFullscreen(cb);
    }
    return listen<{ isFullscreen: boolean }>(
      "kova://fullscreen-changed",
      (e) => cb(e.payload)
    );
  },

  async onNavigateTab(cb: (tab: string) => void): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return getFakeSimulator().onNavigateTab(cb);
    }
    return listen<string>("kova://navigate-tab", (e) => cb(e.payload));
  },

  async onFlyoutOpened(cb: () => void): Promise<UnlistenFn> {
    if (!isTauriRuntime()) {
      return () => {};
    }
    return listen<boolean>("kova://flyout-opened", () => cb());
  },
};
