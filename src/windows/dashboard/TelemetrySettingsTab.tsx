import { SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import type {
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

  return (
    <div className="space-y-4">
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
        {tr.telemetrySettings.title}
      </h1>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left column: Controls */}
        <div className="space-y-4 lg:col-span-7">
          {/* Tray activation */}
          <section className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#11141B] px-4 py-3.5">
            <p className="text-[13px] font-medium text-[#F3F5F9]">
              {tr.telemetrySettings.enableTray}
            </p>
            <SpringSwitch
              checked={t.trayEnabled}
              ariaLabel={tr.telemetrySettings.enableTray}
              onChange={(trayEnabled) => {
                onUpdateConfig({ telemetry: { trayEnabled } }).catch(() => {});
              }}
            />
          </section>

          {/* Visible metrics checklist */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#11141B]">
            <div className="border-b border-white/[0.06] px-4 py-2.5">
              <h2 className="text-[12.5px] font-semibold text-[#D6DCE8]">
                {tr.telemetrySettings.metricsSection}
              </h2>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {METRIC_KEYS.map((key) => {
                const label = tr.telemetrySettings.metrics[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <p className="text-[13px] font-medium text-[#F3F5F9]">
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
          <section className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-[12px] font-medium text-[#A1A8B8]">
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
                          ? "border-white/28 bg-white/[0.12] text-[#F3F5F9]"
                          : "border-white/[0.07] bg-[#0B0D12] text-[#8E96A8] hover:text-[#D6DCE8]"
                      }`}
                    >
                      {ms / 1000} {tr.telemetrySettings.secShort}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[12px] font-medium text-[#A1A8B8]">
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
                          ? "border-white/28 bg-white/[0.12] text-[#F3F5F9]"
                          : "border-white/[0.07] bg-[#0B0D12] text-[#8E96A8] hover:text-[#D6DCE8]"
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
          <section className="rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
            <h2 className="text-[12.5px] font-semibold text-[#D6DCE8]">
              {tr.telemetrySettings.diagnosticsTitle}
            </h2>
            <dl className="mt-2.5 space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">
                  {tr.telemetrySettings.diagGpuUsage}
                </dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.gpuUsageSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">
                  {tr.telemetrySettings.diagGpuTemp}
                </dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.gpuTempSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">
                  {tr.telemetrySettings.diagCpuTemp}
                </dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.cpuTempSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">
                  {tr.telemetrySettings.diagBatteryWatt}
                </dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.batteryWattSource ??
                    tr.telemetrySettings.waitingData}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right column: Live Flyout Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-0 rounded-2xl border border-white/[0.08] bg-[#0D1017] p-4">
            <p className="mb-3 text-[12px] font-semibold text-[#D6DCE8]">
              {tr.telemetrySettings.previewTitle}
            </p>
            <div className="flex justify-center">
              <TelemetryCardView
                config={t}
                snapshot={snapshot}
                language={config.system.language}
                previewMode
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
