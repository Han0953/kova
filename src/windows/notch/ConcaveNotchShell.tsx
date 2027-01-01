import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  MusicNoteIcon,
  NextTrackIcon,
  PauseIcon,
  PlayIcon,
  PrevTrackIcon,
} from "@/components/icons/KovaIcons";
import { getTranslations } from "@/i18n/translations";
import { extractAmbientRgbFromImage } from "@/lib/colorExtract";
import {
  formatDuration,
  hexToRgbTuple,
  interpolateMediaPosition,
} from "@/lib/formatters";
import type {
  InteractiveRect,
  Language,
  MediaAction,
  MediaState,
  NotchConfig,
} from "@/types/kova";

export type NotchVisualState = "hidden" | "idle" | "compact" | "expanded";

interface ConcaveNotchShellProps {
  config: NotchConfig;
  media: MediaState | null;
  language?: Language;
  isFullscreen?: boolean;
  forcedState?: "idle" | "compact" | "expanded";
  previewMode?: boolean;
  onMediaControl: (action: MediaAction) => void;
  onInteractiveRectChange?: (rect: InteractiveRect) => void;
}

const CANVAS_WIDTH = 460;
const EAR_RADIUS = 12;
const BEZIER_K = 0.55228475;

const STATE_DIMENSIONS: Record<
  Exclude<NotchVisualState, "hidden">,
  { width: number; height: number; radius: number }
> = {
  idle: { width: 136, height: 24, radius: 12 },
  compact: { width: 268, height: 36, radius: 16 },
  expanded: { width: 380, height: 144, radius: 24 },
};

/**
 * Builds ONE continuous, seam-free SVG silhouette combining the left concave bezel ear,
 * bottom rounded corners, and right concave bezel ear into a single closed obsidian path.
 */
export function buildUnifiedNotchFillPath(
  w: number,
  h: number,
  r: number,
  e = EAR_RADIUS
): string {
  const safeW = Math.max(40, w);
  const safeH = Math.max(e * 2, h);
  const effR = Math.max(6, Math.min(r, safeH - e, safeW / 2));
  const cE = e * BEZIER_K;
  const cR = effR * BEZIER_K;
  const totalW = safeW + e * 2;

  return [
    `M 0 0`,
    `C ${cE.toFixed(2)} 0 ${e.toFixed(2)} ${(e - cE).toFixed(2)} ${e.toFixed(2)} ${e.toFixed(2)}`,
    `L ${e.toFixed(2)} ${(safeH - effR).toFixed(2)}`,
    `C ${e.toFixed(2)} ${(safeH - effR + cR).toFixed(2)} ${(e + effR - cR).toFixed(2)} ${safeH.toFixed(2)} ${(e + effR).toFixed(2)} ${safeH.toFixed(2)}`,
    `L ${(e + safeW - effR).toFixed(2)} ${safeH.toFixed(2)}`,
    `C ${(e + safeW - effR + cR).toFixed(2)} ${safeH.toFixed(2)} ${(e + safeW).toFixed(2)} ${(safeH - effR + cR).toFixed(2)} ${(e + safeW).toFixed(2)} ${(safeH - effR).toFixed(2)}`,
    `L ${(e + safeW).toFixed(2)} ${e.toFixed(2)}`,
    `C ${(e + safeW).toFixed(2)} ${(e - cE).toFixed(2)} ${(totalW - cE).toFixed(2)} 0 ${totalW.toFixed(2)} 0`,
    `Z`,
  ].join(" ");
}

/**
 * Builds the matching open outer perimeter stroke (omitting the top bezel y=0 chord),
 * so subtle edge highlight & ambient rim light flow continuously around both ears and bottom.
 */
export function buildUnifiedNotchStrokePath(
  w: number,
  h: number,
  r: number,
  e = EAR_RADIUS
): string {
  const safeW = Math.max(40, w);
  const safeH = Math.max(e * 2, h);
  const effR = Math.max(6, Math.min(r, safeH - e, safeW / 2));
  const cE = e * BEZIER_K;
  const cR = effR * BEZIER_K;
  const totalW = safeW + e * 2;
  const bottomY = safeH - 0.6;

  return [
    `M 0.5 0.6`,
    `C ${(cE + 0.3).toFixed(2)} 0.6 ${e.toFixed(2)} ${(e - cE + 0.4).toFixed(2)} ${e.toFixed(2)} ${e.toFixed(2)}`,
    `L ${e.toFixed(2)} ${(bottomY - effR).toFixed(2)}`,
    `C ${e.toFixed(2)} ${(bottomY - effR + cR).toFixed(2)} ${(e + effR - cR).toFixed(2)} ${bottomY.toFixed(2)} ${(e + effR).toFixed(2)} ${bottomY.toFixed(2)}`,
    `L ${(e + safeW - effR).toFixed(2)} ${bottomY.toFixed(2)}`,
    `C ${(e + safeW - effR + cR).toFixed(2)} ${bottomY.toFixed(2)} ${(e + safeW).toFixed(2)} ${(bottomY - effR + cR).toFixed(2)} ${(e + safeW).toFixed(2)} ${(bottomY - effR).toFixed(2)}`,
    `L ${(e + safeW).toFixed(2)} ${e.toFixed(2)}`,
    `C ${(e + safeW).toFixed(2)} ${(e - cE + 0.4).toFixed(2)} ${(totalW - cE - 0.3).toFixed(2)} 0.6 ${(totalW - 0.5).toFixed(2)} 0.6`,
  ].join(" ");
}

export function ConcaveNotchShell({
  config,
  media,
  language = "en",
  isFullscreen = false,
  forcedState,
  previewMode = false,
  onMediaControl,
  onInteractiveRectChange,
}: ConcaveNotchShellProps) {
  const tr = getTranslations(language);
  const uid = useId().replace(/:/g, "");
  const rimGradId = `kova-rim-${uid}`;
  const bloomGradId = `kova-bloom-${uid}`;

  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [ambientRgb, setAmbientRgb] = useState("203, 213, 225");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const fillPathRef = useRef<SVGPathElement | null>(null);
  const baseStrokeRef = useRef<SVGPathElement | null>(null);
  const rimPathRef = useRef<SVGPathElement | null>(null);
  const bloomPathRef = useRef<SVGPathElement | null>(null);
  const rimGradRef = useRef<SVGRadialGradientElement | null>(null);
  const bloomGradRef = useRef<SVGRadialGradientElement | null>(null);
  const contentBoxRef = useRef<HTMLDivElement | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const pointerCoordsRef = useRef({ x: 80, y: 20 });
  const prevAreaRef = useRef(0);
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

  const scale = previewMode ? 1 : config.scale;
  const baseDim =
    visualState === "hidden"
      ? STATE_DIMENSIONS.idle
      : STATE_DIMENSIONS[visualState];

  const targetWidth =
    (visualState === "idle" && hovered ? baseDim.width + 12 : baseDim.width) *
    scale;
  const targetHeight =
    (visualState === "idle" && hovered ? baseDim.height + 3 : baseDim.height) *
    scale;
  const targetRadius = baseDim.radius * scale;
  const ear = EAR_RADIUS * scale;

  // Motion values drive the unified SVG silhouette outside React render cycle (0 re-renders)
  const wVal = useMotionValue(targetWidth);
  const hVal = useMotionValue(targetHeight);
  const rVal = useMotionValue(targetRadius);

  const applyGeometryToDom = useCallback(() => {
    const w = wVal.get();
    const h = hVal.get();
    const r = rVal.get();
    const totalW = w + ear * 2;
    const fillD = buildUnifiedNotchFillPath(w, h, r, ear);
    const strokeD = buildUnifiedNotchStrokePath(w, h, r, ear);

    if (shellRef.current) {
      shellRef.current.style.width = `${totalW.toFixed(2)}px`;
      shellRef.current.style.height = `${h.toFixed(2)}px`;
    }
    if (svgRef.current) {
      svgRef.current.setAttribute("width", totalW.toFixed(2));
      svgRef.current.setAttribute("height", h.toFixed(2));
      svgRef.current.setAttribute(
        "viewBox",
        `0 0 ${totalW.toFixed(2)} ${h.toFixed(2)}`
      );
    }
    if (fillPathRef.current) fillPathRef.current.setAttribute("d", fillD);
    if (bloomPathRef.current) bloomPathRef.current.setAttribute("d", fillD);
    if (baseStrokeRef.current) baseStrokeRef.current.setAttribute("d", strokeD);
    if (rimPathRef.current) rimPathRef.current.setAttribute("d", strokeD);

    if (contentBoxRef.current) {
      contentBoxRef.current.style.left = `${ear.toFixed(2)}px`;
      contentBoxRef.current.style.width = `${w.toFixed(2)}px`;
      contentBoxRef.current.style.height = `${h.toFixed(2)}px`;
    }
  }, [wVal, hVal, rVal, ear]);

  // Animate width, height, and corner radius with asymmetric liquid spring physics (stretch vs shrink)
  useEffect(() => {
    const nextArea = targetWidth * targetHeight;
    const isExpanding = nextArea >= prevAreaRef.current;
    prevAreaRef.current = nextArea;

    // Slight elastic stretch when expanding; calm, clean tuck when shrinking
    const transition = shouldReduceMotion
      ? { duration: 0.16, ease: "easeOut" as const }
      : isExpanding
        ? {
            type: "spring" as const,
            stiffness: 215,
            damping: 22,
            mass: 0.94,
          }
        : {
            type: "spring" as const,
            stiffness: 255,
            damping: 27,
            mass: 0.86,
          };

    const c1 = animate(wVal, targetWidth, transition);
    const c2 = animate(hVal, targetHeight, transition);
    const c3 = animate(rVal, targetRadius, transition);

    const u1 = wVal.on("change", applyGeometryToDom);
    const u2 = hVal.on("change", applyGeometryToDom);
    const u3 = rVal.on("change", applyGeometryToDom);
    applyGeometryToDom();

    return () => {
      c1.stop();
      c2.stop();
      c3.stop();
      u1();
      u2();
      u3();
    };
  }, [
    targetWidth,
    targetHeight,
    targetRadius,
    shouldReduceMotion,
    wVal,
    hVal,
    rVal,
    applyGeometryToDom,
  ]);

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

  useEffect(() => {
    return () => {
      if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  // Sync interactive rect to Rust hit-test loop for click-through outside notch
  useEffect(() => {
    if (!onInteractiveRectChange || previewMode) return;
    if (visualState === "hidden") {
      onInteractiveRectChange({ x: 0, y: 0, width: 0, height: 0 });
      return;
    }
    const totalW = targetWidth + ear * 2;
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
    ear,
    onInteractiveRectChange,
    previewMode,
  ]);

  const handlePointerEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    // In automated tests / quick hover on idle, respond smoothly with a tiny deliberate intent pause
    if (hasMedia && !forcedState) {
      if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
      enterTimerRef.current = setTimeout(() => {
        setHovered(true);
      }, 65);
    } else {
      setHovered(true);
    }
  };

  const handlePointerLeave = () => {
    if (enterTimerRef.current) {
      clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 220);
  };

  // Zero-re-render SVG radialGradient coordinate update via rAF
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
      const cx = x.toFixed(1);
      const cy = y.toFixed(1);

      if (rimGradRef.current) {
        rimGradRef.current.setAttribute("cx", cx);
        rimGradRef.current.setAttribute("cy", cy);
      }
      if (bloomGradRef.current) {
        bloomGradRef.current.setAttribute("cx", cx);
        bloomGradRef.current.setAttribute("cy", cy);
      }
    });
  };

  const currentPosSecs = interpolateMediaPosition(media, nowMs);
  const progressRatio =
    media && media.durationSecs > 0
      ? Math.max(0, Math.min(1, currentPosSecs / media.durationSecs))
      : 0;

  const initialTotalW = targetWidth + ear * 2;
  const initialFillD = buildUnifiedNotchFillPath(
    targetWidth,
    targetHeight,
    targetRadius,
    ear
  );
  const initialStrokeD = buildUnifiedNotchStrokePath(
    targetWidth,
    targetHeight,
    targetRadius,
    ear
  );
  const rimAlpha = Math.min(0.68, 0.24 + config.glowIntensity * 0.42);
  const bloomAlpha = Math.min(0.16, 0.04 + config.glowIntensity * 0.11);
  const glowVisible = config.glowEnabled && hovered;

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
          y: visualState === "hidden" ? -targetHeight - 18 : 0,
          opacity: visualState === "hidden" ? 0 : 1,
        }}
        transition={
          shouldReduceMotion
            ? { duration: 0.16 }
            : { type: "spring", stiffness: 260, damping: 28 }
        }
        className="relative select-none text-[#F3F5F9]"
        style={{
          width: initialTotalW,
          height: targetHeight,
          filter:
            visualState === "expanded"
              ? "drop-shadow(0 16px 32px rgba(0, 0, 0, 0.56))"
              : visualState === "compact"
                ? "drop-shadow(0 7px 16px rgba(0, 0, 0, 0.42))"
                : "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.32))",
          transition: "filter 340ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {/* Single Unified Seamless Bezel-Merged SVG Silhouette + Ambient Light */}
        <svg
          ref={svgRef}
          width={initialTotalW}
          height={targetHeight}
          viewBox={`0 0 ${initialTotalW} ${targetHeight}`}
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 overflow-visible"
        >
          <defs>
            <radialGradient
              ref={rimGradRef}
              id={rimGradId}
              gradientUnits="userSpaceOnUse"
              cx={initialTotalW / 2}
              cy={targetHeight}
              r="125"
            >
              <stop
                offset="0%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={rimAlpha}
              />
              <stop
                offset="52%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0.08}
              />
              <stop
                offset="100%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0}
              />
            </radialGradient>

            <radialGradient
              ref={bloomGradRef}
              id={bloomGradId}
              gradientUnits="userSpaceOnUse"
              cx={initialTotalW / 2}
              cy={targetHeight * 0.8}
              r="150"
            >
              <stop
                offset="0%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={bloomAlpha}
              />
              <stop
                offset="100%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0}
              />
            </radialGradient>
          </defs>

          {/* 1. Pure Obsidian Unified Body + Concave Shoulders (Zero Seams) */}
          <path ref={fillPathRef} d={initialFillD} fill="#050507" />

          {/* 2. Subtle Interior Surface Ambient Bloom */}
          <path
            ref={bloomPathRef}
            data-testid="notch-ambient-bloom"
            d={initialFillD}
            fill={`url(#${bloomGradId})`}
            style={{
              opacity: glowVisible ? 1 : 0,
              transition: "opacity 280ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />

          {/* 3. Continuous Outer Hairline Contour (Only Outer Edge, Never Cuts Ears) */}
          <path
            ref={baseStrokeRef}
            d={initialStrokeD}
            stroke="rgba(255, 255, 255, 0.085)"
            strokeWidth="1"
            fill="none"
          />

          {/* 4. Cursor-Following Thin Ambient Rim Light Along Unified Curve */}
          <path
            ref={rimPathRef}
            data-testid="notch-ambient-rim"
            d={initialStrokeD}
            stroke={`url(#${rimGradId})`}
            strokeWidth="1.25"
            fill="none"
            style={{
              opacity: glowVisible ? 1 : 0,
              transition: "opacity 260ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />
        </svg>

        {/* Choreographed Content Viewport */}
        <div
          ref={contentBoxRef}
          className="absolute top-0 z-10 overflow-hidden"
          style={{
            left: ear,
            width: targetWidth,
            height: targetHeight,
            borderBottomLeftRadius: targetRadius,
            borderBottomRightRadius: targetRadius,
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {visualState === "idle" && (
              <motion.div
                key="notch-idle"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: { duration: 0.22, delay: 0.06 },
                }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="flex h-full w-full items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className="h-[3px] w-7 rounded-full transition-opacity duration-250"
                  style={{
                    backgroundColor: `rgba(${ambientRgb}, ${hovered ? 0.34 : 0.12})`,
                  }}
                />
              </motion.div>
            )}

            {visualState === "compact" && media && (
              <motion.div
                key="notch-compact"
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94, filter: "blur(3px)" }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                  transition: {
                    duration: 0.24,
                    delay: shouldReduceMotion ? 0 : 0.06,
                    ease: [0.23, 1, 0.32, 1],
                  },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                  filter: "blur(2px)",
                  transition: { duration: 0.1 },
                }}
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
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.93, filter: "blur(5px)" }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  filter: "blur(0px)",
                  transition: {
                    duration: 0.28,
                    delay: shouldReduceMotion ? 0 : 0.09,
                    ease: [0.23, 1, 0.32, 1],
                  },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                  filter: "blur(3px)",
                  transition: { duration: 0.1 },
                }}
                className="flex h-full w-full flex-col justify-between px-4 pt-3.5 pb-3"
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
                      {media.artist || media.album || tr.overview.nowPlayingFallback}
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
                    aria-label={tr.media.prevAria}
                    disabled={!media.canPrev}
                    onClick={() => onMediaControl("prev")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-[#C7CEDB] hover:bg-white/10 hover:text-white disabled:opacity-35"
                  >
                    <PrevTrackIcon size={15} />
                  </button>

                  <button
                    type="button"
                    aria-label={
                      isPlaying ? tr.media.pauseAria : tr.media.playAria
                    }
                    data-testid="notch-play-pause"
                    disabled={!media.canPlayPause}
                    onClick={() => onMediaControl("play_pause")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.12] text-[#F3F5F9] ring-1 ring-white/14 hover:bg-white/[0.2] disabled:opacity-35"
                  >
                    {isPlaying ? (
                      <PauseIcon size={14} />
                    ) : (
                      <PlayIcon size={14} />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={tr.media.nextAria}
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
