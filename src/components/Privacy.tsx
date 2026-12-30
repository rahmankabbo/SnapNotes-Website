import { ShieldCheck, HardDrive, UserRound } from "lucide-react";
import { Container, Reveal } from "./ui";

const POINTS = [
  {
    icon: ShieldCheck,
    title: "Minimal by design",
    body: "SnapNotes stays lightweight and distraction-free. We don't run analytics or trackers on the browsing side.",
  },
  {
    icon: HardDrive,
    title: "Local-first storage",
    body: "All screenshots, notes, YouTube URLs, timestamps, and exports stay strictly on your device — never uploaded to the cloud.",
  },
  {
    icon: UserRound,
    title: "Minimal account, zero lock-in",
    body: "Your free SnapNotes account stores only basic identity for activation. You can log out or delete your account anytime while keeping your local notes.",
  },
];

export default function Privacy() {
  return (
    <section id="privacy" className="relative scroll-mt-20 py-14">
      <Container>
        <div className="rounded-[28px] border border-ink-950/[0.06] bg-gradient-to-b from-white to-white/50 p-8 sm:p-12">
          <Reveal className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-[2.3rem]">
              Your notes should belong to you.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-800/60">
              SnapNotes is built around a focused, local workflow — not around
              collecting your data.
            </p>
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-3">
            {POINTS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06}>
                <div className="flex h-full flex-col items-start gap-3 rounded-2xl border border-ink-950/[0.06] bg-white/80 p-5">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-950 text-snap-300">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-[16px] font-semibold tracking-tight text-ink-950">{p.title}</h3>
                  <p className="text-[14px] leading-relaxed text-ink-800/60">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
