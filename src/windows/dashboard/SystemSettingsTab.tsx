import { useState } from "react";
import {
  MoonIcon,
  PowerIcon,
  RefreshIcon,
  SunIcon,
} from "@/components/icons/KovaIcons";
import { SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import type {
  AppTheme,
  KovaConfig,
  Language,
  PartialKovaConfig,
} from "@/types/kova";

interface SystemSettingsTabProps {
  config: KovaConfig;
  onUpdateConfig: (partial: PartialKovaConfig) => Promise<KovaConfig>;
  onResetConfig: () => Promise<KovaConfig>;
  onQuitApp: () => void;
}

export function SystemSettingsTab({
  config,
  onUpdateConfig,
  onResetConfig,
  onQuitApp,
}: SystemSettingsTabProps) {
  const tr = getTranslations(config.system.language);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleLanguageChange = async (language: Language) => {
    setStatusMessage(null);
    await onUpdateConfig({ system: { language } });
  };

  const handleThemeChange = async (theme: AppTheme) => {
    setStatusMessage(null);
    await onUpdateConfig({ system: { theme } });
  };

  const handleAutoStartToggle = async (autoStart: boolean) => {
    setStatusMessage(null);
    try {
      await onUpdateConfig({ system: { autoStart } });
      setStatusMessage(
        autoStart
          ? tr.systemSettings.autoStartEnabledMsg
          : tr.systemSettings.autoStartDisabledMsg
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : tr.systemSettings.autoStartErrorMsg
      );
    }
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await onResetConfig();
    setConfirmReset(false);
    setStatusMessage(tr.systemSettings.resetDoneMsg);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--kova-text-primary)]">
        {tr.systemSettings.title}
      </h1>

      {/* Theme + Language + Auto-Start + Background */}
      <section className="divide-y divide-[var(--kova-border-hairline)] rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)]">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.systemSettings.themeLabel}
          </p>
          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] p-1">
            {(
              [
                { id: "dark", label: tr.systemSettings.themeDark },
                { id: "light", label: tr.systemSettings.themeLight },
              ] as { id: AppTheme; label: string }[]
            ).map((opt) => {
              const active = config.system.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`theme-btn-${opt.id}`}
                  onClick={() => {
                    handleThemeChange(opt.id).catch(() => {});
                  }}
                  className={`kova-pressable inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                      : "text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                  }`}
                >
                  {opt.id === "dark" ? (
                    <MoonIcon size={13} />
                  ) : (
                    <SunIcon size={13} />
                  )}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.systemSettings.languageLabel}
          </p>
          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-inset)] p-1">
            {(
              [
                { id: "en", label: "English" },
                { id: "id", label: "Indonesia" },
              ] as { id: Language; label: string }[]
            ).map((opt) => {
              const active = config.system.language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`lang-btn-${opt.id}`}
                  onClick={() => {
                    handleLanguageChange(opt.id).catch(() => {});
                  }}
                  className={`kova-pressable rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? "bg-[var(--kova-control-active)] text-[var(--kova-text-primary)]"
                      : "text-[var(--kova-text-secondary)] hover:text-[var(--kova-text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
              {tr.systemSettings.autoStartLabel}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[var(--kova-text-muted)]">
              {tr.systemSettings.autoStartHint}
            </p>
          </div>
          <SpringSwitch
            id="switch-system-autostart"
            checked={config.system.autoStart}
            ariaLabel={tr.systemSettings.autoStartLabel}
            onChange={handleAutoStartToggle}
          />
        </div>

        <div className="p-4">
          <p className="text-[13px] font-medium text-[var(--kova-text-primary)]">
            {tr.systemSettings.backgroundLabel}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[var(--kova-text-muted)]">
            {tr.systemSettings.backgroundHint}
          </p>
        </div>
      </section>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] px-3.5 py-2.5 text-[12px] text-[var(--kova-text-body)]"
        >
          {statusMessage}
        </div>
      )}

      {/* Maintenance Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--kova-border-subtle)] bg-[var(--kova-surface-1)] p-4">
        <span className="text-[12px] text-[var(--kova-text-muted)]">
          Kova v0.1.0
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="btn-reset-config"
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
            className={`kova-pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-medium ${
              confirmReset
                ? "border-[var(--kova-warn)]/45 bg-[var(--kova-warn)]/12 text-[var(--kova-warn)]"
                : "border-[var(--kova-border-subtle)] bg-[var(--kova-control-bg)] text-[var(--kova-text-body)] hover:bg-[var(--kova-control-hover)]"
            }`}
          >
            <RefreshIcon size={13} />
            {confirmReset
              ? tr.systemSettings.resetConfirm
              : tr.systemSettings.resetButton}
          </button>

          <button
            type="button"
            data-testid="btn-quit-kova"
            onClick={onQuitApp}
            className="kova-pressable inline-flex items-center gap-1.5 rounded-xl border border-[var(--kova-hot)]/30 bg-[var(--kova-hot)]/10 px-3 py-2 text-[12px] font-medium text-[var(--kova-hot)] hover:bg-[var(--kova-hot)]/18"
          >
            <PowerIcon size={13} />
            {tr.systemSettings.quitButton}
          </button>
        </div>
      </section>
    </div>
  );
}
