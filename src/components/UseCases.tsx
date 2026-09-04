import { motion, useReducedMotion } from "framer-motion";
import { Container, Reveal } from "./ui";
import { useCases } from "@/lib/content";
import { cn } from "@/utils/cn";

export default function UseCases() {
  const reduce = useReducedMotion();
  return (
    <section id="use-cases" className="relative scroll-mt-20 overflow-hidden py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-1/2 h-[640px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-snap-100/55 blur-[130px]" />
      </div>
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-600">
            Use cases
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
            Built around how you actually learn.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-800/65">
            Whether you&rsquo;re studying, shipping code or exploring an idea,
            the pattern is the same: keep the moment, keep the context.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 pb-2 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((uc, i) => (
            <Reveal key={uc.audience} delay={i * 0.06}>
              <motion.figure
                whileHover={reduce ? {} : { y: -5 }}
                transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="group flex h-full flex-col gap-4 rounded-3xl border border-ink-950/[0.06] bg-white/90 p-5 transition-shadow hover:shadow-[0_26px_70px_-36px_rgba(15,15,18,0.45)]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-ink-950/[0.05] px-3 py-1 text-[12px] font-semibold text-ink-800/80">
                    {uc.audience}
                  </span>
                  <span className="grid h-6 w-6 place-items-center rounded-md text-[11px] font-bold text-ink-950/35 transition-colors group-hover:text-snap-600">
                    <Arrow />
                  </span>
                </div>

                {/* mini capture demo */}
                <div className="relative overflow-hidden rounded-xl border border-ink-950/[0.06] bg-[#101014] p-2.5">
                  <div className="flex items-center gap-1.5 pb-2">
                    <span className="h-2 w-2 rounded-full bg-snap-400/80" />
                    <span className="h-1.5 w-24 rounded bg-white/15" />
                  </div>
                  <div className="flex items-center gap-2 rounded-lg bg-ink-900/60 p-2">
                    <div className="relative grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-md bg-ink-800">
                      <Bars accent={accentFor(i)} />
                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 text-[8px] font-bold tabular-nums text-white">
                        {uc.snapshot}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="mb-1 inline-block rounded bg-snap-500/20 px-1.5 py-px text-[9px] font-semibold text-snap-300">
                        {uc.note.label.split(" — ")[0]}
                      </span>
                      <p className="truncate text-[11.5px] text-white/85">{uc.note.label}</p>
                      <p className="text-[9px] text-white/40">@{uc.note.tag}</p>
                    </div>
                  </div>
                </div>

                <figcaption>
                  <h3 className="text-[17px] font-semibold tracking-tight text-ink-950">
                    {uc.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-ink-800/60">
                    {uc.description}
                  </p>
                </figcaption>
              </motion.figure>
            </Reveal>
          ))}

          {/* small add-card */}
          <Reveal className="sm:col-span-2 lg:col-span-3" delay={0.1}>
            <div className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-3xl border border-dashed border-ink-950/15 px-6 py-8 text-center",
            )}>
              <p className="text-[15px] font-medium text-ink-900">
                Watching a course? Studying a paper? Really — <span className="text-snap-600">it starts with the same one tap.</span>
              </p>
              <p className="text-[13px] text-ink-800/50">Capture anywhere in the browser, keep it with your notes.</p>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
      <path d="M6 14 14 6M8.5 6H14v5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const palettes = ["#fff3e2", "#e3f1ff", "#e7f8ee", "#fbeef2", "#eef3e4"];

function accentFor(i: number) {
  return palettes[i % palettes.length];
}

function Bars({ accent }: { accent: string }) {
  return (
    <svg viewBox="0 0 60 48" className="h-full w-full opacity-90" fill="none" aria-hidden="true">
      <rect x="8" y="16" width="9" height="18" rx="2" fill="#fff" opacity="0.35" />
      <rect x="19" y="9" width="9" height="24" rx="2" fill="#fff" opacity="0.5" />
      <rect x="30" y="20" width="9" height="13" rx="2" fill="#fff" opacity="0.28" />
      <rect x="41" y="5" width="9" height="28" rx="2" fill={accent} opacity="0.95" />
    </svg>
  );
}
