import { SpringSwitch } from "@/components/ui/Controls";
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

const METRIC_ITEMS: {
  key: keyof VisibleMetrics;
  label: string;
  desc: string;
}[] = [
  {
    key: "cpuUsage",
    label: "CPU Usage (%)",
    desc: "Persentase beban prosesor real-time.",
  },
  {
    key: "cpuTemp",
    label: "Suhu CPU (°C / °F)",
    desc: "Tampil bila diekspos sensor perangkat / bridge lokal.",
  },
  {
    key: "gpuUsage",
    label: "GPU Usage (%)",
    desc: "Utilitas mesin 3D GPU via Windows PDH.",
  },
  {
    key: "gpuTemp",
    label: "Suhu GPU / APU",
    desc: "Pembacaan native driver AMD ADL / NVIDIA NVML.",
  },
  {
    key: "ramUsage",
    label: "RAM Usage (% & GB)",
    desc: "Kapasitas memori aktif dibanding total RAM.",
  },
  {
    key: "battery",
    label: "Baterai (% & Daya Watt)",
    desc: "Persentase, status pengisian, dan arus daya Watt real-time.",
  },
  {
    key: "network",
    label: "Kecepatan Jaringan (Down & Up)",
    desc: "Trafik unduh & unggah lintas adaptor jaringan aktif.",
  },
];

export function TelemetrySettingsTab({
  config,
  snapshot,
  onUpdateConfig,
}: TelemetrySettingsTabProps) {
  const t = config.telemetry;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
          Pengaturan Telemetry
        </h1>
        <p className="mt-0.5 text-[12.5px] text-[#8E96A8]">
          Pilih metrik yang tampil pada kartu popup System Tray dan atur
          interval pembaruan sensor.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left column: Controls */}
        <div className="space-y-4 lg:col-span-7">
          {/* Tray activation */}
          <section className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
            <div>
              <p className="text-[13.5px] font-medium text-[#F3F5F9]">
                Aktifkan Ikon System Tray
              </p>
              <p className="text-[11.5px] text-[#7B8498]">
                Tampilkan ikon Kova di dekat taskbar / Show hidden icons untuk
                membuka popup telemetry.
              </p>
            </div>
            <SpringSwitch
              checked={t.trayEnabled}
              ariaLabel="Aktifkan Ikon System Tray"
              onChange={(trayEnabled) => {
                onUpdateConfig({ telemetry: { trayEnabled } }).catch(() => {});
              }}
            />
          </section>

          {/* Visible metrics checklist */}
          <section className="rounded-2xl border border-white/[0.08] bg-[#11141B]">
            <div className="border-b border-white/[0.06] px-4 py-3">
              <h2 className="text-[13px] font-semibold text-[#F3F5F9]">
                Metrik di Kartu Popup Tray
              </h2>
              <p className="text-[11px] text-[#7B8498]">
                Hanya sensor yang diaktifkan di bawah yang ditampilkan pada
                Flyout Card.
              </p>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {METRIC_ITEMS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#F3F5F9]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#7B8498]">{item.desc}</p>
                  </div>
                  <SpringSwitch
                    checked={t.visibleMetrics[item.key]}
                    ariaLabel={`Tampilkan ${item.label}`}
                    onChange={(val) => {
                      onUpdateConfig({
                        telemetry: { visibleMetrics: { [item.key]: val } },
                      }).catch(() => {});
                    }}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Polling & Temp unit */}
          <section className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-[12.5px] font-medium text-[#D6DCE8]">
                Interval Pembaruan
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
                      {ms / 1000} dtk
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-[12.5px] font-medium text-[#D6DCE8]">
                Satuan Suhu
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
            <h2 className="text-[12.5px] font-semibold text-[#F3F5F9]">
              Diagnostik Sumber Sensor Perangkat
            </h2>
            <dl className="mt-2.5 space-y-1.5 text-[11.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">GPU Utilization</dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.gpuUsageSource ?? "Menunggu data..."}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">Suhu GPU / APU</dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.gpuTempSource ?? "Menunggu data..."}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">Suhu CPU</dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.cpuTempSource ?? "Menunggu data..."}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#7B8498]">Daya Baterai (Watt)</dt>
                <dd className="text-right text-[#D6DCE8]">
                  {snapshot?.diagnostics.batteryWattSource ?? "Menunggu data..."}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        {/* Right column: Live Flyout Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-0 rounded-2xl border border-white/[0.08] bg-[#0D1017] p-4">
            <p className="text-[12px] font-semibold text-[#D6DCE8]">
              Pratinjau Langsung Kartu Tray
            </p>
            <p className="mt-0.5 mb-4 text-[11px] text-[#7B8498]">
              Perubahan centang metrik langsung terlihat di sini dan di popup
              taskbar.
            </p>
            <div className="flex justify-center">
              <TelemetryCardView
                config={t}
                snapshot={snapshot}
                previewMode
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
