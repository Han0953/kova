import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

export function KovaMarkIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="5.5"
        fill="#0D1017"
        stroke="currentColor"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <path
        d="M7.5 2H16.5C15.9 2 15.5 2.4 15.4 3L15.2 4.3C15.05 5.1 14.35 5.6 13.55 5.6H10.45C9.65 5.6 8.95 5.1 8.8 4.3L8.6 3C8.5 2.4 8.1 2 7.5 2Z"
        fill="#050507"
        stroke="currentColor"
        strokeOpacity="0.55"
        strokeWidth="0.9"
      />
      <path
        d="M8.5 8.5V17.5M8.5 13.2L14.4 8.5M11.1 11.4L15.2 17.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function PlayIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M4.2 2.9C4.2 2.35 4.8 2.02 5.27 2.31L13.1 7.41C13.53 7.69 13.53 8.31 13.1 8.59L5.27 13.69C4.8 13.98 4.2 13.65 4.2 13.1V2.9Z" />
    </svg>
  );
}

export function PauseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <rect x="3.5" y="2.6" width="3.3" height="10.8" rx="1" />
      <rect x="9.2" y="2.6" width="3.3" height="10.8" rx="1" />
    </svg>
  );
}

export function PrevTrackIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.6" y="3.2" width="1.9" height="9.6" rx="0.7" />
      <path d="M12.9 3.6C12.9 3.08 12.32 2.77 11.88 3.06L5.55 7.46C5.18 7.72 5.18 8.28 5.55 8.54L11.88 12.94C12.32 13.23 12.9 12.92 12.9 12.4V3.6Z" />
    </svg>
  );
}

export function NextTrackIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <rect x="11.5" y="3.2" width="1.9" height="9.6" rx="0.7" />
      <path d="M3.1 3.6C3.1 3.08 3.68 2.77 4.12 3.06L10.45 7.46C10.82 7.72 10.82 8.28 10.45 8.54L4.12 12.94C3.68 13.23 3.1 12.92 3.1 12.4V3.6Z" />
    </svg>
  );
}

export function CpuIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
      {...props}
    >
      <rect x="4.5" y="4.5" width="9" height="9" rx="1.8" />
      <rect x="7" y="7" width="4" height="4" rx="0.7" fill="currentColor" stroke="none" />
      <path d="M6.8 2V4.5M11.2 2V4.5M6.8 13.5V16M11.2 13.5V16M2 6.8H4.5M2 11.2H4.5M13.5 6.8H16M13.5 11.2H16" strokeLinecap="round" />
    </svg>
  );
}

export function GpuIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.2" y="4.5" width="13.6" height="8.5" rx="2" />
      <circle cx="7.2" cy="8.75" r="2.2" />
      <path d="M12.2 7.2H13.6M12.2 10.3H13.6M5 13V15M9 13V15" strokeLinecap="round" />
    </svg>
  );
}

export function RamIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="5" width="14" height="7" rx="1.5" />
      <path d="M5.2 7.2V9.8M9 7.2V9.8M12.8 7.2V9.8M4.5 12V14.2M7.5 12V14.2M10.5 12V14.2M13.5 12V14.2" strokeLinecap="round" />
    </svg>
  );
}

export function BatteryIcon({
  size = 16,
  charging = false,
  ...props
}: IconProps & { charging?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="5" width="12.5" height="8" rx="1.8" />
      <path d="M16 7.4V10.6" strokeLinecap="round" strokeWidth="1.8" />
      {charging ? (
        <path
          d="M8.8 6.8L7.2 9.2H9.2L7.8 11.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <rect x="4.1" y="7" width="5.2" height="4" rx="0.6" fill="currentColor" stroke="none" />
      )}
    </svg>
  );
}

export function NetworkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M5.8 4.2V13.8M5.8 13.8L3.4 11.3M5.8 13.8L8.2 11.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.2 13.8V4.2M12.2 4.2L9.8 6.7M12.2 4.2L14.6 6.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DashboardIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.5" y="2.5" width="5.5" height="7" rx="1.4" />
      <rect x="10" y="2.5" width="5.5" height="4.5" rx="1.4" />
      <rect x="10" y="9" width="5.5" height="6.5" rx="1.4" />
      <rect x="2.5" y="11.5" width="5.5" height="4" rx="1.4" />
    </svg>
  );
}

export function NotchIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.2" y="3" width="13.6" height="12" rx="2.4" />
      <path d="M6.2 3H11.8L11.3 5.5C11.15 6.1 10.65 6.5 10.05 6.5H7.95C7.35 6.5 6.85 6.1 6.7 5.5L6.2 3Z" fill="currentColor" />
    </svg>
  );
}

export function TelemetryIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M2.2 10.5H5.2L7 5.2L10.3 13L12.3 8.5H15.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SystemIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 5.5H15M3 12.5H15" strokeLinecap="round" />
      <circle cx="6.5" cy="5.5" r="1.8" fill="var(--kova-surface-1)" />
      <circle cx="11.5" cy="12.5" r="1.8" fill="var(--kova-surface-1)" />
    </svg>
  );
}

export function TrayIconGlyph({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.2" y="3" width="13.6" height="12" rx="2.2" />
      <path d="M2.2 11.4H15.8" />
      <path d="M11 13.2H13.5" strokeLinecap="round" />
    </svg>
  );
}

export function PowerIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
      {...props}
    >
      <path d="M8 2.2V7.2" strokeLinecap="round" />
      <path d="M4.6 4.4A5 5 0 1 0 11.4 4.4" strokeLinecap="round" />
    </svg>
  );
}

export function MinimizeIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 7H11" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" strokeLinecap="round" />
    </svg>
  );
}

export function RefreshIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M13 8A5 5 0 1 1 11.5 4.5" strokeLinecap="round" />
      <path d="M11.8 2.5V5H9.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MusicNoteIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path d="M7.2 13.2V5.2L14 3.8V11.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5.4" cy="13.2" r="1.8" />
      <circle cx="12.2" cy="11.8" r="1.8" />
    </svg>
  );
}

export function SunIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <circle cx="9" cy="9" r="3.2" />
      <path
        d="M9 2.2V3.8M9 14.2V15.8M2.2 9H3.8M14.2 9H15.8M4.2 4.2L5.3 5.3M12.7 12.7L13.8 13.8M13.8 4.2L12.7 5.3M5.3 12.7L4.2 13.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M14.5 11.2A5.8 5.8 0 0 1 6.8 3.5a6.2 6.2 0 1 0 7.7 7.7Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DropletIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M9 2.6C9 2.6 4.2 8.1 4.2 11.3a4.8 4.8 0 0 0 9.6 0C13.8 8.1 9 2.6 9 2.6Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.8 11.6a2.3 2.3 0 0 0 2.2 1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
