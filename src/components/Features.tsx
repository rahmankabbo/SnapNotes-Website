import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Camera,
  StickyNote,
  Clock3,
  BookOpen,
  Flashlight,
  Keyboard,
  Globe,
  Feather,
} from "lucide-react";
import { Container, Reveal } from "./ui";
import { cn } from "@/utils/cn";

type VisualKey = "smart" | "notes" | "time" | "notebook" | "workflow" | "keys" | "native" | "fast";

const ITEMS: {
  key: VisualKey;
  title: string;
  icon: typeof Camera;
  blurb: string;
}[] = [
  { key: "smart", title: "Smart Snapshots", icon: Camera, blurb: "Capture visual moments straight from the page — source and time kept in the snap." },
  { key: "notes", title: "Context-aware notes", icon: StickyNote, blurb: "Write without losing the material around your idea." },
  { key: "time", title: "Timestamped captures", icon: Clock3, blurb: "Video snaps arrive with the exact moment attached." },
  { key: "notebook", title: "Notebook", icon: BookOpen, blurb: "One organized space for snapshots, thoughts and references." },
  { key: "workflow", title: "Snap → note workflow", icon: Flashlight, blurb: "Connect a capture with your words in the same breath." },
  { key: "keys", title: "Keyboard-friendly", icon: Keyboard, blurb: "Snap and tag without ever leaving the keyboard." },
  { key: "native", title: "Browser-native", icon: Globe, blurb: "Lives where you already work — right in the tab." },
  { key: "fast", title: "Lightweight & fast", icon: Feather, blurb: "Small surface, focused workflow, nothing in the way." },
];

const visualMap: Record<VisualKey, React.FC> = {
  smart: SmartVisual,
  notes: NotesVisual,
  time: TimeVisual,
  notebook: NotebookVisual,
  workflow: WorkflowVisual,
  keys: KeysVisual,
  native: NativeVisual,
  fast: FastVisual,
};

export default function Features() {
  const [active, setActive] = useState<VisualKey>("smart");
  const Visual = visualMap[active];
  const activeItem = ITEMS.find((i) => i.key === active)!;

  return (
    <section id="features" className="relative scroll-mt-20 py-24 sm:py-32">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.16em] text-snap-600">
            Features
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
            Everything you need to keep what you learn.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-800/65">
            A small set of thoughtful features built to disappear into your
            reading and watching — and reappear when you need to remember.
          </p>
        </Reveal>

        <div className="mt-16 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          {/* left list */}
          <div role="tablist" aria-label="SnapNotes features" aria-orientation="vertical">
            <div className="flex flex-col gap-1 lg:sticky lg:top-24">
              {ITEMS.map((f) => {
                const on = active === f.key;
                return (
                  <button
                    key={f.key}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(f.key)}
                    className={cn(
                      "group flex items-start gap-3.5 rounded-2xl px-4 py-3.5 text-left transition-all",
                      on ? "bg-white shadow-[0_8px_30px_-18px_rgba(15,15,18,0.5)] ring-1 ring-ink-950/[0.07]" : "hover:bg-ink-950/[0.03]"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors",
                        on ? "bg-snap-500 text-white" : "bg-ink-900/[0.05] text-ink-700"
                      )}
                    >
                      <f.icon className="h-[18px] w-[18px]" />
                    </span>
                    <span>
                      <span className={cn("block text-[16px] font-semibold tracking-tight", on ? "text-ink-950" : "text-ink-900/80")}>{f.title}</span>
                      <span className={cn("mt-0.5 block text-sm leading-snug", on ? "text-ink-700/70" : "text-ink-800/45")} style={{ opacity: on ? 1 : 0, maxHeight: on ? 60 : 0, overflow: "hidden", transition: "all .35s ease" }}>
                        {f.blurb}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* right visual */}
          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[36px] bg-gradient-to-br from-snap-100/50 via-ink-900/[0.02] to-transparent blur-2xl" />
            <div className="surface-card h-full min-h-[380px] overflow-hidden rounded-3xl p-2 sm:p-3 lg:min-h-[470px]">
              <div className="grid h-full w-full place-items-center rounded-2xl bg-gradient-to-b from-ink-900/[0.03] to-transparent">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 12, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.99 }}
                    transition={{ duration: 0.3 }}
                    className="w-full px-4 py-8"
                  >
                    <Visual />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            <p className="sr-only" aria-live="polite">
              {activeItem.title}. {activeItem.blurb}
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ---------------- Visual helpers ---------------- */

function AccentChip({ children }: { children: React.ReactNode }) {
  return <span className="text-[12px] font-semibold text-snap-600">{children}</span>;
}

function SmartVisual() {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-3">
      <div className="rounded-xl border border-ink-950/[0.08] bg-white p-3 shadow-sm">
        <div className="aspect-[16/9] rounded-lg bg-gradient-to-br from-ink-100 to-ink-900/[0.08] relative grid place-items-center">
          <span className="h-12 w-12 rounded-md bg-white/60 backdrop-blur grid place-items-center text-[11px] font-bold text-ink-800/50">SLIDE</span>
          <motion.div className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-white" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 2, repeat: Infinity }}>
            02:47
          </motion.div>
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-3 rounded-xl border border-snap-200 bg-white p-3 shadow-sm"
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-snap-500 text-white"><Camera className="h-4 w-4" /></span>
        <div className="flex-1">
          <p className="text-[13px] font-semibold text-ink-900">Saved snapshot</p>
          <p className="text-[11px] text-ink-800/50">Screenshot → timestamp → stored in notebook</p>
        </div>
        <AccentChip>Done</AccentChip>
      </motion.div>
    </div>
  );
}

function TimeVisual() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-xl border border-ink-950/[0.08] bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-800/45">Captures from video</p>
        <div className="flex items-center gap-2 text-[12px] text-ink-800/60">
          <Clock3 className="h-3.5 w-3.5" />
          <span>Every snap remembers where it came from</span>
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {[
            { t: "02:47", tag: "Binary Search Tree explanation", i: 5 },
            { t: "04:12", tag: "Memory layout — arrays", i: 3 },
            { t: "07:44", tag: "State in React", i: 2 },
          ].map((r, idx) => (
            <motion.div
              key={r.t}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + idx * 0.25 }}
              className="flex items-center gap-2 rounded-lg bg-ink-950/[0.03] px-2.5 py-2"
            >
              <span className="grid h-7 w-9 place-items-center rounded bg-ink-900 text-[10px] font-bold tabular-nums text-white">{r.t}</span>
              <span className="truncate text-[12px] text-ink-800/75">{r.tag}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NotesVisual() {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-ink-950/[0.08] bg-white/90 p-4 blur-[0.4px] opacity-70 rotate-1">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] text-ink-800/40">
          <Globe className="h-3 w-3" /> youregrounding/content ... — SCROLLED BELOW
        </div>
        <p className="text-[12px] leading-relaxed text-ink-800/35">The recursive algorithm rebuilds the tree level by level by comparing keys against the current node...</p>
      </div>
      <motion.div
        initial={{ y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="-mt-7 rounded-xl border border-ink-950/[0.08] bg-white p-4 shadow-[0_18px_50px_-26px_rgba(15,15,18,0.5)] -rotate-1"
      >
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-snap-600">Your note</p>
        <p className="text-[13px] leading-relaxed text-ink-900/80">
          &ldquo;Bing the search step: each compare discards @ half the remaining keys.&rdquo;
        </p>
        <div className="mt-2 h-px bg-ink-950/[0.08]" />
        <p className="mt-2 text-[11px] text-ink-800/45">Source stays accessible in the side panel</p>
      </motion.div>
    </div>
  );
}

function NotebookVisual() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-xl border border-ink-950/[0.08] bg-white p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-[12px] font-semibold text-ink-900">Data Structures</p>
            <p className="text-[10px] text-ink-800/45">Binary Search Tree</p>
          </div>
          <span className="rounded-full bg-snap-50 px-2 py-0.5 text-[10px] font-semibold text-snap-700">16 notes</span>
        </div>
        <div className="space-y-2">
          <div className="flex gap-2 rounded-lg p-2 ring-1 ring-snap-200 bg-snap-50/40">
            <div className="h-9 w-14 rounded bg-gradient-to-br from-ink-100 to-ink-900/20 grid place-items-center text-[8px] text-ink-800/50">SNAPSHOT</div>
            <div className="min-w-0">
              <p className="text-[12px] font-medium leading-tight text-ink-900">BST keeps values ordered…</p>
              <p className="text-[10px] text-snap-600 tabular-nums">02:47 • Binary Search</p>
            </div>
          </div>
          <div className="flex gap-2 rounded-lg p-2">
            <div className="h-9 w-14 grid place-items-center rounded bg-ink-900/[0.06] text-[8px] text-ink-800/40">③</div>
            <div className="min-w-0">
              <p className="text-[12px] leading-tight text-ink-800/60">Insertion is O(log n) on a balanced tree — compare, then recurse left or right.</p>
              <p className="mt-1 h-1 w-1/2 rounded bg-ink-800/10" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function WorkflowVisual() {
  return (
    <div className="mx-auto max-w-sm space-y-3">
      <div className="flex items-end gap-2">
        <div className="flex-1 rounded-xl border border-ink-950/[0.08] bg-white p-3">
          <div className="aspect-video rounded-lg bg-gradient-to-br from-ink-100 to-ink-900/[0.1] grid place-items-center text-[10px] text-ink-800/40">VIDEO / SLIDE</div>
          <p className="mt-2 text-[11px] text-ink-800/50">Moment you want to remember</p>
        </div>
        <motion.div animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 1.6, times: [0, 0.25, 1], repeat: Infinity, repeatDelay: 1 }} className="mb-6 grid h-9 w-9 place-items-center rounded-full bg-snap-500 text-white shadow-lg shadow-snap-500/30">
          <Camera className="h-4 w-4" />
        </motion.div>
        <div className="flex-1 rounded-xl border border-ink-950/[0.08] bg-white p-3 rotate-2">
          <p className="text-[10px] font-semibold uppercase text-snap-600">Note</p>
          <div className="mt-1 rounded bg-ink-950/[0.04] p-2">
            <span className="block h-1.5 w-2/3 rounded bg-ink-900/30" />
            <span className="mt-1.5 block h-1.5 w-1/2 rounded bg-ink-900/20" />
          </div>
          <span className="mt-2 inline-block rounded bg-ink-900/[0.05] px-1.5 py-0.5 text-[9px] text-ink-800/50 tabular-nums">attached snapshot</span>
        </div>
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ duration: 3, times: [0, 0.2, 0.8, 1], repeat: Infinity, repeatDelay: 0.5 }}
        className="text-center text-[12px] font-medium text-snap-600"
      >
        Snap → write → saved together
      </motion.p>
    </div>
  );
}

function KeysVisual() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-xl border border-ink-950/[0.08] bg-white p-4 shadow-sm text-center">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-800/45">Keep your hands on the keyboard</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <Key k="S" />
          <span className="text-sm text-ink-800/50">=</span>
          <SpanKbd full="Capture screenshot" />
        </div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-4 rounded-lg bg-snap-50 px-3 py-2 text-[12px] font-medium text-snap-700 ring-1 ring-snap-200">
          ✓ Snapshot saved • timestamp 02:47
        </motion.div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-ink-800/50">
          <span><Key k="S" /> capture</span>
          <span><Key k="N" /> new note</span>
          <span><Key k="T" /> tag</span>
          <span><Key k="K" /> search notes</span>
        </div>
      </div>
    </div>
  );
}

function NativeVisual() {
  const caps = ["chrome", "edge", "brave"];
  return (
    <div className="mx-auto flex max-w-sm flex-col divide-y divide-ink-950/[0.05] overflow-hidden rounded-xl border border-ink-950/[0.08] bg-white shadow-sm">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="grid h-6 w-6 place-items-center rounded bg-ink-900 text-[10px] font-bold text-snap-300">S</span>
        <div className="flex-1 rounded-md bg-ink-950/[0.05] px-2.5 py-1.5 text-[11px] text-ink-800/55">SnapNotes running in your browser</div>
      </div>
      {caps.map((c) => (
        <div key={c} className="flex items-center justify-between px-5 py-2.5 text-[12px] text-ink-800/70">
          <span className="capitalize rounded-full bg-ink-950/[0.04] px-2.5 py-1">your {c} tab</span>
          <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }} className="text-[11px] font-medium text-snap-600">available now</motion.span>
        </div>
      ))}
      <p className="px-5 py-2 text-[11px] text-ink-800/45">No window-switching. No app-juggling while you study.</p>
    </div>
  );
}

function FastVisual() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="flex gap-3 rounded-xl border border-ink-950/[0.08] bg-white p-4 shadow-sm">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-snap-500 text-white"><Feather className="h-5 w-5" /></span>
        <div>
          <p className="text-[14px] font-semibold text-ink-900">Small, calm and quick to load</p>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-800/55">Designed for focused work. Minimal tabs, minimal chrome, and nothing collecting dust while you read.</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-ink-950/[0.07] bg-white/70 px-4 py-2.5 text-[12px] text-ink-800/70">
        <span className="h-2 w-2 rounded-full bg-emerald-500/70" /> lightweight · no account · no cloud dependency
      </div>
    </div>
  );
}

function Key({ k }: { k: string }) {
  return (
    <kbd className="inline-grid h-10 w-10 place-items-center rounded-lg border border-ink-950/15 bg-ink-900/[0.04] font-sans text-[15px] font-semibold text-ink-900 shadow-[0_2px_0_rgba(15,15,18,0.18)]">
      {k}
    </kbd>
  );
}
function SpanKbd({ full }: { full: string }) {
  return <kbd className="rounded-md bg-ink-950/[0.05] px-2 py-1 text-[12px] text-ink-800/70">{full}</kbd>;
}
