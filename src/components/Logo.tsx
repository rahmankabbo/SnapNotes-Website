import { cn } from "@/utils/cn";

/**
 * SnapNotes wordmark + monogram.
 *
 * The mark is a dark rounded tile evoking both a note card and a snapshot
 * frame, with two clean lines for body text and a small amber "capture dot"
 * in the top-right (the "flash" when a snap is saved). A tiny amber corner
 * notch on the bottom-right suggests the folded corner of a captured image.
 */
export default function Logo({
  className,
  light = false,
  size = 28,
  wordmark = true,
}: {
  className?: string;
  light?: boolean;
  size?: number;
  wordmark?: boolean;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-3 select-none", className)}
      aria-label="SnapNotes"
    >
      <span
        className="relative grid place-items-center shrink-0"
        style={{ width: size, height: size }}
      >
        <MarkSvg light={light} />
      </span>
      {wordmark && (
        <span
          className={cn(
            "font-display text-[20px] sm:text-[21px] font-semibold leading-none tracking-[-0.025em]",
            light ? "text-white" : "text-ink-950"
          )}
        >
          Snap
          <span
            className={cn(
              light ? "text-snap-300" : "text-snap-500"
            )}
          >
            Notes
          </span>
        </span>
      )}
    </span>
  );
}

function MarkSvg({ light }: { light: boolean }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width="100%"
      height="100%"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sn-mark-bg" x1="0" x2="40" y1="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light ? "#2b2b31" : "#0b0b0d"} />
          <stop offset="1" stopColor={light ? "#1e1e23" : "#141417"} />
        </linearGradient>
        <radialGradient id="sn-dot" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(29 11) rotate(135) scale(5.6)">
          <stop offset="0" stopColor="#ffd9a3" />
          <stop offset=".6" stopColor="#fb9e33" />
          <stop offset="1" stopColor="#e16507" />
        </radialGradient>
      </defs>

      {/* tile */}
      <rect x="1" y="1" width="38" height="38" rx="10" fill="url(#sn-mark-bg)" />

      {/* subtle inner border highlight */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        stroke={light ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)"}
      />

      {/* capture bracket / folded corner bottom-right (snapshot edge) */}
      <path
        d="M25 31.2h5.8a3 3 0 0 0 3-3V22.4"
        stroke={light ? "#ffbe66" : "#f57f11"}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* note lines */}
      <path
        d="M8.5 14.2h16.8M8.5 20.2h11.5"
        stroke={light ? "rgba(255,255,255,0.82)" : "#ffffff"}
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* capture dot top-right (flash indicator) */}
      <circle cx="29" cy="11" r="4" fill="url(#sn-dot)" />
      <circle
        cx="29"
        cy="11"
        r="4"
        fill="none"
        stroke={light ? "rgba(255,255,255,0.08)" : "rgba(255,190,102,0.35)"}
      />
    </svg>
  );
}
