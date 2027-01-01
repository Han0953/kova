import { MotionConfig } from "motion/react";
import type { WindowKind } from "@/types/kova";
import { DashboardWindow } from "@/windows/dashboard/DashboardWindow";
import { FlyoutWindow } from "@/windows/flyout/FlyoutWindow";
import { NotchWindow } from "@/windows/notch/NotchWindow";

function resolveWindowKind(): WindowKind {
  if (typeof window === "undefined") return "main";
  const params = new URLSearchParams(window.location.search);
  const w = params.get("window");
  if (w === "notch" || w === "flyout" || w === "main") {
    return w;
  }
  return "main";
}

export function App() {
  const kind = resolveWindowKind();

  return (
    <MotionConfig reducedMotion="user">
      {kind === "notch" && <NotchWindow />}
      {kind === "flyout" && <FlyoutWindow />}
      {kind === "main" && <DashboardWindow />}
    </MotionConfig>
  );
}
