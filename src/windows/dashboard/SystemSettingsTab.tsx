import { useState } from "react";
import { PowerIcon, RefreshIcon } from "@/components/icons/KovaIcons";
import { SpringSwitch } from "@/components/ui/Controls";
import { getTranslations } from "@/i18n/translations";
import type { KovaConfig, Language, PartialKovaConfig } from "@/types/kova";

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
      <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
        {tr.systemSettings.title}
      </h1>

      {/* Language + Auto-Start + Background */}
      <section className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#11141B]">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4">
          <p className="text-[13px] font-medium text-[#F3F5F9]">
            {tr.systemSettings.languageLabel}
          </p>
          <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#0B0D12] p-1">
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
                      ? "bg-white/[0.12] text-[#F3F5F9]"
                      : "text-[#8E96A8] hover:text-[#D6DCE8]"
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
            <p className="text-[13px] font-medium text-[#F3F5F9]">
              {tr.systemSettings.autoStartLabel}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#7B8498]">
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
          <p className="text-[13px] font-medium text-[#F3F5F9]">
            {tr.systemSettings.backgroundLabel}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#7B8498]">
            {tr.systemSettings.backgroundHint}
          </p>
        </div>
      </section>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2.5 text-[12px] text-[#D6DCE8]"
        >
          {statusMessage}
        </div>
      )}

      {/* Maintenance Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
        <span className="text-[12px] text-[#7B8498]">Kova v0.1.0</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="btn-reset-config"
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
            className={`kova-pressable inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-medium ${
              confirmReset
                ? "border-[#FBBF24]/40 bg-[#FBBF24]/12 text-[#FBBF24]"
                : "border-white/[0.1] bg-white/[0.04] text-[#D6DCE8] hover:bg-white/[0.08]"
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
            className="kova-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#F87171]/25 bg-[#F87171]/10 px-3 py-2 text-[12px] font-medium text-[#F87171] hover:bg-[#F87171]/18"
          >
            <PowerIcon size={13} />
            {tr.systemSettings.quitButton}
          </button>
        </div>
      </section>
    </div>
  );
}
