import type { BatteryStatusKind, Language } from "@/types/kova";

export interface KovaTranslations {
  nav: {
    dashboard: string;
    notch: string;
    telemetry: string;
    system: string;
  };
  status: {
    bgActive: string;
    standby: string;
    on: string;
    off: string;
    live: string;
    loading: string;
  };
  window: {
    minimize: string;
    hideToBackground: string;
    hideTooltip: string;
  };
  overview: {
    title: string;
    notchCardTitle: string;
    notchActive: string;
    notchInactive: string;
    trayCardTitle: string;
    trayActive: string;
    trayInactive: string;
    previewTitle: string;
    previewLive: string;
    previewIdle: string;
    previewCompact: string;
    previewExpanded: string;
    batteryCard: string;
    networkCard: string;
    acPower: string;
    noBattery: string;
    mediaTitle: string;
    mediaEmpty: string;
    nowPlayingFallback: string;
  };
  notchSettings: {
    title: string;
    enableNotch: string;
    showIdle: string;
    autoHideFullscreen: string;
    positionSection: string;
    surfaceStyleLabel: string;
    styleObsidian: string;
    styleLiquidGlass: string;
    resetCenter: string;
    monitorLabel: string;
    primaryMonitorFallback: string;
    offsetX: string;
    offsetY: string;
    scale: string;
    ambientSection: string;
    glowModeLabel: string;
    modeAdaptive: string;
    modeNeutral: string;
    modeAccent: string;
    intensity: string;
    presets: {
      titanium: string;
      steel: string;
      emerald: string;
      sand: string;
    };
  };
  telemetrySettings: {
    title: string;
    enableTray: string;
    surfaceStyleLabel: string;
    styleSolid: string;
    styleLiquidGlass: string;
    metricsSection: string;
    pollingLabel: string;
    tempUnitLabel: string;
    secShort: string;
    diagnosticsTitle: string;
    diagGpuUsage: string;
    diagGpuTemp: string;
    diagCpuTemp: string;
    diagBatteryWatt: string;
    waitingData: string;
    previewTitle: string;
    metrics: {
      cpuUsage: string;
      cpuTemp: string;
      gpuUsage: string;
      gpuTemp: string;
      ramUsage: string;
      battery: string;
      network: string;
    };
  };
  systemSettings: {
    title: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    languageLabel: string;
    autoStartLabel: string;
    autoStartHint: string;
    autoStartEnabledMsg: string;
    autoStartDisabledMsg: string;
    autoStartErrorMsg: string;
    backgroundLabel: string;
    backgroundHint: string;
    resetButton: string;
    resetConfirm: string;
    resetDoneMsg: string;
    quitButton: string;
  };
  flyout: {
    openDashboardAria: string;
    quitAria: string;
    emptyTitle: string;
    emptyAction: string;
    battery: string;
    network: string;
    acPower: string;
    noBattery: string;
  };
  media: {
    prevAria: string;
    playAria: string;
    pauseAria: string;
    nextAria: string;
  };
  batteryStatus: Record<BatteryStatusKind, string>;
}

const EN: KovaTranslations = {
  nav: {
    dashboard: "Dashboard",
    notch: "Notch",
    telemetry: "Telemetry",
    system: "System",
  },
  status: {
    bgActive: "Background Active",
    standby: "Standby",
    on: "On",
    off: "Off",
    live: "Live",
    loading: "Loading",
  },
  window: {
    minimize: "Minimize",
    hideToBackground: "Hide to background",
    hideTooltip: "Close window (keeps running in background)",
  },
  overview: {
    title: "Dashboard",
    notchCardTitle: "Top-Center Notch",
    notchActive: "Active at top bezel",
    notchInactive: "Off",
    trayCardTitle: "System Tray",
    trayActive: "Active near taskbar",
    trayInactive: "Off",
    previewTitle: "Notch Preview",
    previewLive: "Live",
    previewIdle: "Idle",
    previewCompact: "Compact",
    previewExpanded: "Expanded",
    batteryCard: "Battery",
    networkCard: "Network",
    acPower: "AC Power",
    noBattery: "No battery",
    mediaTitle: "Now Playing",
    mediaEmpty: "Nothing playing",
    nowPlayingFallback: "Now playing",
  },
  notchSettings: {
    title: "Notch",
    enableNotch: "Enable Notch Overlay",
    showIdle: "Show Idle Notch",
    autoHideFullscreen: "Auto-Hide in Fullscreen",
    positionSection: "Position & Size",
    surfaceStyleLabel: "Notch Surface",
    styleObsidian: "Obsidian",
    styleLiquidGlass: "Liquid Glass",
    resetCenter: "Reset",
    monitorLabel: "Target Display",
    primaryMonitorFallback: "Primary Display",
    offsetX: "Horizontal Offset (X)",
    offsetY: "Vertical Offset (Y)",
    scale: "Scale",
    ambientSection: "Ambient Light",
    glowModeLabel: "Color Mode",
    modeAdaptive: "Adaptive",
    modeNeutral: "Neutral",
    modeAccent: "Accent",
    intensity: "Intensity",
    presets: {
      titanium: "Titanium",
      steel: "Steel",
      emerald: "Emerald",
      sand: "Warm Sand",
    },
  },
  telemetrySettings: {
    title: "Telemetry",
    enableTray: "Enable System Tray Icon",
    surfaceStyleLabel: "Tray Card Surface",
    styleSolid: "Standard",
    styleLiquidGlass: "Liquid Glass",
    metricsSection: "Tray Card Metrics",
    pollingLabel: "Refresh Interval",
    tempUnitLabel: "Temperature Unit",
    secShort: "s",
    diagnosticsTitle: "Sensor Sources",
    diagGpuUsage: "GPU Usage",
    diagGpuTemp: "GPU Temp",
    diagCpuTemp: "CPU Temp",
    diagBatteryWatt: "Battery Power",
    waitingData: "Waiting...",
    previewTitle: "Tray Card Preview",
    metrics: {
      cpuUsage: "CPU Usage",
      cpuTemp: "CPU Temperature",
      gpuUsage: "GPU Usage",
      gpuTemp: "GPU Temperature",
      ramUsage: "Memory (RAM)",
      battery: "Battery & Wattage",
      network: "Network Speed",
    },
  },
  systemSettings: {
    title: "System",
    themeLabel: "Appearance",
    themeDark: "Dark",
    themeLight: "Light",
    languageLabel: "Language",
    autoStartLabel: "Launch at Windows Startup",
    autoStartHint:
      "Starts Notch and System Tray directly in background without opening Dashboard.",
    autoStartEnabledMsg: "Auto-start enabled.",
    autoStartDisabledMsg: "Auto-start disabled.",
    autoStartErrorMsg: "Failed to update auto-start.",
    backgroundLabel: "Background Session",
    backgroundHint:
      "Closing the window hides it to background. Quit completely from the System Tray menu.",
    resetButton: "Reset Defaults",
    resetConfirm: "Click again to confirm",
    resetDoneMsg: "Settings restored to defaults.",
    quitButton: "Quit Kova",
  },
  flyout: {
    openDashboardAria: "Open Dashboard",
    quitAria: "Quit Kova",
    emptyTitle: "No metrics enabled",
    emptyAction: "Configure Metrics",
    battery: "Battery",
    network: "Network",
    acPower: "AC Power",
    noBattery: "Desktop",
  },
  media: {
    prevAria: "Previous track",
    playAria: "Play",
    pauseAria: "Pause",
    nextAria: "Next track",
  },
  batteryStatus: {
    charging: "Charging",
    discharging: "Discharging",
    full: "Full",
    pluggedIn: "Plugged in",
  },
};

const ID: KovaTranslations = {
  nav: {
    dashboard: "Dashboard",
    notch: "Notch",
    telemetry: "Telemetry",
    system: "Sistem",
  },
  status: {
    bgActive: "Background Aktif",
    standby: "Standby",
    on: "Aktif",
    off: "Mati",
    live: "Live",
    loading: "Memuat",
  },
  window: {
    minimize: "Perkecil",
    hideToBackground: "Sembunyikan ke background",
    hideTooltip: "Tutup jendela (tetap jalan di background)",
  },
  overview: {
    title: "Dashboard",
    notchCardTitle: "Top-Center Notch",
    notchActive: "Aktif di tepi atas layar",
    notchInactive: "Mati",
    trayCardTitle: "System Tray",
    trayActive: "Aktif di dekat taskbar",
    trayInactive: "Mati",
    previewTitle: "Pratinjau Notch",
    previewLive: "Live",
    previewIdle: "Idle",
    previewCompact: "Compact",
    previewExpanded: "Expanded",
    batteryCard: "Baterai",
    networkCard: "Jaringan",
    acPower: "Daya AC",
    noBattery: "Tanpa baterai",
    mediaTitle: "Sedang Diputar",
    mediaEmpty: "Tidak ada media",
    nowPlayingFallback: "Sedang diputar",
  },
  notchSettings: {
    title: "Notch",
    enableNotch: "Aktifkan Overlay Notch",
    showIdle: "Tampilkan Poni saat Idle",
    autoHideFullscreen: "Auto-Hide saat Fullscreen",
    positionSection: "Posisi & Ukuran",
    surfaceStyleLabel: "Tampilan Notch",
    styleObsidian: "Obsidian",
    styleLiquidGlass: "Liquid Glass",
    resetCenter: "Reset",
    monitorLabel: "Monitor Target",
    primaryMonitorFallback: "Monitor Utama",
    offsetX: "Offset Horizontal (X)",
    offsetY: "Offset Vertikal (Y)",
    scale: "Skala",
    ambientSection: "Ambient Light",
    glowModeLabel: "Mode Warna",
    modeAdaptive: "Adaptif",
    modeNeutral: "Netral",
    modeAccent: "Aksen",
    intensity: "Intensitas",
    presets: {
      titanium: "Titanium",
      steel: "Baja",
      emerald: "Zamrud",
      sand: "Pasir Hangat",
    },
  },
  telemetrySettings: {
    title: "Telemetry",
    enableTray: "Aktifkan Ikon System Tray",
    surfaceStyleLabel: "Tampilan Kartu Tray",
    styleSolid: "Standar",
    styleLiquidGlass: "Liquid Glass",
    metricsSection: "Metrik Kartu Tray",
    pollingLabel: "Interval Pembaruan",
    tempUnitLabel: "Satuan Suhu",
    secShort: "dtk",
    diagnosticsTitle: "Sumber Sensor",
    diagGpuUsage: "GPU Usage",
    diagGpuTemp: "Suhu GPU",
    diagCpuTemp: "Suhu CPU",
    diagBatteryWatt: "Daya Baterai",
    waitingData: "Menunggu...",
    previewTitle: "Pratinjau Kartu Tray",
    metrics: {
      cpuUsage: "CPU Usage",
      cpuTemp: "Suhu CPU",
      gpuUsage: "GPU Usage",
      gpuTemp: "Suhu GPU",
      ramUsage: "Memori (RAM)",
      battery: "Baterai & Watt",
      network: "Kecepatan Jaringan",
    },
  },
  systemSettings: {
    title: "Sistem",
    themeLabel: "Tema Tampilan",
    themeDark: "Gelap",
    themeLight: "Terang",
    languageLabel: "Bahasa",
    autoStartLabel: "Jalankan saat Windows Menyala",
    autoStartHint:
      "Mengaktifkan Notch dan System Tray di background tanpa membuka Dashboard.",
    autoStartEnabledMsg: "Auto-start diaktifkan.",
    autoStartDisabledMsg: "Auto-start dinonaktifkan.",
    autoStartErrorMsg: "Gagal mengubah pengaturan auto-start.",
    backgroundLabel: "Sesi Background",
    backgroundHint:
      "Menutup jendela hanya menyembunyikannya ke background. Keluar penuh melalui menu System Tray.",
    resetButton: "Reset Default",
    resetConfirm: "Klik lagi untuk konfirmasi",
    resetDoneMsg: "Pengaturan dikembalikan ke awal.",
    quitButton: "Keluar dari Kova",
  },
  flyout: {
    openDashboardAria: "Buka Dashboard",
    quitAria: "Keluar dari Kova",
    emptyTitle: "Belum ada metrik aktif",
    emptyAction: "Atur Metrik",
    battery: "Baterai",
    network: "Jaringan",
    acPower: "Daya AC",
    noBattery: "Desktop",
  },
  media: {
    prevAria: "Lagu sebelumnya",
    playAria: "Putar",
    pauseAria: "Jeda",
    nextAria: "Lagu berikutnya",
  },
  batteryStatus: {
    charging: "Mengisi",
    discharging: "Dipakai",
    full: "Penuh",
    pluggedIn: "Terhubung AC",
  },
};

export function getTranslations(language: Language): KovaTranslations {
  return language === "id" ? ID : EN;
}
