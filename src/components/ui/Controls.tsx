import { motion } from "motion/react";
import { KOVA_SPRINGS } from "@/hooks/useKova";

interface SpringSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
  id?: string;
}

export function SpringSwitch({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
  id,
}: SpringSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`kova-pressable relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
        checked
          ? "border-white/30 bg-[#E5EAF3]"
          : "border-white/12 bg-white/[0.06] hover:border-white/22"
      } ${disabled ? "opacity-45" : ""}`}
    >
      <motion.span
        layout
        transition={KOVA_SPRINGS.switchKnob}
        className={`block h-4.5 w-4.5 rounded-full shadow-sm ${
          checked ? "ml-auto bg-[#0A0C10]" : "mr-auto bg-[#A1A8B8]"
        }`}
      />
    </button>
  );
}

interface PrecisionSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  displayValue: string;
  hint?: string;
  onChange: (value: number) => void;
}

export function PrecisionSlider({
  label,
  value,
  min,
  max,
  step = 1,
  displayValue,
  hint,
  onChange,
}: PrecisionSliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-[13px] font-medium text-[#F3F5F9]">
            {label}
          </span>
          {hint && (
            <p className="text-[11px] text-[#7B8498] leading-snug">{hint}</p>
          )}
        </div>
        <span className="kova-tabular rounded-md border border-white/8 bg-white/[0.04] px-2 py-0.5 text-[12px] font-medium text-[#D6DCE8]">
          {displayValue}
        </span>
      </div>
      <div className="relative flex items-center">
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="kova-range"
          style={{
            background: `linear-gradient(to right, rgba(229,234,243,0.75) 0%, rgba(229,234,243,0.75) ${pct}%, rgba(255,255,255,0.10) ${pct}%, rgba(255,255,255,0.10) 100%)`,
          }}
        />
      </div>
    </div>
  );
}

interface SparklineChartProps {
  values: number[];
  max?: number;
  strokeColor: string;
  height?: number;
  ariaLabel: string;
}

export function SparklineChart({
  values,
  max = 100,
  strokeColor,
  height = 38,
  ariaLabel,
}: SparklineChartProps) {
  const width = 180;
  const safeValues = values.length >= 2 ? values : [0, values[0] ?? 0];
  const effectiveMax = Math.max(max, ...safeValues, 1);

  const coords = safeValues.map((v, i) => {
    const x = (i / (safeValues.length - 1)) * width;
    const clamped = Math.max(0, Math.min(effectiveMax, v));
    const y = height - 4 - (clamped / effectiveMax) * (height - 8);
    return { x, y };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;
  const gradId = `spark-${ariaLabel.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
