import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Container, Button } from "./ui";
import BrowserFrame from "./browser/BrowserFrame";
import ProductUI from "./browser/ProductUI";
import { GitHubIcon } from "./icons";
import { GITHUB_URL, DOWNLOAD_URL } from "@/lib/content";

export default function Hero() {
  const reduce = useReducedMotion();
  return (
    <section id="top" className="relative overflow-hidden pt-32 pb-16 sm:pt-40">
      {/* background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="hero-grid-bg absolute inset-0" />
        <div className="absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-snap-200/40 blur-[140px]" />
        <div className="absolute top-32 right-[-120px] h-72 w-72 rounded-full bg-ink-900/5 blur-3xl" />
      </div>

      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-ink-950/10 bg-white/70 px-3.5 py-1.5 text-[13px] font-medium text-ink-800 backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-snap-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-snap-500" />
            </span>
            Built for Chromium-based browsers
          </motion.div>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-ink-950 sm:text-6xl md:text-[4.4rem]"
          >
            Capture the moment.
            <br />
            <span className="text-ink-950/70">Keep the knowledge.</span>
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed text-ink-800/70 sm:text-xl"
          >
            SnapNotes helps you capture screenshots, timestamps, ideas and notes
            while browsing or learning — without breaking your flow.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Button href={DOWNLOAD_URL} variant="primary" className="h-12 px-7 text-base">
              Get SnapNotes <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button href={GITHUB_URL} variant="secondary" className="h-12 px-6 text-base">
              <GitHubIcon className="h-4 w-4" /> Explore on GitHub
            </Button>
          </motion.div>

          <motion.p
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-5 inline-flex items-center gap-2 text-[13px] text-ink-800/45"
          >
            <span className="flex gap-0.5" aria-hidden="true">
              {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
                <span key={c} className="h-2 w-2 rounded-full" style={{ background: c }} />
              ))}
            </span>
            Designed for a browser-native, local-first workflow
          </motion.p>
        </div>

        {/* Product showcase */}
        <div className="relative mx-auto mt-16 max-w-5xl">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 34, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <BrowserFrame>
              <ProductUI />
            </BrowserFrame>
          </motion.div>

          {/* floating capture chips */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="absolute -left-4 top-1/4 hidden lg:block"
          >
            <CaptureChip time="0:47" label="Example saved" accent="#f4edff" />
          </motion.div>
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.6 }}
            className="absolute -right-5 bottom-1/4 hidden lg:block"
          >
            <CaptureChip time="2:12" label="Timestamp attached" accent="#e2f5ec" align="right" />
          </motion.div>
        </div>
      </Container>
    </section>
  );
}

function CaptureChip({
  time,
  label,
  accent,
  align = "left",
}: {
  time: string;
  label: string;
  accent: string;
  align?: "left" | "right";
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-ink-950/[0.08] bg-white/85 px-4 py-3 shadow-[0_18px_50px_-20px_rgba(15,15,18,0.4)] backdrop-blur">
      <div
        className="relative grid h-10 w-14 place-items-center overflow-hidden rounded-lg"
        style={{ background: accent }}
      >
        <svg viewBox="0 0 56 40" className="h-7 w-10 text-ink-800/40" fill="none" aria-hidden="true">
          <rect x="10" y="4" width="9" height="32" rx="2" />
          <rect x="21" y="9" width="9" height="22" rx="2" />
          <rect x="32" y="2" width="9" height="28" rx="2" />
          <rect x="43" y="7" width="9" height="26" rx="2" />
        </svg>
        <span className="absolute bottom-0.5 right-0.5 rounded bg-black/55 px-1 text-[8px] font-bold tabular-nums text-white">
          {time}
        </span>
      </div>
      <div className={align === "right" ? "text-right" : ""}>
        <p className="text-[10px] font-medium uppercase tracking-wide text-ink-800/45">{label}</p>
        <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-snap-500" fill="currentColor" aria-hidden="true">
            <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14Zm3.8-6.4H8V4.6a.8.8 0 1 0-1.6 0V9a.8.8 0 0 0 .8.8h4.6a.8.8 0 1 0 0-1.6Z" />
          </svg>
          {time}
        </p>
      </div>
    </div>
  );
}
