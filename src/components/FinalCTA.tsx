import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Camera } from "lucide-react";
import { Container, Button, Reveal } from "./ui";
import { GitHubIcon } from "./icons";
import { GITHUB_URL, DOWNLOAD_URL } from "@/lib/content";
import { cn } from "@/utils/cn";

export default function FinalCTA() {
  const reduce = useReducedMotion();
  return (
    <section id="get-snapnotes" className="relative scroll-mt-20">
      <Container>
        <div className="relative overflow-hidden rounded-[32px] bg-ink-950 px-6 py-24 text-center text-white sm:py-32">
          {/* ambient glow */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute left-1/2 top-[-60px] h-72 w-[640px] -translate-x-1/2 rounded-full bg-snap-500/15 blur-[110px]" />
            <div className="hero-grid-bg absolute inset-0 opacity-50 invert" />
          </div>

          {/* floating snapshot fragments, restrained */}
          <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
            <SnapTag className="left-[7%] top-[20%]" rotate="-rotate-6" delay={0} />
            <SnapTag className="right-[7%] top-[26%]" rotate="rotate-6" delay={1.3} tint="#e8f3ff" />
            <SnapTag className="bottom-[16%] left-[15%]" rotate="rotate-3" delay={0.7} />
          </div>

          <div className="relative mx-auto max-w-2xl py-4">
            <Reveal y={18}>
              <h2 className="font-display text-4xl font-semibold leading-tight tracking-[-0.03em] sm:text-5xl">
                Stop losing the things worth remembering.
              </h2>
              <p className="mx-auto mt-5 max-w-lg text-lg leading-relaxed text-white/60">
                Capture ideas while they&rsquo;re still in front of you — and
                keep them where your notes already live.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <motion.div animate={reduce ? {} : { y: [0, -1.5, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
                <Button href={DOWNLOAD_URL} variant="dark" className="h-12 px-7 text-base">
                  Get SnapNotes
                  <ArrowRight className="h-4 w-4" />
                </Button>
                </motion.div>
                <a
                  href={GITHUB_URL}
                  className="inline-flex h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-base font-medium text-white/90 transition-colors hover:border-white/30 hover:bg-white/5"
                >
                  <GitHubIcon className="h-4 w-4" /> View on GitHub
                </a>
              </div>
              <p className="mt-6 text-[13px] text-white/40">
                Free to use · open source · built for Chromium-based browsers
              </p>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}

function SnapTag({
  className,
  rotate,
  delay,
  tint = "#fff3e2",
}: {
  className: string;
  rotate: string;
  delay: number;
  tint?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      animate={reduce ? {} : { y: [0, -10, 0] }}
      transition={{ duration: 5.5, repeat: Infinity, delay, ease: "easeInOut" }}
      className={cn("absolute", className)}
    >
      <div className={cn("w-36 rounded-2xl border border-white/60 bg-white p-3 shadow-2xl", rotate)}>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-900/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-ink-900/20" />
            <span className="h-1.5 w-1.5 rounded-full bg-ink-900/20" />
          </span>
          <Camera className="h-3 w-3 text-snap-500" />
        </div>
        <div
          className="grid aspect-video place-items-center rounded-lg"
          style={{ background: tint }}
        >
          <span className="flex w-3/5 items-end justify-center gap-1">
            <span className="h-2.5 w-3.5 rounded-[3px] bg-ink-900/25" />
            <span className="h-4 w-3.5 rounded-[3px] bg-ink-900/40" />
            <span className="h-3 w-3.5 rounded-[3px] bg-ink-900/30" />
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-snap-400" />
          <span className="h-1 w-12 rounded bg-ink-900/20" />
          <span className="ml-auto rounded bg-ink-900 px-1 text-[8px] font-bold tabular-nums text-white">
            2:47
          </span>
        </div>
      </div>
    </motion.div>
  );
}
