import { motion, useReducedMotion } from "framer-motion";
import { Container, Reveal } from "./ui";
import BrowserFrame from "./browser/BrowserFrame";
import ProductUI from "./browser/ProductUI";

const ANNOTATIONS = [
  { label: "Watch the lecture", detail: "Content stays front and centre", x: "8%", y: "18%", n: "A" },
  { label: "Press S to snap", detail: "Capture fires instantly", x: "72%", y: "26%", n: "B", accent: true },
  { label: "Timestamp arrives", detail: "02:47 · Binary Search", x: "70%", y: "64%", n: "C", accent: true },
  { label: "Note keeps context", detail: "Capture + your words", x: "8%", y: "78%", n: "D" },
];

export default function ProductShowcase() {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden bg-ink-950 py-24 text-white sm:py-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="dot-pattern absolute inset-0 opacity-[0.05]" />
        <div className="absolute -left-40 top-0 h-[500px] w-[500px] rounded-full bg-snap-500/10 blur-[120px]" />
        <div className="absolute -right-32 bottom-0 h-[420px] w-[420px] rounded-full bg-white/[0.03] blur-[100px]" />
      </div>

      <Container className="relative">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-300">
            See it working
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            An interface that gets out of the way.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-white/55">
            A live walkthrough of the core flow: read or watch → snap → the
            timestamp is attached → your note keeps the context.
          </p>
        </Reveal>

        <Reveal delay={0.1} y={30} className="relative mt-16">
          {/* annotation layer (desktop) */}
          <div className="pointer-events-none absolute inset-0 z-20 hidden lg:block">
            {ANNOTATIONS.map((a) => (
              <figure
                key={a.label}
                className="absolute -translate-x-0"
                style={{ left: a.x, top: a.y }}
              >
                <motion.div
                  initial={reduce ? false : { opacity: 0, scale: 0.9, y: 8 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 }}
                  className="flex -translate-x-1/2 flex-col items-start gap-1 rounded-xl border border-white/10 bg-ink-900/80 px-3 py-2 backdrop-blur"
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-white/90">
                    <span className="grid h-5 w-5 place-items-center rounded-md text-[10px] font-bold text-white" style={{ background: a.accent ? "#f57f11" : "#2b2b31" }}>
                      {a.n}
                    </span>
                    {a.label}
                  </span>
                  <span className="text-[12px] text-white/45">{a.detail}</span>
                </motion.div>
              </figure>
            ))}
          </div>

          <div className="mx-auto max-w-5xl">
            <div className="rounded-[26px] bg-gradient-to-b from-white/[0.08] to-transparent p-[1.5px]">
              <div className="overflow-hidden rounded-[25px] bg-ink-900 p-2 sm:p-3">
                <BrowserFrame url="lecture.app/watch?v=binary-search-trees">
                  <ProductUI />
                </BrowserFrame>
              </div>
            </div>
          </div>
        </Reveal>

        {/* step legend */}
        <Reveal delay={0.15} className="mx-auto mt-12 flex max-w-2xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[14px] text-white/55">
          {[
            ["1", "Learn — watch the lecture normally"],
            ["2", "Snap — capture the moment you hit S"],
            ["3", "Note — write while it's still on screen"],
          ].map(([n, t]) => (
            <span key={n} className="inline-flex items-center gap-2">
              <span className="text-snap-300 font-semibold">{n}</span> {t}
            </span>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
