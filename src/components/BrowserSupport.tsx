import { Plus } from "lucide-react";
import { Container, Reveal } from "./ui";
import { ChromeMark, EdgeMark, BraveMark, ArcMark } from "./icons";

const BROWSERS = [
  { name: "Google Chrome", mark: ChromeMark, note: "Chromium-based" },
  { name: "Microsoft Edge", mark: EdgeMark, note: "Chromium-based" },
  { name: "Brave", mark: BraveMark, note: "Chromium-based" },
  { name: "Arc", mark: ArcMark, note: "Chromium-based" },
];

export default function BrowserSupport() {
  return (
    <section className="relative py-24 sm:py-32">
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-600">
              Compatibility
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
              Works where you work.
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-800/65">
              SnapNotes is designed for{" "}
              <span className="font-semibold text-ink-950">Chromium-based browsers</span> —
              the engine behind Chrome, Edge, Brave, Arc and many others.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-snap-50 px-4 py-2 text-[13px] font-medium text-snap-700 ring-1 ring-snap-200/70">
              <span className="h-2 w-2 rounded-full bg-snap-500/80" />
              One codebase. Install once, run across Chromium browsers.
            </div>
          </Reveal>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {BROWSERS.map((b, i) => (
              <Reveal key={b.name} delay={i * 0.07} className="h-full min-w-0">
                <div className="surface-card flex h-full flex-col items-center gap-3 rounded-2xl p-4 text-center transition-transform hover:-translate-y-1 sm:flex-row sm:text-left">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border border-ink-950/[0.06] bg-white">
                    <b.mark className="block h-11 w-11 shrink-0" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] leading-snug font-semibold text-ink-950 sm:text-[15px]">{b.name}</p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-800/60 sm:text-[12px]">{b.note}</p>
                  </div>
                </div>
              </Reveal>
            ))}
            <Reveal delay={0.28} className="col-span-2">
              <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-dashed border-ink-950/15 px-4 py-5 text-center text-[14px] font-medium text-ink-800/60">
                <Plus className="h-4 w-4 shrink-0 text-snap-500" />
                other Chromium-based browsers too
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
