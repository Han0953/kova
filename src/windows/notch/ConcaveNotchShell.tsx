import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  MusicNoteIcon,
  NextTrackIcon,
  PauseIcon,
  PlayIcon,
  PrevTrackIcon,
} from "@/components/icons/KovaIcons";
import { KOVA_SPRINGS } from "@/hooks/useKova";
import { extractAmbientRgbFromImage } from "@/lib/colorExtract";
import {
  formatDuration,
  hexToRgbTuple,
  interpolateMediaPosition,
} from "@/lib/formatters";
import type {
  InteractiveRect,
  MediaAction,
  MediaState,
  NotchConfig,
} from "@/types/kova";

export type NotchVisualState = "hidden" | "idle" | "compact" | "expanded";

interface ConcaveNotchShellProps {
  config: NotchConfig;
  media: MediaState | null;
  isFullscreen?: boolean;
  forcedState?: "idle" | "compact" | "expanded";
  previewMode?: boolean;
  onMediaControl: (action: MediaAction) => void;
  onInteractiveRectChange?: (rect: InteractiveRect) => void;
}

const CANVAS_WIDTH = 460;

const STATE_DIMENSIONS: Record<
  Exclude<NotchVisualState, "hidden">,
  { width: number; height: number; radius: number }
> = {
  idle: { width: 138, height: 22, radius: 13 },
  compact: { width: 268, height: 34, radius: 16 },
  expanded: { width: 376, height: 140, radius: 22 },
};

export function ConcaveNotchShell({
  config,
  media,
  isFullscreen = false,
  forcedState,
  previewMode = false,
  onMediaControl,
  onInteractiveRectChange,
}: ConcaveNotchShellProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [ambientRgb, setAmbientRgb] = useState("203, 213, 225");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const rimLightRef = useRef<HTMLDivElement | null>(null);
  const surfaceBloomRef = useRef<HTMLDivElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const pointerCoordsRef = useRef({ x: 0, y: 0 });
  const renderCountRef = useRef(0);
  renderCountRef.current += 1;

  const hasMedia = media !== null && media.status !== "stopped";
  const isPlaying = media?.status === "playing";

  // Resolve visual state cleanly
  let visualState: NotchVisualState;
  if (!previewMode && config.autoHideFullscreen && isFullscreen) {
    visualState = "hidden";
  } else if (forcedState) {
    visualState = forcedState;
  } else if (hasMedia) {
    visualState = hovered ? "expanded" : "compact";
  } else if (config.showIdlePill || previewMode) {
    visualState = "idle";
  } else {
    visualState = "hidden";
  }

  // Extract subtle album ambient color when in adaptive mode
  useEffect(() => {
    let active = true;
    if (config.glowMode === "neutral") {
      setAmbientRgb("214, 222, 235");
      return;
    }
    if (config.glowMode === "accent") {
      setAmbientRgb(hexToRgbTuple(config.glowAccent));
      return;
    }
    if (media?.thumbnailDataUrl) {
      extractAmbientRgbFromImage(media.thumbnailDataUrl).then((rgb) => {
        if (active) setAmbientRgb(rgb);
      });
    } else {
      setAmbientRgb("203, 213, 225");
    }
    return () => {
      active = false;
    };
  }, [config.glowMode, config.glowAccent, media?.thumbnailDataUrl]);

  // Smooth local progress interpolation only when expanded & playing
  useEffect(() => {
    if (visualState !== "expanded" || !isPlaying) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, [visualState, isPlaying]);

  // Clean up timers & rAF on unmount
  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  const scale = previewMode ? 1 : config.scale;
  const baseDim =
    visualState === "hidden"
      ? STATE_DIMENSIONS.idle
      : STATE_DIMENSIONS[visualState];

  // Subtle physical hover breath even in idle state so the notch feels alive
  const targetWidth =
    (visualState === "idle" && hovered ? baseDim.width + 8 : baseDim.width) *
    scale;
  const targetHeight =
    (visualState === "idle" && hovered ? baseDim.height + 3 : baseDim.height) *
    scale;
  const targetRadius = baseDim.radius * scale;

  // Report active interactive bounding rect to Rust hit-test loop for click-through outside notch
  useEffect(() => {
    if (!onInteractiveRectChange || previewMode) return;
    if (visualState === "hidden") {
      onInteractiveRectChange({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }
    const earWidth = 14;
    const totalW = targetWidth + earWidth * 2;
    const x = Math.max(0, (CANVAS_WIDTH - totalW) / 2);
    onInteractiveRectChange({
      x,
      y: 0,
      width: totalW,
      height: targetHeight,
    });
  }, [
    visualState,
    targetWidth,
    targetHeight,
    onInteractiveRectChange,
    previewMode,
  ]);

  const handlePointerEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHovered(true);
  };

  const handlePointerLeave = () => {
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 150);
  };

  // Zero-re-render, zero-inherited-CSS-var cursor ambient light tracker
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!config.glowEnabled || !shellRef.current) return;
    const rect = shellRef.current.getBoundingClientRect();
    pointerCoordsRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const { x, y } = pointerCoordsRef.current;
      const intensity = config.glowIntensity;
      const rimAlpha = Math.min(0.62, 0.24 + intensity * 0.36);
      const bloomAlpha = Math.min(0.16, 0.04 + intensity * 0.11);

      if (rimLightRef.current) {
        rimLightRef.current.style.background = `radial-gradient(115px circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(${ambientRgb}, ${rimAlpha.toFixed(3)}), rgba(${ambientRgb}, 0.06) 52%, transparent 78%)`;
      }
      if (surfaceBloomRef.current) {
        surfaceBloomRef.current.style.background = `radial-gradient(140px circle at ${x.toFixed(1)}px ${y.toFixed(1)}px, rgba(${ambientRgb}, ${bloomAlpha.toFixed(3)}), transparent 72%)`;
      }
    });
  };

  const currentPosSecs = interpolateMediaPosition(media, nowMs);
  const progressRatio =
    media && media.durationSecs > 0
      ? Math.max(0, Math.min(1, currentPosSecs / media.durationSecs))
      : 0;

  const morphTransition = shouldReduceMotion
    ? { duration: 0.16 }
    : KOVA_SPRINGS.notchMorph;

  return (
    <div
      className="relative flex w-full justify-center"
      data-testid="notch-stage"
      data-visual-state={visualState}
      data-render-count={renderCountRef.current}
    >
      <motion.div
        ref={shellRef}
        data-testid="kova-notch-shell"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        initial={false}
        animate={{
          width: targetWidth,
          height: targetHeight,
          y: visualState === "hidden" ? -targetHeight - 16 : 0,
          opacity: visualState === "hidden" ? 0 : 1,
          borderBottomLeftRadius: targetRadius,
          borderBottomRightRadius: targetRadius,
        }}
        transition={morphTransition}
        className="relative select-none bg-[#050507] text-[#F3F5F9]"
        style={{
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          filter:
            visualState === "expanded"
              ? "drop-shadow(0 14px 28px rgba(0, 0, 0, 0.52))"
              : visualState === "compact"
                ? "drop-shadow(0 6px 14px rgba(0, 0, 0, 0.4))"
                : "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.35))",
        }}
      >
        {/* Left Bezel-Merged Concave Shoulder (MacBook Notch Ear) */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -left-[13.5px]"
        >
          <path
            d="M 0 0 L 14 0 L 14 14 C 14 6.27 7.73 0 0 0 Z"
            fill="#050507"
          />
        </svg>

        {/* Right Bezel-Merged Concave Shoulder (MacBook Notch Ear) */}
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -right-[13.5px]"
        >
          <path
            d="M 0 0 L 14 0 C 6.27 0 0 6.27 0 14 Z"
            fill="#050507"
          />
        </svg>

        {/* Subtle resting hairline bottom contour so the obsidian shell stays crisp on dark wallpapers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border-x border-b border-white/[0.09]"
          style={{
            borderBottomLeftRadius: "inherit",
            borderBottomRightRadius: "inherit",
          }}
        />

        {/* Leaf Layer 1: Razor-thin Cursor Ambient Rim Light (0 React re-renders on pointermove) */}
        <div
          ref={rimLightRef}
          data-testid="notch-ambient-rim"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            borderBottomLeftRadius: "inherit",
            borderBottomRightRadius: "inherit",
            padding: "1px",
            paddingTop: "0px",
            opacity: config.glowEnabled && hovered ? 1 : 0,
            transition: "opacity 220ms cubic-bezier(0.23, 1, 0.32, 1)",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
            background: `radial-gradient(110px circle at 50% 100%, rgba(${ambientRgb}, 0.38), transparent 72%)`,
          }}
        />

        {/* Leaf Layer 2: Soft Interior Surface Ambient Bloom */}
        <div
          ref={surfaceBloomRef}
          data-testid="notch-ambient-bloom"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{
            borderBottomLeftRadius: "inherit",
            borderBottomRightRadius: "inherit",
            opacity: config.glowEnabled && hovered ? 1 : 0,
            transition: "opacity 240ms cubic-bezier(0.23, 1, 0.32, 1)",
            background: `radial-gradient(130px circle at 50% 90%, rgba(${ambientRgb}, 0.10), transparent 72%)`,
          }}
        />

        {/* Content Viewport */}
        <div
          className="relative z-10 h-full w-full overflow-hidden"
          style={{
            borderBottomLeftRadius: "inherit",
            borderBottomRightRadius: "inherit",
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visualState === "idle" && (
              <motion.div
                key="notch-idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="flex h-full w-full items-center justify-center"
              >
                {/* Micro subtle hardware sensor dot on hover */}
                <span
                  aria-hidden="true"
                  className="h-[3px] w-7 rounded-full transition-opacity duration-200"
                  style={{
                    backgroundColor: `rgba(${ambientRgb}, ${hovered ? 0.32 : 0.12})`,
                  }}
                />
              </motion.div>
            )}

            {visualState === "compact" && media && (
              <motion.div
                key="notch-compact"
                initial={{ opacity: 0, filter: "blur(2px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(2px)" }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                className="flex h-full w-full items-center justify-between gap-2.5 px-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {media.thumbnailDataUrl ? (
                    <img
                      src={media.thumbnailDataUrl}
                      alt={media.title}
                      width={20}
                      height={20}
                      className="h-5 w-5 shrink-0 rounded-[5px] object-cover ring-1 ring-white/12"
                    />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-white/8 text-[#A1A8B8]">
                      <MusicNoteIcon size={12} />
                    </span>
                  )}
                  <span
                    data-testid="notch-compact-title"
                    className="truncate text-[12px] font-medium tracking-[-0.01em] text-[#F3F5F9]/92"
                  >
                    {media.title}
                  </span>
                </div>

                {/* Live Audio Equalizer */}
                <div
                  aria-hidden="true"
                  className="flex h-3.5 shrink-0 items-end gap-[2.5px] pr-0.5"
                >
                  {[0, 1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      data-bar={bar}
                      data-playing={isPlaying ? "true" : "false"}
                      className="kova-eq-bar block h-full w-[2.5px] rounded-full"
                      style={{
                        backgroundColor: isPlaying
                          ? `rgba(${ambientRgb}, 0.88)`
                          : "rgba(161, 168, 184, 0.38)",
                        transform: isPlaying ? undefined : "scaleY(0.28)",
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {visualState === "expanded" && media && (
              <motion.div
                key="notch-expanded"
                initial={{ opacity: 0, scale: 0.96, filter: "blur(2px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, scale: 0.97, filter: "blur(2px)" }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className="flex h-full w-full flex-col justify-between px-4 pt-3 pb-3"
              >
                {/* Row 1: Artwork + Metadata + Source App */}
                <div className="flex items-center gap-3">
                  <div className="relative h-[50px] w-[50px] shrink-0">
                    {media.thumbnailDataUrl ? (
                      <img
                        src={media.thumbnailDataUrl}
                        alt={media.title}
                        width={50}
                        height={50}
                        className="h-[50px] w-[50px] rounded-[11px] object-cover ring-1 ring-white/14"
                      />
                    ) : (
                      <div className="flex h-[50px] w-[50px] items-center justify-center rounded-[11px] bg-white/[0.06] text-[#A1A8B8] ring-1 ring-white/10">
                        <MusicNoteIcon size={20} />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        data-testid="notch-expanded-title"
                        className="truncate text-[13.5px] font-semibold tracking-[-0.015em] text-[#F3F5F9]"
                      >
                        {media.title}
                      </p>
                      <span className="shrink-0 rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-[#A1A8B8]">
                        {media.sourceApp}
                      </span>
                    </div>
                    <p
                      data-testid="notch-expanded-artist"
                      className="mt-0.5 truncate text-[11.5px] text-[#A1A8B8]"
                    >
                      {media.artist || media.album || "Sedang diputar"}
                    </p>
                  </div>
                </div>

                {/* Row 2: Progress Bar */}
                <div className="flex items-center gap-2.5">
                  <span className="kova-tabular w-8 text-[10.5px] text-[#8E96A8]">
                    {formatDuration(currentPosSecs)}
                  </span>
                  <div className="relative h-[3.5px] flex-1 overflow-hidden rounded-full bg-white/12">
                    <div
                      className="h-full origin-left rounded-full"
                      style={{
                        width: "100%",
                        transform: `scaleX(${progressRatio})`,
                        backgroundColor: `rgba(${ambientRgb}, 0.88)`,
                        transition: "transform 240ms linear",
                      }}
                    />
                  </div>
                  <span className="kova-tabular w-8 text-right text-[10.5px] text-[#8E96A8]">
                    {media.durationSecs > 0
                      ? formatDuration(media.durationSecs)
                      : "--:--"}
                  </span>
                </div>

                {/* Row 3: Playback Transport Controls */}
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    aria-label="Lagu sebelumnya"
                    disabled={!media.canPrev}
                    onClick={() => onMediaControl("prev")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-[#C7CEDB] hover:bg-white/10 hover:text-white disabled:opacity-35"
                  >
                    <PrevTrackIcon size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label={isPlaying ? "Jeda media" : "Putar media"}
                    data-testid="notch-play-pause"
                    disabled={!media.canPlayPause}
                    onClick={() => onMediaControl("play_pause")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.12] text-[#F3F5F9] ring-1 ring-white/14 hover:bg-white/[0.2] disabled:opacity-35"
                  >
                    {isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                  </button>

                  <button
                    type="button"
                    aria-label="Lagu berikutnya"
                    disabled={!media.canNext}
                    onClick={() => onMediaControl("next")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-[#C7CEDB] hover:bg-white/10 hover:text-white disabled:opacity-35"
                  >
                    <NextTrackIcon size={15} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
