import { useEffect, useRef } from "react";
import { isTauriRuntime, kovaBridge } from "@/lib/kovaBridge";
import type { AppTheme, InteractiveRect } from "@/types/kova";

export interface LiquidPointerState {
  x: number;
  y: number;
  hovered: boolean;
}

interface LiquidGlassCanvasProps {
  mode: "notch" | "flyout";
  theme?: AppTheme;
  cornerRadius?: number;
  earWidth?: number;
  className?: string;
  style?: React.CSSProperties;
  liveCapture?: {
    windowLabel: "notch" | "flyout";
    getRect: () => InteractiveRect;
    intervalMs: number;
    enabled: boolean;
    refreshToken?: number;
  };
  pointerRef?: React.MutableRefObject<LiquidPointerState>;
}

const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * Real optical Liquid Glass shader implementing:
 * - Convex water-droplet meniscus profile (circular height field along edges)
 * - Snell's Law refraction with R/G/B chromatic dispersion at curved bevels
 * - Crystal-clear low-distortion interior (NOT flat frosted glassmorphism)
 * - Dual-direction specular rim highlights + Schlick Fresnel + bottom caustic glow
 * - Dynamic cursor-reactive specular glint
 */
const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;

uniform sampler2D uBackdrop;
uniform vec2 uResolution;
uniform float uRadius;
uniform float uEar;
uniform float uIsNotch;
uniform float uIsLight;
uniform vec2 uPointer;
uniform float uHovered;

// Signed distance to a rounded rectangle centered at origin
float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

// Evaluates shape SDF in pixel coordinates (negative = inside glass)
float shapeSdf(vec2 px) {
  if (uIsNotch > 0.5) {
    // Notch body inset by ear width on left/right, open & seamlessly attached at top y=0
    float bodyW = max(24.0, uResolution.x - uEar * 2.0);
    vec2 center = vec2(uResolution.x * 0.5, 0.0);
    // Extend box upward above y=0 so top edge has zero bevel ridge
    float halfH = uResolution.y;
    vec2 p = px - vec2(center.x, 0.0);
    vec2 b = vec2(bodyW * 0.5, halfH);
    float r = min(uRadius, min(bodyW * 0.48, uResolution.y * 0.92));
    return sdRoundedBox(p, b, r);
  } else {
    vec2 halfSize = uResolution * 0.5;
    vec2 p = px - halfSize;
    float r = min(uRadius, min(halfSize.x, halfSize.y));
    return sdRoundedBox(p, halfSize, r);
  }
}

vec2 calcNormal2D(vec2 px) {
  float eps = 1.25;
  float dx = shapeSdf(px + vec2(eps, 0.0)) - shapeSdf(px - vec2(eps, 0.0));
  float dy = shapeSdf(px + vec2(0.0, eps)) - shapeSdf(px - vec2(0.0, eps));
  vec2 g = vec2(dx, dy);
  float len = length(g);
  return len > 0.0001 ? g / len : vec2(0.0, 1.0);
}

vec3 sampleSoft(vec2 uv, float spreadPx) {
  vec2 texel = spreadPx / max(uResolution, vec2(1.0));
  vec2 c = clamp(uv, vec2(0.003), vec2(0.997));
  vec3 acc = texture2D(uBackdrop, c).rgb * 0.44;
  acc += texture2D(uBackdrop, clamp(c + vec2(texel.x, 0.0), vec2(0.003), vec2(0.997))).rgb * 0.14;
  acc += texture2D(uBackdrop, clamp(c - vec2(texel.x, 0.0), vec2(0.003), vec2(0.997))).rgb * 0.14;
  acc += texture2D(uBackdrop, clamp(c + vec2(0.0, texel.y), vec2(0.003), vec2(0.997))).rgb * 0.14;
  acc += texture2D(uBackdrop, clamp(c - vec2(0.0, texel.y), vec2(0.003), vec2(0.997))).rgb * 0.14;
  return acc;
}

void main() {
  vec2 px = vUv * uResolution;
  float sdf = shapeSdf(px);

  // Soft anti-aliased edge for flyout; notch uses SVG clip-path so keep full coverage inside ears
  float maskAlpha = uIsNotch > 0.5 ? 1.0 : smoothstep(0.9, -0.9, sdf);
  if (maskAlpha <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float edgeDist = max(0.0, -sdf);
  float bevelW = uIsNotch > 0.5
    ? clamp(uResolution.y * 0.34, 10.0, 26.0)
    : 28.0;

  // Convex spherical water-droplet meniscus profile
  float t = clamp(edgeDist / bevelW, 0.0, 1.0);
  float invT = 1.0 - t;
  float domeH = sqrt(max(0.02, 1.0 - invT * invT));
  float slope = invT / max(0.24, domeH);

  vec2 grad2D = calcNormal2D(px);
  // Subtle gentle curvature even in center so droplet feels alive like liquid lens
  vec2 centerOffset = (vUv - vec2(0.5)) * 0.09;
  vec3 N = normalize(vec3(grad2D * slope * 0.88 + centerOffset, 1.0));

  // Snell's Law refraction with R/G/B chromatic dispersion along curved rim
  vec3 V = vec3(0.0, 0.0, -1.0);
  vec3 refR = refract(V, N, 1.0 / 1.43);
  vec3 refG = refract(V, N, 1.0 / 1.50);
  vec3 refB = refract(V, N, 1.0 / 1.58);

  float bendStrength = (uIsNotch > 0.5 ? 24.0 : 30.0) * pow(invT, 1.15) + 3.0;
  vec2 dispR = (refR.xy * bendStrength) / max(uResolution, vec2(1.0));
  vec2 dispG = (refG.xy * bendStrength) / max(uResolution, vec2(1.0));
  vec2 dispB = (refB.xy * bendStrength) / max(uResolution, vec2(1.0));

  // Crystal-clear center (micro-softness only) + slight lens dispersion at edges
  float blurPx = mix(2.2, 0.75, smoothstep(0.0, 0.5, t));
  float rCh = sampleSoft(vUv + dispR, blurPx).r;
  float gCh = sampleSoft(vUv + dispG, blurPx).g;
  float bCh = sampleSoft(vUv + dispB, blurPx).b;
  vec3 refracted = vec3(rCh, gCh, bCh);

  // Subtle liquid optical saturation boost (water droplets make colors behind pop slightly)
  float luma = dot(refracted, vec3(0.299, 0.587, 0.114));
  refracted = mix(vec3(luma), refracted, 1.24);

  // Crisp Schlick Fresnel reflection along steep curved edges
  float fresnel = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.35);

  // Dual studio specular reflections catching the curved liquid meniscus
  vec3 L1 = normalize(vec3(-0.42, -0.78, 0.58));
  vec3 L2 = normalize(vec3(0.38, 0.84, 0.45));
  vec3 H1 = normalize(L1 + vec3(0.0, 0.0, 1.0));
  vec3 H2 = normalize(L2 + vec3(0.0, 0.0, 1.0));
  float specTop = pow(max(dot(N, H1), 0.0), 28.0);
  float specBot = pow(max(dot(N, H2), 0.0), 22.0);

  // Razor-crisp bright specular meniscus line hugging outer 2.5px rim
  // For Notch, fade the bright rim smoothly at the top-left/top-right concave bezel ear tips
  float topEarAtten = uIsNotch > 0.5
    ? smoothstep(0.0, uEar * 1.15, px.y)
    : 1.0;
  float outerRimLine = smoothstep(3.4, 0.4, edgeDist) * topEarAtten;
  float innerBevelGlow = smoothstep(14.0, 2.5, edgeDist) * (1.0 - outerRimLine * 0.5) * topEarAtten;

  // Bottom caustic light concentration (light focusing at bottom belly of water droplet)
  float bottomCaustic = smoothstep(0.55, 1.0, vUv.y) * pow(invT, 1.45) * 0.34;

  // Dynamic cursor-tracking specular glint across curved glass
  vec2 ptrUv = uPointer / max(uResolution, vec2(1.0));
  float ptrDist = length((vUv - ptrUv) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0));
  float ptrGlint = uHovered * exp(-ptrDist * ptrDist * 5.2) * (0.14 + 0.52 * fresnel + 0.45 * outerRimLine);

  // Adaptive crystal legibility tint (transparent & glossy — NOT opaque grey glassmorphism)
  vec3 color;
  if (uIsNotch > 0.5) {
    // Notch always uses crisp white media typography, so apply gentle crystal-smoke optical depth
    vec3 crystalTint = vec3(0.06, 0.08, 0.12);
    color = mix(refracted, crystalTint, 0.34);
    color += vec3(0.92, 0.96, 1.0) * (fresnel * 0.34 + specTop * 0.46 + specBot * 0.24 + bottomCaustic);
    color += vec3(1.0) * (outerRimLine * 0.52 + innerBevelGlow * 0.11 + ptrGlint);
  } else if (uIsLight > 0.5) {
    // Light Liquid Glass: crystal-clear bright water drop over light desktop
    vec3 crystalTint = vec3(0.96, 0.98, 1.0);
    color = mix(refracted, crystalTint, 0.36);
    color += vec3(1.0) * (fresnel * 0.46 + specTop * 0.55 + specBot * 0.28 + bottomCaustic * 0.85);
    color += vec3(1.0) * (outerRimLine * 0.65 + innerBevelGlow * 0.16 + ptrGlint * 0.8);
    // Subtle dark hairline outer contrast for light backgrounds
    color -= vec3(0.14, 0.16, 0.22) * smoothstep(1.3, 0.0, edgeDist) * 0.45;
  } else {
    // Dark Liquid Glass: crystal-clear obsidian water drop over dark desktop
    vec3 crystalTint = vec3(0.06, 0.08, 0.13);
    color = mix(refracted, crystalTint, 0.36);
    color += vec3(0.90, 0.95, 1.0) * (fresnel * 0.32 + specTop * 0.44 + specBot * 0.24 + bottomCaustic);
    color += vec3(1.0) * (outerRimLine * 0.48 + innerBevelGlow * 0.10 + ptrGlint);
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), maskAlpha);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Generates a high-detail architectural/wallpaper reference texture for Dashboard previews
 * and browser simulation so Snell's Law edge refraction & chromatic dispersion are immediately visible.
 */
function buildPreviewBackdropCanvas(
  width: number,
  height: number,
  isLight: boolean
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  // Base gradient matching the preview stage backdrop
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (isLight) {
    bg.addColorStop(0, "#DCE8F7");
    bg.addColorStop(0.5, "#EEF3FA");
    bg.addColorStop(1, "#D5E2F5");
  } else {
    bg.addColorStop(0, "#1A2538");
    bg.addColorStop(0.5, "#111827");
    bg.addColorStop(1, "#1D283E");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft luminous color bands that visibly bend & split at the glass edges
  const orb1 = ctx.createRadialGradient(
    width * 0.22,
    height * 0.24,
    8,
    width * 0.22,
    height * 0.24,
    width * 0.5
  );
  orb1.addColorStop(0, isLight ? "rgba(56, 189, 248, 0.52)" : "rgba(96, 165, 250, 0.52)");
  orb1.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(
    width * 0.78,
    height * 0.72,
    8,
    width * 0.78,
    height * 0.72,
    width * 0.52
  );
  orb2.addColorStop(0, isLight ? "rgba(167, 139, 250, 0.45)" : "rgba(139, 92, 246, 0.42)");
  orb2.addColorStop(1, "rgba(167, 139, 250, 0)");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Crisp subtle geometric grid lines so Snell's Law bending is optically unmistakable!
  ctx.strokeStyle = isLight
    ? "rgba(30, 58, 138, 0.16)"
    : "rgba(226, 238, 255, 0.18)";
  ctx.lineWidth = 1.25;
  const step = 22;
  for (let x = 0; x <= width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Diagonal light ribbon
  ctx.strokeStyle = isLight
    ? "rgba(255, 255, 255, 0.7)"
    : "rgba(191, 219, 254, 0.28)";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(-20, height * 0.85);
  ctx.lineTo(width + 20, height * 0.15);
  ctx.stroke();

  return c;
}

interface LiquidUniforms {
  uBackdrop: WebGLUniformLocation | null;
  uResolution: WebGLUniformLocation | null;
  uRadius: WebGLUniformLocation | null;
  uEar: WebGLUniformLocation | null;
  uIsNotch: WebGLUniformLocation | null;
  uIsLight: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;
  uHovered: WebGLUniformLocation | null;
}

export function LiquidGlassCanvas({
  mode,
  theme = "dark",
  cornerRadius = 18,
  earWidth = 0,
  className = "",
  style,
  liveCapture,
  pointerRef,
}: LiquidGlassCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glStateRef = useRef<{
    gl: WebGLRenderingContext;
    program: WebGLProgram;
    texture: WebGLTexture;
    uniforms: LiquidUniforms;
    hasLiveTexture: boolean;
  } | null>(null);

  const propsRef = useRef({ mode, theme, cornerRadius, earWidth });
  propsRef.current = { mode, theme, cornerRadius, earWidth };

  // Initialize WebGL pipeline + render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
    } catch {
      gl = null;
    }
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    if (!texture) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const uniforms = {
      uBackdrop: gl.getUniformLocation(program, "uBackdrop"),
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uRadius: gl.getUniformLocation(program, "uRadius"),
      uEar: gl.getUniformLocation(program, "uEar"),
      uIsNotch: gl.getUniformLocation(program, "uIsNotch"),
      uIsLight: gl.getUniformLocation(program, "uIsLight"),
      uPointer: gl.getUniformLocation(program, "uPointer"),
      uHovered: gl.getUniformLocation(program, "uHovered"),
    };

    const previewCanvas = buildPreviewBackdropCanvas(
      256,
      192,
      propsRef.current.theme === "light" && propsRef.current.mode === "flyout"
    );
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      previewCanvas
    );

    glStateRef.current = {
      gl,
      program,
      texture,
      uniforms,
      hasLiveTexture: false,
    };

    const drawFrame = () => {
      const st = glStateRef.current;
      if (!st || !canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(2, canvas.clientWidth);
      const cssH = Math.max(2, canvas.clientHeight);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const {
        mode: curMode,
        theme: curTheme,
        cornerRadius: curRadius,
        earWidth: curEar,
      } = propsRef.current;
      const ptr = pointerRef?.current ?? {
        x: cssW * 0.5,
        y: cssH * 0.5,
        hovered: false,
      };

      st.gl.viewport(0, 0, targetW, targetH);
      st.gl.clearColor(0, 0, 0, 0);
      st.gl.clear(st.gl.COLOR_BUFFER_BIT);

      st.gl.useProgram(st.program);
      st.gl.activeTexture(st.gl.TEXTURE0);
      st.gl.bindTexture(st.gl.TEXTURE_2D, st.texture);
      st.gl.uniform1i(st.uniforms.uBackdrop, 0);
      st.gl.uniform2f(st.uniforms.uResolution, cssW, cssH);
      st.gl.uniform1f(st.uniforms.uRadius, curRadius);
      st.gl.uniform1f(st.uniforms.uEar, curEar);
      st.gl.uniform1f(st.uniforms.uIsNotch, curMode === "notch" ? 1.0 : 0.0);
      st.gl.uniform1f(st.uniforms.uIsLight, curTheme === "light" ? 1.0 : 0.0);
      st.gl.uniform2f(st.uniforms.uPointer, ptr.x, ptr.y);
      st.gl.uniform1f(st.uniforms.uHovered, ptr.hovered ? 1.0 : 0.0);
      st.gl.drawArrays(st.gl.TRIANGLES, 0, 6);
    };

    let rafId = 0;
    const tick = () => {
      drawFrame();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      glStateRef.current = null;
      gl.deleteTexture(texture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [pointerRef]);

  // Update preview texture if theme flips in non-live preview mode
  useEffect(() => {
    const st = glStateRef.current;
    if (!st || st.hasLiveTexture) return;
    const previewCanvas = buildPreviewBackdropCanvas(
      256,
      192,
      theme === "light" && mode === "flyout"
    );
    st.gl.bindTexture(st.gl.TEXTURE_2D, st.texture);
    st.gl.texImage2D(
      st.gl.TEXTURE_2D,
      0,
      st.gl.RGBA,
      st.gl.RGBA,
      st.gl.UNSIGNED_BYTE,
      previewCanvas
    );
  }, [theme, mode]);

  // Live Windows desktop backdrop capture loop (Option 1: real desktop pixel refraction)
  useEffect(() => {
    if (!liveCapture || !liveCapture.enabled || !isTauriRuntime()) return;

    let active = true;
    let inFlight = false;

    const grab = async () => {
      if (!active || inFlight) return;
      const st = glStateRef.current;
      if (!st) return;

      const rect = liveCapture.getRect();
      if (rect.width < 16 || rect.height < 16) return;

      inFlight = true;
      try {
        const frame = await kovaBridge.captureWindowBackdrop(
          liveCapture.windowLabel,
          rect
        );
        if (active && frame && glStateRef.current) {
          const { gl, texture } = glStateRef.current;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            frame.width,
            frame.height,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            frame.rgba
          );
          glStateRef.current.hasLiveTexture = true;
        }
      } finally {
        inFlight = false;
      }
    };

    grab();
    const timer = setInterval(grab, Math.max(55, liveCapture.intervalMs));
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    liveCapture?.enabled,
    liveCapture?.windowLabel,
    liveCapture?.intervalMs,
    liveCapture?.refreshToken,
  ]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`liquid-glass-webgl-${mode}`}
      aria-hidden="true"
      className={`pointer-events-none block ${className}`}
      style={style}
    />
  );
}
