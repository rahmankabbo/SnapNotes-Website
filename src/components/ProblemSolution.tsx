import { motion, useReducedMotion } from "framer-motion";
import { ClipboardList, ScreenShare, Camera } from "lucide-react";
import { Container, Reveal } from "./ui";
import { cn } from "@/utils/cn";

const PAIN = [
  "Pause the video",
  "Switch to a screenshot tool",
  "Open another notes app",
  "Copy the timestamp",
  "Re-type the idea",
  "Lose the page context",
];

function Step({ n, label, sub }: { n: string; label: string; sub: string }) {
  return (
    <div className="relative flex flex-col items-start">
      <div className="surface-card flex w-full flex-col gap-2 rounded-2xl p-5 transition-transform hover:-translate-y-0.5">
        <div className="mb-1 flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950 text-[13px] font-semibold text-white">
          {n}
        </div>
        <h3 className="text-[17px] font-semibold tracking-tight text-ink-950">{label}</h3>
        <p className="text-sm leading-relaxed text-ink-800/60">{sub}</p>
      </div>
    </div>
  );
}

export default function ProblemSolution() {
  const reduce = useReducedMotion();
  return (
    <section className="relative py-24 sm:py-32">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-600">
            The problem
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
            Learning shouldn&rsquo;t mean switching between ten different tools.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-800/65">
            The instant a useful moment surfaces — a diagram, an explanation, a
            snippet — the context lives inside your browser while your ideas end
            up scattered elsewhere.
          </p>
        </Reveal>

        <div className="mt-16 grid items-center gap-10 lg:grid-cols-2">
          {/* Left: the scattered flow */}
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl border border-ink-950/[0.08] bg-white/60 p-6 sm:p-8">
              <div className="dot-pattern absolute inset-0 opacity-40" />
              <div className="relative">
                <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-ink-800/60">
                  <ClipboardList className="h-4 w-4" /> The mental loop
                </p>
                <ul className="space-y-2.5">
                  {PAIN.map((t, i) => (
                    <motion.li
                      key={t}
                      initial={reduce ? false : { opacity: 0, x: -14 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.05 * i + 0.1, duration: 0.4 }}
                      className="flex items-center gap-3"
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-red-50 text-[11px] font-semibold text-red-500/80 ring-1 ring-red-200">
                        {i + 1}
                      </span>
                      <span className="rounded-lg bg-white px-3 py-2 text-sm text-ink-800/75 shadow-sm ring-1 ring-ink-950/[0.05]">
                        {t}
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          {/* Right: SnapNotes flow */}
          <Reveal delay={0.1}>
            <div className="lg:pl-4">
              <p className="mb-6 flex items-center gap-2 text-sm font-semibold text-snap-600">
                <ScreenShare className="h-4 w-4" /> With SnapNotes
              </p>
              <div className="flex flex-col gap-3">
                <FlowRow
                  n={1}
                  line="Video"
                  text="Watch and learn normally — stay in the browser"
                />
                <Arrow />
                <FlowRow
                  n={2}
                  line="Snap"
                  text="Capture the moment — screenshot arrives with its timestamp"
                />
                <Arrow />
                <FlowRow n={3} line="Done" text="Keep the context, keep moving" isDone />
              </div>
            </div>
          </Reveal>
        </div>

        {/* three-step band */}
        <Reveal className="mt-20">
          <div className="mb-8 flex flex-col items-center gap-2 text-center">
            <span className="rounded-full bg-snap-50 px-4 py-1.5 text-[13px] font-semibold text-snap-700 ring-1 ring-snap-200/70">
              A simpler workflow
            </span>
            <p className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink-950">
              Capture → Annotate → Organize
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Step n="01" label="Capture" sub="Snap the diagram, snippet or slide the moment it matters." />
            <Step n="02" label="Annotate" sub="Add your own words while the original context stays visible." />
            <Step n="03" label="Organize" sub="Everything lands in one notebook, timestamped and attached." />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

function Arrow() {
  return (
    <div className="flex items-center gap-1 pl-2 text-snap-500" aria-hidden="true">
      <span className="h-px w-8 bg-snap-300" />
      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
        <path d="M2 6h7M6 2.5 9.5 6 6 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function FlowRow({
  n,
  line,
  text,
  isDone,
}: {
  n: number;
  line: string;
  text: string;
  isDone?: boolean;
}) {
  return (
    <div
      className={cn(
        "surface-card flex w-full items-center gap-4 rounded-2xl p-5 transition-transform hover:-translate-y-0.5",
        isDone && "ring-1 ring-inset ring-snap-300/60"
      )}
    >
      <div
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          isDone ? "bg-snap-500 text-white" : "bg-ink-100 text-ink-900"
        )}
      >
        {isDone ? (
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden="true">
            <path d="m5 10 3.2 3L15 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <span className="text-[15px] font-semibold">{n}</span>
        )}
      </div>
      <div className="min-w-0">
        <p className={cn("flex items-center gap-1.5 text-[16px] font-semibold tracking-tight", isDone ? "text-snap-700" : "text-ink-950")}>
          {line === "Snap" && <Camera className="h-4 w-4 text-snap-500" />}
          {line === "Done" && (
            <svg viewBox="0 0 20 20" className="h-4 w-4 text-snap-600" fill="none" aria-hidden="true">
              <path d="m5 10 3.2 3L15 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          {line}
        </p>
        <p className="text-sm text-ink-800/55">{text}</p>
      </div>
    </div>
  );
}
