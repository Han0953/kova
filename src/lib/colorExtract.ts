import { clampRgbToSubtleAmbient } from "@/lib/formatters";

const DEFAULT_AMBIENT_RGB = "203, 213, 225";
const colorCache = new Map<string, string>();

export function extractAmbientRgbFromImage(
  dataUrl: string | null
): Promise<string> {
  if (!dataUrl) {
    return Promise.resolve(DEFAULT_AMBIENT_RGB);
  }

  const cached = colorCache.get(dataUrl);
  if (cached) {
    return Promise.resolve(cached);
  }

  if (typeof document === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(DEFAULT_AMBIENT_RGB);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(DEFAULT_AMBIENT_RGB);
          return;
        }
        ctx.drawImage(img, 0, 0, 16, 16);
        const { data } = ctx.getImageData(0, 0, 16, 16);

        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let weightSum = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a < 120) continue;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const weight = 1 + (max - min) / 128;
          sumR += r * weight;
          sumG += g * weight;
          sumB += b * weight;
          weightSum += weight;
        }

        if (weightSum <= 0) {
          resolve(DEFAULT_AMBIENT_RGB);
          return;
        }

        const rgb = clampRgbToSubtleAmbient(
          sumR / weightSum,
          sumG / weightSum,
          sumB / weightSum
        );
        if (colorCache.size > 32) {
          colorCache.clear();
        }
        colorCache.set(dataUrl, rgb);
        resolve(rgb);
      } catch {
        resolve(DEFAULT_AMBIENT_RGB);
      }
    };

    img.onerror = () => resolve(DEFAULT_AMBIENT_RGB);
    img.src = dataUrl;
  });
}
