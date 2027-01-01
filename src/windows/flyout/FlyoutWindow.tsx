import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useKovaConfig, useKovaTelemetry } from "@/hooks/useKova";
import { kovaBridge } from "@/lib/kovaBridge";
import { TelemetryCardView } from "@/windows/flyout/TelemetryCardView";

export function FlyoutWindow() {
  const { config } = useKovaConfig();
  const { snapshot } = useKovaTelemetry(1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Escape closes the flyout cleanly for keyboard accessibility (R-32)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        kovaBridge.dismissFlyout().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Automatically sync transparent OS window height to the dynamic flyout card height
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const updateHeight = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 80) {
        kovaBridge.setFlyoutHeight(Math.ceil(rect.height + 18)).catch(() => {});
      }
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [config.telemetry.visibleMetrics, snapshot !== null]);

  return (
    <main className="flex h-screen w-screen items-end justify-end overflow-hidden bg-transparent p-2.5">
      <motion.div
        ref={containerRef}
        initial={{ opacity: 0, y: 10, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        style={{ transformOrigin: "bottom right" }}
      >
        <TelemetryCardView
          config={config.telemetry}
          snapshot={snapshot}
          language={config.system.language}
          onOpenDashboard={(tab) => {
            kovaBridge.openDashboard(tab).catch(() => {});
          }}
          onQuit={() => {
            kovaBridge.quitApp().catch(() => {});
          }}
        />
      </motion.div>
    </main>
  );
}
