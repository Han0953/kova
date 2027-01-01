import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CloseIcon,
  DashboardIcon,
  KovaMarkIcon,
  MinimizeIcon,
  MoonIcon,
  NotchIcon,
  SunIcon,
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
import type {
  AppTheme,
  DashboardTab,
  MediaAction,
  PartialKovaConfig,
} from "@/types/kova";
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
  const [displayTheme, setDisplayTheme] = useState<AppTheme>(
    config.system.theme
  );
  const themeDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDisplayTheme(config.system.theme);
  }, [config.system.theme]);

  useEffect(() => {
    return () => {
      if (themeDelayRef.current) clearTimeout(themeDelayRef.current);
    };
  }, []);

  const isLight = displayTheme === "light";

  const applySynchronizedTheme = useCallback(
    (nextTheme: AppTheme) => {
      if (themeDelayRef.current) clearTimeout(themeDelayRef.current);

      const commitTheme = () => {
        const doc = document as Document & {
          startViewTransition?: (cb: () => void) => unknown;
        };
        if (
          !shouldReduceMotion &&
          typeof doc.startViewTransition === "function"
        ) {
          doc.startViewTransition(() => {
            flushSync(() => {
              setDisplayTheme(nextTheme);
            });
          });
        } else {
          setDisplayTheme(nextTheme);
        }
        updateConfig({ system: { theme: nextTheme } }).catch(() => {});
      };

      if (shouldReduceMotion) {
        commitTheme();
      } else {
        // Deliberate micro-delay (65ms) so click feedback settles before full-window atomic crossfade
        themeDelayRef.current = setTimeout(commitTheme, 65);
      }
    },
    [shouldReduceMotion, updateConfig]
  );

  const handleDashboardUpdateConfig = useCallback(
    async (partial: PartialKovaConfig) => {
      if (partial.system?.theme && partial.system.theme !== displayTheme) {
        const nextTheme = partial.system.theme;
        applySynchronizedTheme(nextTheme);
        return {
          ...config,
          system: { ...config.system, theme: nextTheme },
        };
      }
      return updateConfig(partial);
    },
    [applySynchronizedTheme, config, displayTheme, updateConfig]
  );

  const effectiveConfig =
    displayTheme === config.system.theme
      ? config
      : { ...config, system: { ...config.system, theme: displayTheme } };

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

  const toggleTheme = () => {
    applySynchronizedTheme(isLight ? "dark" : "light");
  };

  const bgSessionActive = config.notch.enabled || config.telemetry.trayEnabled;

  return (
    <div
      data-testid="kova-dashboard-root"
      data-theme={displayTheme}
      className={`relative flex h-screen w-screen flex-col overflow-hidden bg-[var(--kova-surface-0)] text-[var(--kova-text-primary)] ${
        isLight ? "kova-theme-light" : "kova-theme-dark"
      }`}
    >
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
            className="pointer-events-none absolute inset-0 z-50 flex flex-col items-center justify-center bg-[var(--kova-intro-bg)]"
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
              <span className="text-[14px] font-semibold tracking-[0.22em] text-[var(--kova-text-body)] uppercase">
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
        className="flex h-11 shrink-0 items-center justify-between bg-[var(--kova-surface-chrome)] px-3.5"
      >
        <div className="flex items-center gap-2.5">
          <KovaMarkIcon size={20} className="text-[#E5EAF3]" />
          <span className="text-[13px] font-semibold tracking-[0.01em] text-[var(--kova-text-primary)]">
            Kova
          </span>
          <span
            className={`hidden items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10.5px] font-medium sm:inline-flex ${
              bgSessionActive
                ? isLight
                  ? "border-[#059669]/25 bg-[#059669]/10 text-[#059669]"
                  : "border-[#34D399]/25 bg-[#34D399]/10 text-[#34D399]"
                : "border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-secondary)]"
            }`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor: bgSessionActive
                  ? "var(--kova-ok)"
                  : "var(--kova-text-muted)",
              }}
            />
            {bgSessionActive ? tr.status.bgActive : tr.status.standby}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="btn-quick-theme-toggle"
            aria-label={tr.systemSettings.themeLabel}
            title={
              isLight
                ? tr.systemSettings.themeDark
                : tr.systemSettings.themeLight
            }
            onClick={toggleTheme}
            className="kova-pressable flex h-7 w-8 items-center justify-center rounded-lg text-[var(--kova-text-secondary)] hover:bg-[var(--kova-control-hover)] hover:text-[var(--kova-text-primary)]"
          >
            {isLight ? <MoonIcon size={14} /> : <SunIcon size={14} />}
          </button>
          <button
            type="button"
            aria-label={tr.window.minimize}
            title={tr.window.minimize}
            onClick={() => {
              kovaBridge.minimizeMainWindow().catch(() => {});
            }}
            className="kova-pressable flex h-7 w-8 items-center justify-center rounded-lg text-[var(--kova-text-secondary)] hover:bg-[var(--kova-control-hover)] hover:text-[var(--kova-text-primary)]"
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
            className="kova-pressable flex h-7 w-8 items-center justify-center rounded-lg text-[var(--kova-text-secondary)] hover:bg-[var(--kova-control-hover)] hover:text-[var(--kova-text-primary)]"
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </header>

      {/* Main Split Shell */}
      <div className="flex min-h-0 flex-1">
        {/* Sidebar Navigation (Clean, No Quit Button) */}
        <aside className="flex w-[200px] shrink-0 flex-col justify-between border-r border-[var(--kova-border-subtle)] bg-[var(--kova-surface-chrome)] p-3">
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
                      ? "text-[var(--kova-text-primary)]"
                      : "text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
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
                      className="absolute inset-0 rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-control-active)]"
                    />
                  )}
                  <Icon size={15} className="relative z-10 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Minimal Session Status Footer */}
          <div className="rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] px-3 py-2.5 text-[11px]">
            <div className="flex items-center justify-between text-[var(--kova-text-secondary)]">
              <span>{tr.nav.notch}</span>
              <span
                className={
                  config.notch.enabled
                    ? "font-medium text-[var(--kova-ok)]"
                    : "text-[var(--kova-text-muted)]"
                }
              >
                {config.notch.enabled ? tr.status.on : tr.status.off}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[var(--kova-text-secondary)]">
              <span>Tray</span>
              <span
                className={
                  config.telemetry.trayEnabled
                    ? "font-medium text-[var(--kova-ok)]"
                    : "text-[var(--kova-text-muted)]"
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
                  config={effectiveConfig}
                  media={media}
                  snapshot={snapshot}
                  history={history}
                  onUpdateConfig={handleDashboardUpdateConfig}
                  onMediaControl={handleMediaControl}
                />
              )}
              {activeTab === "notch" && (
                <NotchSettingsTab
                  config={effectiveConfig}
                  monitors={monitors}
                  onUpdateConfig={handleDashboardUpdateConfig}
                />
              )}
              {activeTab === "telemetry" && (
                <TelemetrySettingsTab
                  config={effectiveConfig}
                  snapshot={snapshot}
                  onUpdateConfig={handleDashboardUpdateConfig}
                />
              )}
              {activeTab === "system" && (
                <SystemSettingsTab
                  config={effectiveConfig}
                  onUpdateConfig={handleDashboardUpdateConfig}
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
