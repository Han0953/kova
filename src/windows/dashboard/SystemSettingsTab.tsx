import { useState } from "react";
import { PowerIcon, RefreshIcon } from "@/components/icons/KovaIcons";
import { SpringSwitch } from "@/components/ui/Controls";
import type { KovaConfig, PartialKovaConfig } from "@/types/kova";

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
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleAutoStartToggle = async (autoStart: boolean) => {
    setStatusMessage(null);
    try {
      await onUpdateConfig({ system: { autoStart } });
      setStatusMessage(
        autoStart
          ? "Auto-Start aktif: saat PC menyala, Notch dan System Tray akan langsung berjalan di sesi background."
          : "Auto-Start dinonaktifkan."
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Gagal mengubah pengaturan Auto-Start."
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
    setStatusMessage("Seluruh pengaturan telah dikembalikan ke kondisi awal.");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
          Sistem & Perilaku Aplikasi
        </h1>
        <p className="mt-0.5 text-[12.5px] text-[#8E96A8]">
          Atur perilaku startup Windows, sesi background, dan pengelolaan
          aplikasi.
        </p>
      </div>

      {/* Auto-Start & Background Rules */}
      <section className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#11141B]">
        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-[13.5px] font-medium text-[#F3F5F9]">
              Jalankan Otomatis saat Windows Menyala (Auto-Start)
            </p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-[#7B8498]">
              Saat PC menyala, Kova langsung aktif di sesi background: jendela
              Dashboard tidak dibuka, sementara Notch dan System Tray langsung
              aktif otomatis.
            </p>
          </div>
          <SpringSwitch
            id="switch-system-autostart"
            checked={config.system.autoStart}
            ariaLabel="Aktifkan Auto-Start saat Windows menyala"
            onChange={handleAutoStartToggle}
          />
        </div>

        <div className="p-4">
          <p className="text-[13px] font-medium text-[#F3F5F9]">
            Mode Background (Tetap Berjalan saat Ditutup)
          </p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#7B8498]">
            Menekan tombol tutup (X) pada jendela Dashboard hanya menyembunyikan
            jendela ke background. Kova tetap hidup sampai kamu memilih{" "}
            <span className="text-[#D6DCE8]">Keluar dari Kova</span> di menu
            System Tray / tombol di bawah, atau menghentikan proses secara paksa
            melalui Task Manager.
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

      {/* Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
        <div>
          <p className="text-[13px] font-medium text-[#F3F5F9]">
            Pemeliharaan & Keluar Aplikasi
          </p>
          <p className="text-[11.5px] text-[#7B8498]">
            Kova v0.1.0 · Rust / Tauri 2 · Lokal 100% tanpa pelacakan
          </p>
        </div>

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
            {confirmReset ? "Klik lagi untuk Reset" : "Reset ke Default"}
          </button>

          <button
            type="button"
            data-testid="btn-quit-kova"
            onClick={onQuitApp}
            className="kova-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#F87171]/25 bg-[#F87171]/10 px-3 py-2 text-[12px] font-medium text-[#F87171] hover:bg-[#F87171]/18"
          >
            <PowerIcon size={13} />
            Keluar Penuh
          </button>
        </div>
      </section>
    </div>
  );
}
