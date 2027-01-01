import { DropletIcon } from "@/components/icons/KovaIcons";
import { SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import type {
  FlyoutSurfaceStyle,
  KovaConfig,
  PartialKovaConfig,
  TelemetrySnapshot,
  TempUnit,
  VisibleMetrics,
} from "@/types/kova";
import { TelemetryCardView } from "@/windows/flyout/TelemetryCardView";

interface TelemetrySettingsTabProps {
  config: KovaConfig;
  snapshot: TelemetrySnapshot | null;
  onUpdateConfig: (partial: PartialKovaConfig) => Promise<KovaConfig>;
}

const METRIC_KEYS: (keyof VisibleMetrics)[] = [
  "cpuUsage",
  "cpuTemp",
  "gpuUsage",
  "gpuTemp",
  "ramUsage",
  "battery",
  "network",
];

export function TelemetrySettingsTab({
  config,
  snapshot,
  onUpdateConfig,
}: TelemetrySettingsTabProps) {
  const tr = getTranslations(config.system.language);
  const t = config.telemetry;
  const isLight = config.system.theme === "light";
  const isGlass = t.surfaceStyle === "liquidGlass";

  const previewStageStyle: React.CSSProperties = isGlass
    ? isLight
      ? {
          backgroundImage:
            "linear-gradient(rgba(30, 58, 138, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(30, 58, 138, 0.08) 1px, transparent 1px), radial-gradient(circle at 22% 24%, rgba(56, 189, 248, 0.42), transparent 52%), radial-gradient(circle at 78% 72%, rgba(167, 139, 250, 0.38), transparent 54%), linear-gradient(145deg, #DCE8F7 0%, #EEF3FA 100%)",
          backgroundSize: "22px 22px, 22px 22px, 100% 100%, 100% 100%, 100% 100%",
        }
      : {
          backgroundImage:
            "linear-gradient(rgba(226, 238, 255, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(226, 238, 255, 0.08) 1px, transparent 1px), radial-gradient(circle at 22% 24%, rgba(96, 165, 250, 0.42), transparent 52%), radial-gradient(circle at 78% 72%, rgba(139, 92, 246, 0.36), transparent 54%), linear-gradient(145deg, #1A2538 0%, #111827 100%)",
          backgroundSize: "22px 22px, 22px 22px, 100% 100%, 100% 100%, 100% 100%",
        }
    : {};

  return (
    <div className="space-y-4">
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--kova-text-primary)]">
        {tr.telemetrySettings.title}
      </h1>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left column: Controls */}
        <div className="space-y-4 lg:col-span-7">
          {/* Tray activation + Surface Style */}
          <section className="divide-y divide-[var(--kova-border-hairline)] rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)]">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
                {tr.telemetrySettings.enableTray}
              </p>
              <SpringSwitch
                checked={t.trayEnabled}
                ariaLabel={tr.telemetrySettings.enableTray}
                onChange={(trayEnabled) => {
                  onUpdateConfig({ telemetry: { trayEnabled } }).catch(
                    () => {}
                  );
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
              <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
                {tr.telemetrySettings.surfaceStyleLabel}
              </p>
              <div className="flex items-center gap-1 rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] p-1">
                {(
                  [
                    { id: "solid", label: tr.telemetrySettings.styleSolid },
                    {
                      id: "liquidGlass",
                      label: tr.telemetrySettings.styleLiquidGlass,
                    },
                  ] as { id: FlyoutSurfaceStyle; label: string }[]
                ).map((opt) => {
                  const active = t.surfaceStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`flyout-style-${opt.id}`}
                      onClick={() => {
                        onUpdateConfig({
                          telemetry: { surfaceStyle: opt.id },
                        }).catch(() => {});
                      }}
                      className={`kova-pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                        active
                          ? "bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                          : "text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                      }`}
                    >
                      {opt.id === "liquidGlass" && <DropletIcon size={13} />}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Visible metrics checklist */}
          <section className="rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)]">
            <div className="px-4 pt-3 pb-1.5">
              <h2 className="text-[12.5px] font-semibold text-[var(--kova-text-body)]">
                {tr.telemetrySettings.metricsSection}
              </h2>
            </div>
            <div className="divide-y divide-[var(--kova-border-hairline)]">
              {METRIC_KEYS.map((key) => {
                const label = tr.telemetrySettings.metrics[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
                      {label}
                    </p>
                    <SpringSwitch
                      checked={t.visibleMetrics[key]}
                      ariaLabel={label}
                      onChange={(val) => {
                        onUpdateConfig({
                          telemetry: { visibleMetrics: { [key]: val } },
                        }).catch(() => {});
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Polling & Temp unit */}
          <section className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-[12px] font-medium text-[var(--kova-text-secondary)]">
                {tr.telemetrySettings.pollingLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([1000, 2000, 3000] as const).map((ms) => {
                  const active = t.pollingIntervalMs === ms;
                  return (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => {
                        onUpdateConfig({
                          telemetry: { pollingIntervalMs: ms },
                        }).catch(() => {});
                      }}
                      className={`kova-pressable kova-tabular rounded-lg border py-1.5 text-[12px] font-medium ${
                        active
                          ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                          : "border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                      }`}
                    >
                      {ms / 1000} {tr.telemetrySettings.secShort}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[12px] font-medium text-[var(--kova-text-secondary)]">
                {tr.telemetrySettings.tempUnitLabel}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(["C", "F"] as TempUnit[]).map((unit) => {
                  const active = t.tempUnit === unit;
                  return (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => {
                        onUpdateConfig({ telemetry: { tempUnit: unit } }).catch(
                          () => {}
                        );
                      }}
                      className={`kova-pressable rounded-lg border py-1.5 text-[12px] font-medium ${
                        active
                          ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                          : "border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                      }`}
                    >
                      °{unit}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Hardware sensor diagnostics */}
          <section className="rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4">
            <h2 className="text-[12.5px] font-semibold text-[var(--kova-text-body)]">
              {tr.telemetrySettings.diagnosticsTitle}
            </h2>
            <dl className="mt-2.5 space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--kova-text-muted)]">
                  {tr.telemetrySettings.diagGpuUsage}
                </dt>
                <dd className="text-right text-[var(--kova-text-body)]">
                  {snapshot?.diagnostics.gpuUsageSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--kova-text-muted)]">
                  {tr.telemetrySettings.diagGpuTemp}
                </dt>
                <dd className="text-right text-[var(--kova-text-body)]">
                  {snapshot?.diagnostics.gpuTempSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--kova-text-muted)]">
                  {tr.telemetrySettings.diagCpuTemp}
                </dt>
                <dd className="text-right text-[var(--kova-text-body)]">
                  {snapshot?.diagnostics.cpuTempSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--kova-text-muted)]">
                  {tr.telemetrySettings.diagBatteryWatt}
                </dt>
                <dd className="text-right text-[var(--kova-text-body)]">
                  {snapshot?.diagnostics.batteryWattSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right column: Live Flyout Preview */}
        <div className="lg:col-span-5">
          <div
            className="sticky top-0 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-chrome)] p-4"
            style={previewStageStyle}
          >
            <p
              className={`mb-3 text-[12px] font-semibold ${
                isGlass
                  ? isLight
                    ? "text-[#1E293B]"
                    : "text-[#E2E8F0]"
                  : "text-[var(--kova-text-body)]"
              }`}
            >
              {tr.telemetrySettings.previewTitle}
            </p>
            <div className="flex justify-center">
              <TelemetryCardView
                config={t}
                snapshot={snapshot}
                language={config.system.language}
                theme={config.system.theme}
                previewMode
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
