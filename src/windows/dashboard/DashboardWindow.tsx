import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CloseIcon,
  DashboardIcon,
  KovaMarkIcon,
  MinimizeIcon,
  NotchIcon,
  SystemIcon,
  TelemetryIcon,
} from "@/components/icons/KovaIcons";
import {
  KOVA_SPRINGS,
  useKovaConfig,
  useKovaMedia,
  useKovaTelemetry,
  useMonitors,
} from "@/hooks/useKova";
import { getTranslations } from "@/i18n/translations";
import { kovaBridge } from "@/lib/kovaBridge";
import type { DashboardTab, MediaAction } from "@/types/kova";
import { NotchSettingsTab } from "@/windows/dashboard/NotchSettingsTab";
import { OverviewTab } from "@/windows/dashboard/OverviewTab";
import { SystemSettingsTab } from "@/windows/dashboard/SystemSettingsTab";
import { TelemetrySettingsTab } from "@/windows/dashboard/TelemetrySettingsTab";

export function DashboardWindow() {
  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [showIntro, setShowIntro] = useState(() => !shouldReduceMotion);
  const { config, updateConfig, resetConfig } = useKovaConfig();
  const media = useKovaMedia();
  const { snapshot, history } = useKovaTelemetry(30);
  const monitors = useMonitors();
  const tr = getTranslations(config.system.language);

  useEffect(() => {
    if (shouldReduceMotion) {
      setShowIntro(false);
      return;
    }
    const timer = setTimeout(() => setShowIntro(false), 620);
    return () => clearTimeout(timer);
  }, [shouldReduceMotion]);

  useEffect(() => {
    let mounted = true;
    let unlisten: (() => void) | undefined;

    kovaBridge
      .onNavigateTab((tab) => {
        if (
          mounted &&
          (tab === "overview" ||
            tab === "notch" ||
            tab === "telemetry" ||
            tab === "system")
        ) {
          setActiveTab(tab);
        }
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

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: typeof DashboardIcon;
  }[] = [
    { id: "overview", label: tr.nav.dashboard, icon: DashboardIcon },
    { id: "notch", label: tr.nav.notch, icon: NotchIcon },
    { id: "telemetry", label: tr.nav.telemetry, icon: TelemetryIcon },
    { id: "system", label: tr.nav.system, icon: SystemIcon },
  ];

  const handleMediaControl = (action: MediaAction) => {
    kovaBridge.mediaControl(action).catch(() => {});
  };

  const bgSessionActive = config.notch.enabled || config.telemetry.trayEnabled;

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0A0C10] text-[#F3F5F9]">
      {/* Brief Machined Launch Intro Overlay */}
      <AnimatePresence>
        {showIntro && (
          <motion.div
            key="kova-launch-intro"
            data-testid="kova-launch-intro"
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 1.03,
              transition: { duration: 0.28, ease: [0.23, 1, 0.32, 1] },
            }}
            className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#080A0E]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, filter: "blur(5px)" }}
              animate={{
                opacity: 1,
                scale: 1,
                filter: "blur(0px)",
                transition: { duration: 0.32, ease: [0.23, 1, 0.32, 1] },
              }}
              className="flex flex-col items-center gap-3"
            >
              <KovaMarkIcon size={48} className="text-[#E5EAF3]" />
              <span className="text-[14px] font-semibold tracking-[0.22em] text-[#D6DCE8] uppercase">
                Kova
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Frameless Titlebar */}
      <header
        data-tauri-drag-region
        onMouseDown={(e) => {
          if (
            e.button === 0 &&
            !(e.target as HTMLElement).closest("button")
          ) {
            kovaBridge.startDraggingMainWindow().catch(() => {});
          }
        }}
        className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0D1016] px-3.5"
      >
        <div className="flex items-center gap-2.5">
          <KovaMarkIcon size={20} className="text-[#E5EAF3]" />
          <span className="text-[13px] font-semibold tracking-[0.01em] text-[#F3F5F9]">
            Kova
          </span>
          <span
            className={`hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-medium sm:inline-flex ${
              bgSessionActive
                ? "border-[#34D399]/25 bg-[#34D399]/10 text-[#34D399]"
                : "border-white/[0.08] bg-white/[0.03] text-[#8E96A8]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                bgSessionActive ? "bg-[#34D399]" : "bg-[#6E778B]"
              }`}
            />
            {bgSessionActive ? tr.status.bgActive : tr.status.standby}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={tr.window.minimize}
            title={tr.window.minimize}
            onClick={() => {
              kovaBridge.minimizeMainWindow().catch(() => {});
            }}
            className="kova-pressable flex h-7 w-8 items-center justify-center rounded-lg text-[#A1A8B8] hover:bg-white/[0.08] hover:text-[#F3F5F9]"
          >
            <MinimizeIcon size={13} />
          </button>
          <button
            type="button"
            aria-label={tr.window.hideToBackground}
            title={tr.window.hideTooltip}
            onClick={() => {
              kovaBridge.hideMainWindow().catch(() => {});
            }}
            className="kova-pressable flex h-7 w-8 items-center justify-center rounded-lg text-[#A1A8B8] hover:bg-white/[0.1] hover:text-[#F3F5F9]"
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </header>

      {/* Main Split Shell */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar Navigation (Clean, No Quit Button) */}
        <aside className="flex w-[200px] shrink-0 flex-col justify-between border-r border-white/[0.07] bg-[#0D1016] p-3">
          <nav aria-label="Main navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`nav-tab-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                    isActive
                      ? "text-[#F3F5F9]"
                      : "text-[#8E96A8] hover:text-[#D6DCE8]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kova-sidebar-active"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.12 }
                          : KOVA_SPRINGS.tabIndicator
                      }
                      className="absolute inset-0 rounded-xl border border-white/[0.1] bg-white/[0.07]"
                    />
                  )}
                  <Icon size={15} className="relative z-10 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Minimal Session Status Footer */}
          <div className="rounded-xl border border-white/[0.06] bg-[#11141B] px-3 py-2.5 text-[11px]">
            <div className="flex items-center justify-between text-[#8E96A8]">
              <span>{tr.nav.notch}</span>
              <span
                className={
                  config.notch.enabled
                    ? "font-medium text-[#34D399]"
                    : "text-[#6E778B]"
                }
              >
                {config.notch.enabled ? tr.status.on : tr.status.off}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[#8E96A8]">
              <span>Tray</span>
              <span
                className={
                  config.telemetry.trayEnabled
                    ? "font-medium text-[#34D399]"
                    : "text-[#6E778B]"
                }
              >
                {config.telemetry.trayEnabled ? tr.status.on : tr.status.off}
              </span>
            </div>
          </div>
        </aside>

        {/* Scrollable Page View */}
        <main className="kova-scroll min-w-0 flex-1 overflow-y-auto px-6 pt-5 pb-9">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 6 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -4 }
              }
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="mx-auto max-w-[920px]"
            >
              {activeTab === "overview" && (
                <OverviewTab
                  config={config}
                  media={media}
                  snapshot={snapshot}
                  history={history}
                  onUpdateConfig={updateConfig}
                  onMediaControl={handleMediaControl}
                />
              )}
              {activeTab === "notch" && (
                <NotchSettingsTab
                  config={config}
                  monitors={monitors}
                  onUpdateConfig={updateConfig}
                />
              )}
              {activeTab === "telemetry" && (
                <TelemetrySettingsTab
                  config={config}
                  snapshot={snapshot}
                  onUpdateConfig={updateConfig}
                />
              )}
              {activeTab === "system" && (
                <SystemSettingsTab
                  config={config}
                  onUpdateConfig={updateConfig}
                  onResetConfig={resetConfig}
                  onQuitApp={() => {
                    kovaBridge.quitApp().catch(() => {});
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
