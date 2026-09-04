import { Star, GitFork, Terminal, GitBranch, Circle, ArrowUpRight, FileCode2 } from "lucide-react";
import { Container, Reveal } from "./ui";
import { GitHubIcon } from "./icons";
import { GITHUB_URL } from "@/lib/content";

const TECH = [
  { label: "TypeScript", value: "TS" },
  { label: "React", value: "React" },
  { label: "Vite", value: "Vite" },
  { label: "Manifest V3", value: "MV3" },
  { label: "HTML + CSS", value: "</>" },
];

export default function GitHubSection() {
  return (
    <section id="github" className="relative scroll-mt-20 py-24 sm:py-32">
      <Container>
        <div className="overflow-hidden rounded-[28px] border border-ink-950/[0.07] bg-ink-950 text-white">
          <div className="pointer-events-none absolute inset-0 opacity-[0.04] dot-pattern" />
          <div className="relative grid gap-8 p-8 sm:p-12 lg:grid-cols-2 lg:items-center">
            <div>
              <Reveal>
                <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-300">
                  Open source
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight">
                  Built in the open.
                </h2>
                <p className="mt-4 max-w-md text-lg leading-relaxed text-white/55">
                  SnapNotes is an independent, open project. Explore the source,
                  watch how it&rsquo;s put together, and contribute if something
                  sparks.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href={GITHUB_URL}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-medium text-ink-950 transition-transform hover:-translate-y-0.5"
                  >
                    <GitHubIcon className="h-4.5 w-4.5" /> View SnapNotes on GitHub
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 text-[13px] text-white/60">
                    <Terminal className="h-4 w-4" /> TypeScript · React · Vite
                  </span>
                </div>
              </Reveal>
            </div>

            {/* repo preview */}
            <Reveal delay={0.1}>
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                  <a href={GITHUB_URL} className="flex items-center gap-2 text-white/85">
                    <GitHubIcon className="h-4 w-4" />
                    <span className="text-[13px]"><span className="font-semibold">snapnotes</span>/snapnotes</span>
                  </a>
                  <span className="flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-white/50 text-mono">
                    <Circle className="h-2.5 w-2.5 fill-emerald-400 text-emerald-400" /> Public
                  </span>
                </div>
                <div className="px-5 py-5">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-snap-500 text-[16px] font-bold">S</div>
                    <div>
                      <p className="flex items-center gap-2 text-[17px] font-semibold text-white">
                        SnapNotes
                        <span className="rounded-md bg-snap-500/20 px-1.5 text-[10px] font-semibold text-snap-300">productivity</span>
                      </p>
                      <p className="text-[12.5px] text-white/45">
                        Browser-native note-taking &amp; captures for learners.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-lg bg-ink-900 border border-white/10 overflow-hidden">
                    <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.02] px-3 py-1.5 text-[11px] text-white/40">
                      <span className="flex gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
                      </span>
                      <span className="ml-2">src/content/timestamp.ts</span>
                    </div>
                    <pre className="sn-scroll overflow-x-auto px-3 py-3 font-mono text-[11.5px] leading-relaxed">
                      <code>
                        <span className="text-snap-300">const</span> <span className="text-white/90">capture</span> <span className="text-white/40">=</span> <span className="text-white/90">()</span> <span className="text-white/40">{"=>"}</span> {"{"}{"\n"}
                        {"  "}<span className="text-white/90">const</span> time <span className="text-white/40">=</span> <span className="text-snap-300">getVideoTime</span>(tab);{"\n"}
                        {"  "}<span className="text-snap-300">await</span> <span className="text-white/90">saveSnapshot</span>({"{ time, source: tab.url }"});{"\n"}
                        {"}"}
                      </code>
                    </pre>
                  </div>

                  {/* stats - placeholders, neutral */}
                  <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-white/55">
                    <span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4 text-white/40" /> stars</span>
                    <span className="inline-flex items-center gap-1.5"><GitFork className="h-4 w-4 text-white/40" /> forks</span>
                    <span className="inline-flex items-center gap-1.5"><FileCode2 className="h-4 w-4 text-white/40" /> issues</span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* tech stack strip */}
          <div className="border-t border-white/10 px-8 py-5 sm:px-12">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-center gap-2 text-[13px] text-white/45">
                <GitBranch className="h-4 w-4" /> Built with modern web technologies
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {TECH.map((t) => (
                  <span key={t.label} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12px] text-white/70">
                    {t.value}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
