import { motion, useReducedMotion } from "framer-motion";
import { Container, Reveal } from "./ui";

export default function WhySnapNotes() {
  const reduce = useReducedMotion();
  return (
    <section className="relative bg-ink-950 py-24 text-white sm:py-32">
      <div className="pointer-events-none absolute inset-0 opacity-[0.05] dot-pattern" />
      <Container className="relative">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-300">
            Why SnapNotes
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Your browser already has the context. SnapNotes keeps it.
          </h2>
        </Reveal>

        <div className="mx-auto mt-14 max-w-4xl space-y-10">
          {/* traditional */}
          <Reveal>
            <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-6 sm:p-8">
              <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-white/45">
                <span className="h-1.5 w-1.5 rounded-full bg-white/30" /> The scattered way
                <span className="ml-auto hidden text-[12px] font-normal text-white/30 sm:inline">about a dozen steps</span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {["Video", "Screenshot tool", "Clipboard", "Notes App", "Copy timestamp", "Switch window", "Re-type", "Lose context"].map((s, i) => (
                  <motion.span
                    key={s}
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.04 }}
                    className={i === 7 ? "rounded-xl bg-red-500/15 px-3 py-2 text-[13px] font-medium text-red-300/90 ring-1 ring-red-400/25" : "rounded-xl bg-white/[0.05] px-3 py-2 text-[13px] text-white/65 ring-1 ring-white/10"}
                  >
                    {s}
                    {i < 7 && <Chev />}
                  </motion.span>
                ))}
              </div>
            </div>
          </Reveal>

          {/* arrow */}
          <Reveal>
            <div className="flex justify-center text-snap-400">
              <svg viewBox="0 0 24 24" className="h-6 w-6 rotate-90" fill="none" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </Reveal>

          {/* snapnotes */}
          <Reveal delay={0.05}>
            <div className="relative rounded-3xl border border-snap-400/25 bg-gradient-to-b from-snap-500/10 to-transparent p-6 ring-1 ring-inset ring-white/5 sm:p-8">
              <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-snap-400" /> With SnapNotes
                <span className="ml-auto text-[12px] font-normal text-white/35">3 steps, one place</span>
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {["Video", "Snap", "Note", "Done"].map((s, i) => (
                  <motion.span
                    key={s}
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.15 + i * 0.08 }}
                    className={
                      i === 2
                        ? "rounded-xl bg-snap-500 px-3.5 py-2 text-[13px] font-semibold text-white shadow-lg shadow-snap-500/25"
                        : i === 3
                          ? "rounded-xl bg-emerald-400/15 px-3.5 py-2 text-[13px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25"
                          : "rounded-xl bg-white/[0.06] px-3.5 py-2 text-[13px] font-medium text-white/80 ring-1 ring-white/10"
                    }
                  >
                    {s}
                    {i < 3 && <Chev />}
                  </motion.span>
                ))}
              </div>
              <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/55">
                The context — the page, the slide, the timestamp — never leaves.
                SnapNotes keeps it beside the note instead of making you chase it.
              </p>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function Chev() {
  return (
    <svg viewBox="0 0 16 16" className="ml-1.5 inline h-3 w-3 text-white/20" fill="none" aria-hidden="true">
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
