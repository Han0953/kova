import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { kovaBridge } from "@/lib/kovaBridge";
import {
  DEFAULT_CONFIG,
  type KovaConfig,
  type MediaState,
  type MonitorInfo,
  type PartialKovaConfig,
  type TelemetrySnapshot,
} from "@/types/kova";

export function useKovaConfig() {
  const [config, setConfig] = useState<KovaConfig>(DEFAULT_CONFIG);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    let unlisten: (() => void) | undefined;

    kovaBridge
      .getConfig()
      .then((cfg) => {
        if (mounted) {
          setConfig(cfg);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (mounted) setLoaded(true);
      });

    kovaBridge
      .onConfigUpdated((next) => {
        if (mounted) setConfig(next);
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

  const updateConfig = async (partial: PartialKovaConfig) => {
    const updated = await kovaBridge.updateConfig(partial);
    setConfig(updated);
    return updated;
  };

  const resetConfig = async () => {
    const updated = await kovaBridge.resetConfig();
    setConfig(updated);
    return updated;
  };

  return { config, loaded, updateConfig, resetConfig };
}

export function useKovaMedia() {
  const [media, setMedia] = useState<MediaState | null>(null);

  useEffect(() => {
    let mounted = true;
    let unlisten: (() => void) | undefined;

    kovaBridge
      .getMediaState()
      .then((initial) => {
        if (mounted) setMedia(initial);
      })
      .catch(() => {});

    kovaBridge
      .onMediaUpdated((next) => {
        if (mounted) setMedia(next);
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

  return media;
}

export function useKovaTelemetry(historyLength = 30) {
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot | null>(null);
  const [history, setHistory] = useState<TelemetrySnapshot[]>([]);

  useEffect(() => {
    let mounted = true;
    let unlisten: (() => void) | undefined;

    const pushSnap = (snap: TelemetrySnapshot) => {
      setSnapshot(snap);
      setHistory((prev) => {
        const next = [...prev, snap];
        return next.length > historyLength
          ? next.slice(next.length - historyLength)
          : next;
      });
    };

    kovaBridge
      .getTelemetrySnapshot()
      .then((initial) => {
        if (mounted && initial) pushSnap(initial);
      })
      .catch(() => {});

    kovaBridge
      .onTelemetryUpdated((next) => {
        if (mounted) pushSnap(next);
      })
      .then((fn) => {
        if (mounted) unlisten = fn;
        else fn();
      });

    return () => {
      mounted = false;
      unlisten?.();
    };
  }, [historyLength]);

  return { snapshot, history };
}

export function useMonitors() {
  const [monitors, setMonitors] = useState<MonitorInfo[]>([]);

  useEffect(() => {
    let mounted = true;
    kovaBridge
      .getMonitors()
      .then((list) => {
        if (mounted) setMonitors(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return monitors;
}

// Re-export motion reference cleanly so consumers share identical spring presets
export const KOVA_SPRINGS = {
  notchMorph: { type: "spring" as const, bounce: 0.14, duration: 0.38 },
  settle: { type: "spring" as const, bounce: 0, duration: 0.28 },
  tabIndicator: { type: "spring" as const, stiffness: 420, damping: 34 },
  switchKnob: { type: "spring" as const, stiffness: 520, damping: 34 },
};

export { motion };
