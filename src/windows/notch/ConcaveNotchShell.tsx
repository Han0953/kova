import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
import {
  LiquidGlassCanvas,
  type LiquidPointerState,
} from "@/components/ui/LiquidGlassCanvas";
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

export const NOTCH_CANVAS_WIDTH = 560;
const EAR_RADIUS = 13;
const BEZIER_K = 0.55228475;

export const STATE_DIMENSIONS: Record<
  Exclude<NotchVisualState, "hidden">,
  { width: number; height: number; radius: number }
> = {
  idle: { width: 168, height: 30, radius: 14 },
  compact: { width: 304, height: 42, radius: 18 },
  expanded: { width: 416, height: 156, radius: 26 },
};

/**
 * Builds ONE continuous, seam-free SVG silhouette combining the left concave bezel ear,
 * bottom rounded corners, and right concave bezel ear into a single closed path.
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
 * so subtle edge highlight, Fresnel glass rim, and ambient light flow continuously.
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
  const bottomY = safeH - 0.7;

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
  const clipId = `kova-clip-${uid}`;
  const glowBlurId = `kova-glow-blur-${uid}`;
  const rimGradId = `kova-rim-${uid}`;
  const haloGradId = `kova-halo-${uid}`;
  const bloomGradId = `kova-bloom-${uid}`;
  const glassStrokeGradId = `kova-glass-stroke-${uid}`;

  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [ambientRgb, setAmbientRgb] = useState("203, 213, 225");
  const [nowMs, setNowMs] = useState(() => Date.now());

  const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const clipPathRef = useRef<SVGPathElement | null>(null);
  const fillPathRef = useRef<SVGPathElement | null>(null);
  const baseStrokeRef = useRef<SVGPathElement | null>(null);
  const haloPathRef = useRef<SVGPathElement | null>(null);
  const rimPathRef = useRef<SVGPathElement | null>(null);
  const bloomPathRef = useRef<SVGPathElement | null>(null);
  const rimGradRef = useRef<SVGRadialGradientElement | null>(null);
  const haloGradRef = useRef<SVGRadialGradientElement | null>(null);
  const bloomGradRef = useRef<SVGRadialGradientElement | null>(null);
  const contentBoxRef = useRef<HTMLDivElement | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const pointerCoordsRef = useRef<LiquidPointerState>({
    x: 110,
    y: 24,
    hovered: false,
  });
  const liveRectRef = useRef<InteractiveRect>({
    x: 180,
    y: 0,
    width: 194,
    height: 30,
  });
  const prevAreaRef = useRef(0);
  const renderCountRef = useRef(0);
  renderCountRef.current += 1;

  const isLiquidGlass = config.surfaceStyle === "liquidGlass";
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

  const isExpanded = visualState === "expanded";
  const showMediaLayer =
    media !== null && (visualState === "compact" || visualState === "expanded");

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

    liveRectRef.current = {
      x: Math.max(0, (NOTCH_CANVAS_WIDTH - totalW) / 2),
      y: 0,
      width: totalW,
      height: h,
    };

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
    if (clipPathRef.current) clipPathRef.current.setAttribute("d", fillD);
    if (fillPathRef.current) fillPathRef.current.setAttribute("d", fillD);
    if (bloomPathRef.current) bloomPathRef.current.setAttribute("d", fillD);
    if (baseStrokeRef.current) baseStrokeRef.current.setAttribute("d", strokeD);
    if (haloPathRef.current) haloPathRef.current.setAttribute("d", strokeD);
    if (rimPathRef.current) rimPathRef.current.setAttribute("d", strokeD);

    if (contentBoxRef.current) {
      contentBoxRef.current.style.left = `${ear.toFixed(2)}px`;
      contentBoxRef.current.style.width = `${w.toFixed(2)}px`;
      contentBoxRef.current.style.height = `${h.toFixed(2)}px`;
      contentBoxRef.current.style.borderBottomLeftRadius = `${r.toFixed(2)}px`;
      contentBoxRef.current.style.borderBottomRightRadius = `${r.toFixed(2)}px`;
    }
  }, [wVal, hVal, rVal, ear]);

  const nextArea = targetWidth * targetHeight;
  const isExpanding = nextArea >= prevAreaRef.current;

  const morphSpring = shouldReduceMotion
    ? { duration: 0.16, ease: "easeOut" as const }
    : isExpanding
      ? {
          type: "spring" as const,
          stiffness: 205,
          damping: 22,
          mass: 0.94,
        }
      : {
          type: "spring" as const,
          stiffness: 245,
          damping: 26,
          mass: 0.88,
        };

  // Animate width, height, and corner radius with synchronized liquid spring physics
  useEffect(() => {
    prevAreaRef.current = nextArea;

    const c1 = animate(wVal, targetWidth, morphSpring);
    const c2 = animate(hVal, targetHeight, morphSpring);
    const c3 = animate(rVal, targetRadius, morphSpring);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  useEffect(() => {
    applyGeometryToDom();
  }, [isLiquidGlass, applyGeometryToDom]);

  // Extract subtle album ambient color when in adaptive mode
  useEffect(() => {
    let active = true;
    if (config.glowMode === "neutral") {
      setAmbientRgb("220, 230, 246");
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
      setAmbientRgb("214, 226, 244");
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
    const x = Math.max(0, (NOTCH_CANVAS_WIDTH - totalW) / 2);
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
    pointerCoordsRef.current.hovered = true;
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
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
    pointerCoordsRef.current.hovered = false;
    if (enterTimerRef.current) {
      clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setHovered(false);
    }, 220);
  };

  // Zero-re-render SVG radialGradient + WebGL pointer uniform coordinate update via rAF
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!config.glowEnabled && !isLiquidGlass) return;
    if (!shellRef.current) return;
    const rect = shellRef.current.getBoundingClientRect();
    pointerCoordsRef.current.x = e.clientX - rect.left;
    pointerCoordsRef.current.y = e.clientY - rect.top;
    pointerCoordsRef.current.hovered = true;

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
      if (haloGradRef.current) {
        haloGradRef.current.setAttribute("cx", cx);
        haloGradRef.current.setAttribute("cy", cy);
      }
      if (bloomGradRef.current) {
        bloomGradRef.current.setAttribute("cx", cx);
        bloomGradRef.current.setAttribute("cy", cy);
      }
    });
  };

  const liveCaptureConfig = useMemo(
    () => ({
      windowLabel: "notch" as const,
      getRect: () => liveRectRef.current,
      intervalMs: hovered ? 65 : 150,
      enabled: !previewMode && isLiquidGlass && visualState !== "hidden",
    }),
    [hovered, previewMode, isLiquidGlass, visualState]
  );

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

  // Stronger, tangible ambient light intensity curves (core rim + soft outer halo + surface wash)
  const rimAlpha = Math.min(1.0, 0.52 + config.glowIntensity * 0.48);
  const haloAlpha = Math.min(0.88, 0.32 + config.glowIntensity * 0.56);
  const bloomAlpha = Math.min(0.38, 0.14 + config.glowIntensity * 0.24);
  const glowVisible = config.glowEnabled && hovered;

  const s = scale;

  return (
    <div
      className="relative flex w-full justify-center"
      data-testid="notch-stage"
      data-visual-state={visualState}
      data-surface-style={config.surfaceStyle}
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
          filter: isLiquidGlass
            ? undefined
            : visualState === "expanded"
              ? "drop-shadow(0 16px 32px rgba(0, 0, 0, 0.54))"
              : visualState === "compact"
                ? "drop-shadow(0 7px 16px rgba(0, 0, 0, 0.4))"
                : "drop-shadow(0 2px 6px rgba(0, 0, 0, 0.28))",
          transition: "filter 340ms cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {/* Option 1: True GPU WebGL Snell's Law Liquid Glass (Live Desktop Refraction) clipped to exact concave path */}
        {isLiquidGlass && (
          <div
            data-testid="notch-liquid-glass-fx"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              clipPath: `url(#${clipId})`,
            }}
          >
            <LiquidGlassCanvas
              mode="notch"
              theme="dark"
              cornerRadius={targetRadius}
              earWidth={ear}
              className="h-full w-full"
              liveCapture={liveCaptureConfig}
              pointerRef={pointerCoordsRef}
            />
          </div>
        )}

        {/* Single Unified Seamless Bezel-Merged SVG Silhouette + Thick Dual-Layer Ambient Light */}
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
            <clipPath id={clipId}>
              <path ref={clipPathRef} d={initialFillD} />
            </clipPath>

            {/* Soft luminous Gaussian blur for outer ambient halo */}
            <filter
              id={glowBlurId}
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
            >
              <feGaussianBlur stdDeviation="3.8" />
            </filter>

            {/* Crisp Liquid Glass outer hairline sheen */}
            <linearGradient
              id={glassStrokeGradId}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.25)" />
              <stop offset="50%" stopColor="rgba(235, 246, 255, 0.58)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.85)" />
            </linearGradient>

            {/* Core Rim Light Gradient (Thick & Vivid) */}
            <radialGradient
              ref={rimGradRef}
              id={rimGradId}
              gradientUnits="userSpaceOnUse"
              cx={initialTotalW / 2}
              cy={targetHeight}
              r="185"
            >
              <stop
                offset="0%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={rimAlpha}
              />
              <stop
                offset="45%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={rimAlpha * 0.42}
              />
              <stop
                offset="100%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0}
              />
            </radialGradient>

            {/* Soft Outer Halo Glow Gradient */}
            <radialGradient
              ref={haloGradRef}
              id={haloGradId}
              gradientUnits="userSpaceOnUse"
              cx={initialTotalW / 2}
              cy={targetHeight}
              r="195"
            >
              <stop
                offset="0%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={haloAlpha}
              />
              <stop
                offset="55%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={haloAlpha * 0.28}
              />
              <stop
                offset="100%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0}
              />
            </radialGradient>

            {/* Interior Surface Ambient Wash */}
            <radialGradient
              ref={bloomGradRef}
              id={bloomGradId}
              gradientUnits="userSpaceOnUse"
              cx={initialTotalW / 2}
              cy={targetHeight * 0.72}
              r="205"
            >
              <stop
                offset="0%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={bloomAlpha}
              />
              <stop
                offset="55%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={bloomAlpha * 0.3}
              />
              <stop
                offset="100%"
                stopColor={`rgb(${ambientRgb})`}
                stopOpacity={0}
              />
            </radialGradient>
          </defs>

          {/* 1. Unified Obsidian Body (Transparent in Liquid Glass so WebGL refraction shines through!) */}
          <path
            ref={fillPathRef}
            d={initialFillD}
            fill={isLiquidGlass ? "transparent" : "#050507"}
          />

          {/* 2. Interior Surface Ambient Wash (Boosted for clear tactile feedback) */}
          <path
            ref={bloomPathRef}
            data-testid="notch-ambient-bloom"
            d={initialFillD}
            fill={`url(#${bloomGradId})`}
            style={{
              opacity: glowVisible ? 1 : 0,
              transition: "opacity 260ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />

          {/* 3. Continuous Outer Hairline Contour */}
          <path
            ref={baseStrokeRef}
            d={initialStrokeD}
            stroke={
              isLiquidGlass
                ? `url(#${glassStrokeGradId})`
                : "rgba(255, 255, 255, 0.1)"
            }
            strokeWidth={isLiquidGlass ? "1.1" : "1"}
            fill="none"
          />

          {/* 4A. Thick Soft Outer Ambient Halo (Blurred luminous edge wash) */}
          <path
            ref={haloPathRef}
            data-testid="notch-ambient-halo"
            d={initialStrokeD}
            stroke={`url(#${haloGradId})`}
            strokeWidth="5.4"
            strokeLinecap="round"
            fill="none"
            filter={`url(#${glowBlurId})`}
            style={{
              opacity: glowVisible ? 1 : 0,
              transition: "opacity 240ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />

          {/* 4B. Crisp Thick Core Ambient Rim Light Along Unified Curve */}
          <path
            ref={rimPathRef}
            data-testid="notch-ambient-rim"
            d={initialStrokeD}
            stroke={`url(#${rimGradId})`}
            strokeWidth="2.35"
            strokeLinecap="round"
            fill="none"
            style={{
              opacity: glowVisible ? 1 : 0,
              transition: "opacity 220ms cubic-bezier(0.23, 1, 0.32, 1)",
            }}
          />
        </svg>

        {/* Choreographed Content Viewport — Zero Idle Line + Continuous Non-Blinking Media Morph */}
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
          <AnimatePresence initial={false}>
            {showMediaLayer && media && (
              <motion.div
                key="notch-media-persistent"
                data-testid="notch-media-persistent"
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.94 }
                }
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] },
                }}
                exit={{
                  opacity: 0,
                  scale: 0.94,
                  transition: { duration: 0.14 },
                }}
                className="relative h-full w-full"
              >
                {/* 1. Persistent Album Artwork — glides & scales seamlessly without unmounting */}
                <motion.div
                  data-testid="notch-media-artwork"
                  initial={false}
                  animate={{
                    left: (isExpanded ? 16 : 13) * s,
                    top: (isExpanded ? 16 : 9) * s,
                    width: (isExpanded ? 54 : 24) * s,
                    height: (isExpanded ? 54 : 24) * s,
                    borderRadius: (isExpanded ? 12 : 6) * s,
                  }}
                  transition={morphSpring}
                  className="absolute overflow-hidden ring-1 ring-white/22"
                >
                  {media.thumbnailDataUrl ? (
                    <img
                      src={media.thumbnailDataUrl}
                      alt={media.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-white/[0.1] text-[#D8E0F0]">
                      <MusicNoteIcon size={isExpanded ? 21 : 12} />
                    </span>
                  )}
                </motion.div>

                {/* 2. Persistent Track Title — moves & widens continuously with zero blink */}
                <motion.div
                  initial={false}
                  animate={{
                    left: (isExpanded ? 82 : 46) * s,
                    right: (isExpanded ? 114 : 44) * s,
                    top: (isExpanded ? 17 : 11) * s,
                  }}
                  transition={morphSpring}
                  className="absolute min-w-0"
                >
                  <p
                    data-testid="notch-media-title"
                    className="truncate tracking-[-0.015em] text-[#FFFFFF]"
                    style={{
                      fontSize: `${(isExpanded ? 14 : 12.5) * s}px`,
                      fontWeight: isExpanded ? 600 : 500,
                      lineHeight: 1.35,
                      textShadow: isLiquidGlass
                        ? "0 1px 6px rgba(0, 0, 0, 0.45)"
                        : undefined,
                      transition:
                        "font-size 220ms cubic-bezier(0.23, 1, 0.32, 1)",
                    }}
                  >
                    {media.title}
                  </p>
                </motion.div>

                {/* 3. Persistent Live Equalizer — travels smoothly from compact edge to expanded top-right */}
                <motion.div
                  data-testid="notch-media-eq"
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    top: (isExpanded ? 21 : 14) * s,
                    right: (isExpanded ? 16 : 14) * s,
                  }}
                  transition={morphSpring}
                  className="absolute flex h-3.5 items-end gap-[2.5px]"
                >
                  {[0, 1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      data-bar={bar}
                      data-playing={isPlaying ? "true" : "false"}
                      className="kova-eq-bar block h-full w-[2.5px] rounded-full"
                      style={{
                        backgroundColor: isPlaying
                          ? `rgba(${ambientRgb}, 0.96)`
                          : "rgba(198, 208, 224, 0.52)",
                        transform: isPlaying ? undefined : "scaleY(0.28)",
                      }}
                    />
                  ))}
                </motion.div>

                {/* 4. Expanded Source App Pill */}
                <motion.span
                  aria-hidden={!isExpanded}
                  initial={false}
                  animate={{
                    opacity: isExpanded ? 1 : 0,
                    x: isExpanded ? 0 : 10,
                    scale: isExpanded ? 1 : 0.88,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.14 }
                      : {
                          duration: isExpanded ? 0.24 : 0.12,
                          delay: isExpanded ? 0.06 : 0,
                          ease: [0.23, 1, 0.32, 1],
                        }
                  }
                  style={{
                    top: 17 * s,
                    right: 40 * s,
                    fontSize: `${10.5 * s}px`,
                  }}
                  className={`pointer-events-none absolute rounded-md border px-1.5 py-0.5 font-medium ${
                    isLiquidGlass
                      ? "border-white/30 bg-black/22 text-white"
                      : "border-white/12 bg-white/[0.06] text-[#B4BCCB]"
                  }`}
                >
                  {media.sourceApp}
                </motion.span>

                {/* 5. Expanded Artist Subtitle */}
                <motion.p
                  data-testid="notch-expanded-artist"
                  aria-hidden={!isExpanded}
                  initial={false}
                  animate={{
                    opacity: isExpanded ? 1 : 0,
                    y: isExpanded ? 0 : -6,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.14 }
                      : {
                          duration: isExpanded ? 0.24 : 0.11,
                          delay: isExpanded ? 0.05 : 0,
                          ease: [0.23, 1, 0.32, 1],
                        }
                  }
                  style={{
                    left: 82 * s,
                    right: 16 * s,
                    top: 41 * s,
                    fontSize: `${12 * s}px`,
                    textShadow: isLiquidGlass
                      ? "0 1px 5px rgba(0, 0, 0, 0.45)"
                      : undefined,
                  }}
                  className="pointer-events-none absolute truncate text-[#D2DAE8]"
                >
                  {media.artist || media.album || tr.overview.nowPlayingFallback}
                </motion.p>

                {/* 6. Expanded Progress Bar */}
                <motion.div
                  aria-hidden={!isExpanded}
                  initial={false}
                  animate={{
                    opacity: isExpanded ? 1 : 0,
                    y: isExpanded ? 0 : -8,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.14 }
                      : {
                          duration: isExpanded ? 0.25 : 0.1,
                          delay: isExpanded ? 0.07 : 0,
                          ease: [0.23, 1, 0.32, 1],
                        }
                  }
                  style={{
                    left: 16 * s,
                    right: 16 * s,
                    top: 86 * s,
                  }}
                  className="pointer-events-none absolute flex items-center gap-2.5"
                >
                  <span className="kova-tabular w-8 text-[10.5px] text-[#D0D8E8]">
                    {formatDuration(currentPosSecs)}
                  </span>
                  <div className="relative h-[3.5px] flex-1 overflow-hidden rounded-full bg-white/22">
                    <div
                      className="h-full origin-left rounded-full"
                      style={{
                        width: "100%",
                        transform: `scaleX(${progressRatio})`,
                        backgroundColor: isLiquidGlass
                          ? "rgba(255, 255, 255, 0.95)"
                          : `rgba(${ambientRgb}, 0.94)`,
                        transition: "transform 240ms linear",
                      }}
                    />
                  </div>
                  <span className="kova-tabular w-8 text-right text-[10.5px] text-[#D0D8E8]">
                    {media.durationSecs > 0
                      ? formatDuration(media.durationSecs)
                      : "--:--"}
                  </span>
                </motion.div>

                {/* 7. Expanded Playback Transport Controls */}
                <motion.div
                  aria-hidden={!isExpanded}
                  initial={false}
                  animate={{
                    opacity: isExpanded ? 1 : 0,
                    y: isExpanded ? 0 : -10,
                    scale: isExpanded ? 1 : 0.92,
                  }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0.14 }
                      : {
                          duration: isExpanded ? 0.26 : 0.1,
                          delay: isExpanded ? 0.09 : 0,
                          ease: [0.23, 1, 0.32, 1],
                        }
                  }
                  style={{
                    left: 16 * s,
                    right: 16 * s,
                    bottom: 13 * s,
                    pointerEvents: isExpanded ? "auto" : "none",
                  }}
                  className="absolute flex items-center justify-center gap-4"
                >
                  <button
                    type="button"
                    tabIndex={isExpanded ? 0 : -1}
                    aria-label={tr.media.prevAria}
                    disabled={!media.canPrev}
                    onClick={() => onMediaControl("prev")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-[#E2E8F4] hover:bg-white/18 hover:text-white disabled:opacity-35"
                  >
                    <PrevTrackIcon size={15} />
                  </button>

                  <button
                    type="button"
                    tabIndex={isExpanded ? 0 : -1}
                    aria-label={
                      isPlaying ? tr.media.pauseAria : tr.media.playAria
                    }
                    data-testid="notch-play-pause"
                    disabled={!media.canPlayPause}
                    onClick={() => onMediaControl("play_pause")}
                    className={`kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-white ring-1 disabled:opacity-35 ${
                      isLiquidGlass
                        ? "bg-white/24 ring-white/45 hover:bg-white/34"
                        : "bg-white/[0.14] ring-white/18 hover:bg-white/[0.24]"
                    }`}
                  >
                    {isPlaying ? (
                      <PauseIcon size={14} />
                    ) : (
                      <PlayIcon size={14} />
                    )}
                  </button>

                  <button
                    type="button"
                    tabIndex={isExpanded ? 0 : -1}
                    aria-label={tr.media.nextAria}
                    disabled={!media.canNext}
                    onClick={() => onMediaControl("next")}
                    className="kova-pressable flex h-8 w-8 items-center justify-center rounded-full text-[#E2E8F4] hover:bg-white/18 hover:text-white disabled:opacity-35"
                  >
                    <NextTrackIcon size={15} />
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
