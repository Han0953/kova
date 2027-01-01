import { useCallback, useEffect, useState } from "react";
import { useKovaConfig, useKovaMedia } from "@/hooks/useKova";
import { kovaBridge } from "@/lib/kovaBridge";
import type { InteractiveRect, MediaAction } from "@/types/kova";
import { ConcaveNotchShell } from "@/windows/notch/ConcaveNotchShell";

export function NotchWindow() {
  const { config } = useKovaConfig();
  const media = useKovaMedia();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let mounted = true;
    let unlisten: (() => void) | undefined;

    kovaBridge
      .onFullscreenChanged((payload) => {
        if (mounted) setIsFullscreen(payload.isFullscreen);
      })
      .then((fn) => {
        if (mounted) unlisten = fn;
        else fn();
      });

    return () => {
      mounted = false;
      unlisten?.();
    };
  }, []);

  const handleMediaControl = useCallback((action: MediaAction) => {
    kovaBridge.mediaControl(action).catch(() => {});
  }, []);

  const handleInteractiveRectChange = useCallback((rect: InteractiveRect) => {
    kovaBridge.setNotchInteractiveRect(rect).catch(() => {});
  }, []);

  return (
    <main className="h-screen w-screen overflow-hidden bg-transparent">
      <ConcaveNotchShell
        config={config.notch}
        media={media}
        language={config.system.language}
        isFullscreen={isFullscreen}
        onMediaControl={handleMediaControl}
        onInteractiveRectChange={handleInteractiveRectChange}
      />
    </main>
  );
}
