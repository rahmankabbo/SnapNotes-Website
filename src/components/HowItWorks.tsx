import { motion, useReducedMotion } from "framer-motion";
import { Container, Reveal } from "./ui";

const STEPS = [
  {
    n: "01",
    k: "Learn",
    title: "Watch, read or research",
    body: "Browse the way you normally would — a lecture, a paper, a tutorial, a thread.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 6.2C10.2 4.3 7.4 3 4 3v14.6c3.4 0 6.2 1.3 8 3 1.8-1.7 4.6-3 8-3V3c-3.4 0-6.2 1.3-8 3.2Z" />
      </svg>
    ),
  },
  {
    n: "02",
    k: "Snap",
    title: "Capture the moment",
    body: "Hit the shortcut. SnapNotes grabs the visible area and — for video — the exact timestamp.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="12" cy="12" r="3.4" /><path d="M8.5 5.5 9.6 3.7M15.5 5.5 14.4 3.7" />
      </svg>
    ),
  },
  {
    n: "03",
    k: "Note",
    title: "Keep everything together",
    body: "Add your own words. The snap, the source and your note stay attached in one place.",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3h14a1 1 0 0 1 1 1v13a3 3 0 0 1-3 3H8l-4-4a3 3 0 0 1-.9-2.1V4a1 1 0 0 1 1-1Z" /><path d="M8.5 9h7M8.5 13h4" />
      </svg>
    ),
  },
];

export default function HowItWorks() {
  const reduce = useReducedMotion();
  return (
    <section id="how-it-works" className="relative scroll-mt-20 py-24 sm:py-32">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-600">
            How it works
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
            Three steps. No context lost.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-800/65">
            You never leave the tab. SnapNotes works quietly around your
            existing flow.
          </p>
        </Reveal>

        <div className="relative mt-16 grid gap-6 md:grid-cols-3">
          {/* connector line on desktop */}
          <div className="pointer-events-none absolute left-[16%] right-[16%] top-11 hidden h-px bg-gradient-to-r from-snap-200/0 via-ink-950/15 to-snap-200/0 md:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1}>
              <motion.div
                whileHover={reduce ? {} : { y: -4 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="relative flex flex-col items-start gap-4 rounded-3xl border border-ink-950/[0.06] bg-white/70 p-7 transition-shadow hover:shadow-[0_20px_60px_-30px_rgba(15,15,18,0.35)]"
              >
                <div className="relative flex items-center gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-ink-950 text-white">
                    {s.icon}
                  </span>
                  <span className="font-display text-[13px] font-bold uppercase tracking-[0.2em] text-snap-600">
                    {s.k}
                  </span>
                </div>
                <div>
                  <h3 className="text-[19px] font-semibold tracking-tight text-ink-950">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-800/60">{s.body}</p>
                </div>
                <span className="mt-auto text-5xl font-bold leading-none tracking-tight text-ink-950/[0.06]">
                  {s.n}
                </span>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
