import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/** 100% success container */
export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>
      {children}
    </div>
  );
}

/** Fade + slight rise on scroll into view. Respects reduced motion. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 22,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "dark";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full text-[15px] font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink-950 text-white hover:bg-ink-900 hover:shadow-[0_10px_30px_-12px_rgba(11,11,13,0.55)] shadow-[0_8px_24px_-16px_rgba(11,11,13,0.6)]",
  secondary:
    "bg-white/70 text-ink-900 ring-1 ring-inset ring-ink-900/12 hover:ring-ink-900/25 hover:bg-white hover:shadow-[0_10px_28px_-18px_rgba(11,11,13,0.5)] backdrop-blur",
  ghost:
    "text-ink-800 hover:text-ink-950 hover:bg-ink-950/5",
  dark: "bg-white text-ink-950 hover:bg-snap-50 hover:shadow-[0_12px_34px_-16px_rgba(0,0,0,0.7)]",
};

export function Button({
  children,
  className,
  variant = "primary",
  href,
  onClick,
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  variant?: Variant;
  href?: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const cls = cn(base, variants[variant], "px-5 py-2.5", className);
  if (href) {
    return (
      <a href={href} className={cls} aria-label={ariaLabel}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-ink-900/10 bg-white/90 px-1.5 font-sans text-[11px] font-semibold text-ink-600 shadow-sm",
        className
      )}
    >
      {children}
    </kbd>
  );
}
