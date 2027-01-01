import { DropletIcon, RefreshIcon } from "@/components/icons/KovaIcons";
import { PrecisionSlider, SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import type {
  GlowMode,
  KovaConfig,
  MonitorInfo,
  NotchSurfaceStyle,
  PartialKovaConfig,
} from "@/types/kova";

interface NotchSettingsTabProps {
  config: KovaConfig;
  monitors: MonitorInfo[];
  onUpdateConfig: (partial: PartialKovaConfig) => Promise<KovaConfig>;
}

export function NotchSettingsTab({
  config,
  monitors,
  onUpdateConfig,
}: NotchSettingsTabProps) {
  const tr = getTranslations(config.system.language);
  const n = config.notch;

  const accentPresets = [
    { label: tr.notchSettings.presets.titanium, hex: "#CBD5E1" },
    { label: tr.notchSettings.presets.steel, hex: "#93C5FD" },
    { label: tr.notchSettings.presets.emerald, hex: "#6EE7B7" },
    { label: tr.notchSettings.presets.sand, hex: "#E5C199" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--kova-text-primary)]">
        {tr.notchSettings.title}
      </h1>

      {/* Behavior + Surface Style Card */}
      <section className="divide-y divide-[var(--kova-border-hairline)] rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)]">
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.notchSettings.enableNotch}
          </p>
          <SpringSwitch
            checked={n.enabled}
            ariaLabel={tr.notchSettings.enableNotch}
            onChange={(enabled) => {
              onUpdateConfig({ notch: { enabled } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.notchSettings.surfaceStyleLabel}
          </p>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] p-1">
            {(
              [
                { id: "obsidian", label: tr.notchSettings.styleObsidian },
                { id: "liquidGlass", label: tr.notchSettings.styleLiquidGlass },
              ] as { id: NotchSurfaceStyle; label: string }[]
            ).map((opt) => {
              const active = n.surfaceStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`notch-style-${opt.id}`}
                  onClick={() => {
                    onUpdateConfig({
                      notch: { surfaceStyle: opt.id },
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

        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.notchSettings.showIdle}
          </p>
          <SpringSwitch
            checked={n.showIdlePill}
            ariaLabel={tr.notchSettings.showIdle}
            onChange={(showIdlePill) => {
              onUpdateConfig({ notch: { showIdlePill } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.notchSettings.autoHideFullscreen}
          </p>
          <SpringSwitch
            checked={n.autoHideFullscreen}
            ariaLabel={tr.notchSettings.autoHideFullscreen}
            onChange={(autoHideFullscreen) => {
              onUpdateConfig({ notch: { autoHideFullscreen } }).catch(() => {});
            }}
          />
        </div>
      </section>

      {/* Positioning & Scale */}
      <section className="space-y-4 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[var(--kova-text-body)]">
            {tr.notchSettings.positionSection}
          </h2>
          <button
            type="button"
            onClick={() => {
              onUpdateConfig({
                notch: { offsetX: 0, offsetY: 0, scale: 1.0 },
              }).catch(() => {});
            }}
            className="kova-pressable inline-flex items-center gap-1.5 rounded-lg border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--kova-text-body)] hover:bg-[var(--kova-control-hover)]"
          >
            <RefreshIcon size={13} />
            {tr.notchSettings.resetCenter}
          </button>
        </div>

        <div>
          <label
            htmlFor="notch-monitor-select"
            className="mb-1.5 block text-[12.5px] font-medium text-[var(--kova-text-secondary)]"
          >
            {tr.notchSettings.monitorLabel}
          </label>
          <select
            id="notch-monitor-select"
            value={n.monitorId}
            onChange={(e) => {
              onUpdateConfig({
                notch: { monitorId: e.target.value },
              }).catch(() => {});
            }}
            className="w-full rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] px-3 py-2 text-[12.5px] text-[var(--kova-text-primary)] hover:border-[var(--kova-border-hover)]"
          >
            {monitors.length === 0 ? (
              <option value="primary">
                {tr.notchSettings.primaryMonitorFallback}
              </option>
            ) : (
              monitors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.width}×{m.height},{" "}
                  {Math.round(m.scaleFactor * 100)}%)
                </option>
              ))
            )}
          </select>
        </div>

        <PrecisionSlider
          label={tr.notchSettings.offsetX}
          value={n.offsetX}
          min={-400}
          max={400}
          step={2}
          displayValue={`${n.offsetX >= 0 ? "+" : ""}${n.offsetX} px`}
          onChange={(offsetX) => {
            onUpdateConfig({ notch: { offsetX } }).catch(() => {});
          }}
        />

        <PrecisionSlider
          label={tr.notchSettings.offsetY}
          value={n.offsetY}
          min={0}
          max={40}
          step={1}
          displayValue={`${n.offsetY} px`}
          onChange={(offsetY) => {
            onUpdateConfig({ notch: { offsetY } }).catch(() => {});
          }}
        />

        <PrecisionSlider
          label={tr.notchSettings.scale}
          value={Math.round(n.scale * 100)}
          min={85}
          max={125}
          step={5}
          displayValue={`${Math.round(n.scale * 100)}%`}
          onChange={(pct) => {
            onUpdateConfig({ notch: { scale: pct / 100 } }).catch(() => {});
          }}
        />
      </section>

      {/* Interactive Ambient Light */}
      <section className="space-y-4 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[13px] font-semibold text-[var(--kova-text-body)]">
            {tr.notchSettings.ambientSection}
          </h2>
          <SpringSwitch
            checked={n.glowEnabled}
            ariaLabel={tr.notchSettings.ambientSection}
            onChange={(glowEnabled) => {
              onUpdateConfig({ notch: { glowEnabled } }).catch(() => {});
            }}
          />
        </div>

        <div className={n.glowEnabled ? "space-y-4" : "space-y-4 opacity-45"}>
          <div>
            <span className="mb-2 block text-[12px] font-medium text-[var(--kova-text-secondary)]">
              {tr.notchSettings.glowModeLabel}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "adaptive", title: tr.notchSettings.modeAdaptive },
                  { id: "neutral", title: tr.notchSettings.modeNeutral },
                  { id: "accent", title: tr.notchSettings.modeAccent },
                ] as { id: GlowMode; title: string }[]
              ).map((mode) => {
                const selected = n.glowMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={!n.glowEnabled}
                    onClick={() => {
                      onUpdateConfig({ notch: { glowMode: mode.id } }).catch(
                        () => {}
                      );
                    }}
                    className={`kova-pressable rounded-xl border px-3 py-2 text-center text-[12px] font-medium transition-colors ${
                      selected
                        ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                        : "border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] text-[var(--kova-text-secondary)] hover:border-[var(--kova-border-hover)]"
                    }`}
                  >
                    {mode.title}
                  </button>
                );
              })}
            </div>
          </div>

          {n.glowMode === "accent" && (
            <div className="flex flex-wrap items-center gap-2">
              {accentPresets.map((preset) => {
                const active =
                  n.glowAccent.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    disabled={!n.glowEnabled}
                    onClick={() => {
                      onUpdateConfig({
                        notch: { glowAccent: preset.hex },
                      }).catch(() => {});
                    }}
                    className={`kova-pressable inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
                      active
                        ? "border-[var(--kova-border-strong)] bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                        : "border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] text-[var(--kova-text-secondary)]"
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: preset.hex }}
                    />
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          <PrecisionSlider
            label={tr.notchSettings.intensity}
            value={Math.round(n.glowIntensity * 100)}
            min={15}
            max={100}
            step={5}
            displayValue={`${Math.round(n.glowIntensity * 100)}%`}
            onChange={(pct) => {
              onUpdateConfig({ notch: { glowIntensity: pct / 100 } }).catch(
                () => {}
              );
            }}
          />
        </div>
      </section>
    </div>
  );
}
