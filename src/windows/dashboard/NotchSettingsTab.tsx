import { RefreshIcon } from "@/components/icons/KovaIcons";
import { PrecisionSlider, SpringSwitch } from "@/components/ui/Controls";
import type {
  GlowMode,
  KovaConfig,
  MonitorInfo,
  PartialKovaConfig,
} from "@/types/kova";

interface NotchSettingsTabProps {
  config: KovaConfig;
  monitors: MonitorInfo[];
  onUpdateConfig: (partial: PartialKovaConfig) => Promise<KovaConfig>;
}

const ACCENT_PRESETS = [
  { label: "Perak Titanium", hex: "#CBD5E1" },
  { label: "Baja Biru", hex: "#93C5FD" },
  { label: "Zamrud Halus", hex: "#6EE7B7" },
  { label: "Pasir Hangat", hex: "#E5C199" },
];

export function NotchSettingsTab({
  config,
  monitors,
  onUpdateConfig,
}: NotchSettingsTabProps) {
  const n = config.notch;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#F3F5F9]">
          Pengaturan Notch
        </h1>
        <p className="mt-0.5 text-[12.5px] text-[#8E96A8]">
          Sesuaikan posisi, ukuran, perilaku layar penuh, dan ambient light
          interaktif poni tengah atas.
        </p>
      </div>

      {/* Behavior Card */}
      <section className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#11141B]">
        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-[13.5px] font-medium text-[#F3F5F9]">
              Aktifkan Overlay Notch
            </p>
            <p className="text-[11.5px] text-[#7B8498]">
              Tampilkan poni menyatu di bagian tengah atas layar.
            </p>
          </div>
          <SpringSwitch
            checked={n.enabled}
            ariaLabel="Aktifkan Overlay Notch"
            onChange={(enabled) => {
              onUpdateConfig({ notch: { enabled } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-[13.5px] font-medium text-[#F3F5F9]">
              Tampilkan Poni Hitam saat Idle
            </p>
            <p className="text-[11.5px] text-[#7B8498]">
              Saat tidak ada media diputar, poni tetap menyatu tipis di tepi
              atas ala MacBook.
            </p>
          </div>
          <SpringSwitch
            checked={n.showIdlePill}
            ariaLabel="Tampilkan Poni Hitam saat Idle"
            onChange={(showIdlePill) => {
              onUpdateConfig({ notch: { showIdlePill } }).catch(() => {});
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-[13.5px] font-medium text-[#F3F5F9]">
              Auto-Hide saat Fullscreen
            </p>
            <p className="text-[11.5px] text-[#7B8498]">
              Sembunyikan Notch otomatis saat menonton video layar penuh atau
              bermain game.
            </p>
          </div>
          <SpringSwitch
            checked={n.autoHideFullscreen}
            ariaLabel="Auto-Hide saat Fullscreen"
            onChange={(autoHideFullscreen) => {
              onUpdateConfig({ notch: { autoHideFullscreen } }).catch(() => {});
            }}
          />
        </div>
      </section>

      {/* Positioning & Scale */}
      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#F3F5F9]">
              Posisi & Dimensi
            </h2>
            <p className="text-[11.5px] text-[#7B8498]">
              Geser halus agar pas dengan kamera laptop atau tata letak
              monitor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateConfig({
                notch: { offsetX: 0, offsetY: 0, scale: 1.0 },
              }).catch(() => {});
            }}
            className="kova-pressable inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-[11.5px] font-medium text-[#D6DCE8] hover:bg-white/[0.08]"
          >
            <RefreshIcon size={13} />
            Reset Tengah
          </button>
        </div>

        <div>
          <label
            htmlFor="notch-monitor-select"
            className="mb-1.5 block text-[12.5px] font-medium text-[#D6DCE8]"
          >
            Monitor Target
          </label>
          <select
            id="notch-monitor-select"
            value={n.monitorId}
            onChange={(e) => {
              onUpdateConfig({
                notch: { monitorId: e.target.value },
              }).catch(() => {});
            }}
            className="w-full rounded-xl border border-white/[0.1] bg-[#0B0D12] px-3 py-2 text-[12.5px] text-[#F3F5F9] hover:border-white/[0.2]"
          >
            {monitors.length === 0 ? (
              <option value="primary">Monitor Utama</option>
            ) : (
              monitors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.width}×{m.height}, {Math.round(m.scaleFactor * 100)}
                  %)
                </option>
              ))
            )}
          </select>
        </div>

        <PrecisionSlider
          label="Offset Horizontal (X)"
          hint="Negatif menggeser ke kiri, positif ke kanan dari titik tengah."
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
          label="Offset Vertikal (Y)"
          hint="Biarkan 0 px agar poni menyatu langsung ke tepi atas layar."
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
          label="Skala Ukuran Notch"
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
      <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#11141B] p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#F3F5F9]">
              Ambient Light Interaktif
            </h2>
            <p className="text-[11.5px] text-[#7B8498]">
              Cahaya tepi tipis mengikuti gerak kursor saat diarahkan ke Island.
            </p>
          </div>
          <SpringSwitch
            checked={n.glowEnabled}
            ariaLabel="Aktifkan Ambient Light Interaktif"
            onChange={(glowEnabled) => {
              onUpdateConfig({ notch: { glowEnabled } }).catch(() => {});
            }}
          />
        </div>

        <div className={n.glowEnabled ? "space-y-4" : "space-y-4 opacity-45"}>
          <div>
            <span className="mb-2 block text-[12.5px] font-medium text-[#D6DCE8]">
              Mode Warna Cahaya
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "adaptive",
                    title: "Adaptif Album",
                    desc: "Mengikuti warna sampul lagu",
                  },
                  {
                    id: "neutral",
                    title: "Perak Netral",
                    desc: "Pendaran perak halus",
                  },
                  {
                    id: "accent",
                    title: "Aksen Pilihan",
                    desc: "Warna tetap pilihanmu",
                  },
                ] as { id: GlowMode; title: string; desc: string }[]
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
                    className={`kova-pressable rounded-xl border p-2.5 text-left transition-colors ${
                      selected
                        ? "border-white/26 bg-white/[0.09]"
                        : "border-white/[0.07] bg-[#0B0D12] hover:border-white/[0.15]"
                    }`}
                  >
                    <p className="text-[12px] font-medium text-[#F3F5F9]">
                      {mode.title}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-[#7B8498]">
                      {mode.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {n.glowMode === "accent" && (
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((preset) => {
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
                        ? "border-white/30 bg-white/[0.1] text-[#F3F5F9]"
                        : "border-white/[0.08] bg-[#0B0D12] text-[#A1A8B8]"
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
            label="Intensitas Ambient Light"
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
