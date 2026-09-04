import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play, RotateCcw, Volume2, Camera, Maximize2, MoreVertical, Plus } from "lucide-react";
import TreeBoard from "./TreeBoard";

type Snap = {
  id: number;
  atSeconds: number;
  at: string;
  tag: string;
  title: string;
  color: string;
};

const PROGRAM: Omit<Snap, "id">[] = [
  { atSeconds: 1.5, at: "0:02", tag: "Binary Search", title: "Searching halves the tree at each step", color: "#fff3e2" },
  { atSeconds: 4.0, at: "0:47", tag: "Definition", title: "Values less than root go left, greater go right", color: "#f4edff" },
  { atSeconds: 6.2, at: "1:58", tag: "Example", title: "Searching 72 eliminates ~half the nodes each time", color: "#e2f5ec" },
];

const DURATION = 8.4; // in seconds, full loop

export default function ProductUI() {
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0); // elapsed seconds

  const snaps: Snap[] = useMemo(() => Array.from({ length: PROGRAM.length }, (_, i) => ({ ...PROGRAM[i], id: i })), []);
  const captured = useMemo(() => {
    return snaps.filter((s) => s.atSeconds <= t);
  }, [snaps, t]);

  // tree "learning" progress scales with t
  const treeStep = Math.min(3, Math.floor((t / DURATION) * 5));

  useEffect(() => {
    if (!playing || reduce) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((v) => (v + dt) % DURATION);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduce]);

  // progress 0..1
  const progress = (t % DURATION) / DURATION;
  const timeFmt = (sec: number) => {
    const s = Math.max(0, Math.min(Math.floor(sec), Math.floor(DURATION)));
    const m = Math.floor(s / 60);
    return `0:${String(m)}:${String(s % 60).padStart(2, "0")}`;
  };

  const activeSnap = captured[captured.length - 1];

  return (
    <div
      className="sn-scroll bg-[#0e0e12]"
      style={{ borderRadius: 16 }}
    >
      {/* Title/toolbar */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-snap-400 to-snap-600 grid place-items-center">
            <Camera className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-white">Data Structures</p>
            <p className="text-[11px] text-white/45">Binary Search Tree</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="New page tab" className="group flex items-center gap-2 rounded-lg px-3 py-1.5 text-[12px] text-white/55 hover:bg-white/5">
            <span className="h-1.5 w-1.5 rounded-full bg-snap-400 group-hover:animate-pulse" />
            Lecture — BST Intro
          </button>
          <button type="button" aria-label="More" className="grid h-8 w-8 place-items-center rounded-lg text-white/55 hover:bg-white/10">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-px bg-white/5 md:grid-cols-[1fr_340px]">
        {/* ================= LEFT: content ================= */}
        <div className="relative bg-[#0e0e12] px-4 pb-16 pt-4 sm:px-6 md:p-6">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-medium text-snap-300">UNIVERSITY • COMPUTER SCIENCE</p>
              <p className="tracking-tight text-white/90 text-[13px] font-semibold sm:text-base">
                How Binary Search Trees work — 8 min
              </p>
            </div>
          </div>

          {/* stage */}
          <div className="relative mt-4 overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent">
            <div className="aspect-video flex items-center justify-center px-4 py-3">
              <TreeBoard step={treeStep} />
            </div>

            {/* capture flash overlay */}
            <AnimatePresence>
              {playing && activeSnap && (
                <motion.div
                  key={`flash-${activeSnap.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.5, 0.25, 0] }}
                  transition={{ duration: 0.8, times: [0, 0.25, 1] }}
                  className="pointer-events-none absolute inset-0 rounded-xl bg-snap-300/60"
                />
              )}
            </AnimatePresence>

            {/* seek bar + time */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-8">
              <div className="flex items-center gap-2">
                <span className="text-[11px] tabular-nums text-white/90">{timeFmt(t)}</span>
                <div className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <motion.div
                    className="h-full rounded-full bg-snap-400"
                    animate={{ width: `${progress * 100}%` }}
                    transition={{ ease: "linear", duration: 0.1 }}
                  />
                </div>
                <span className="text-[11px] tabular-nums text-white/55">8:00</span>
              </div>
            </div>
          </div>

          {/* controls row */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label={playing ? "Pause" : "Play"}
                onClick={() => setPlaying((p) => !p)}
                className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <div className="flex items-center gap-2 text-white/55">
                <button type="button" aria-label="Restart" onClick={() => setT(0)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Volume" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              <span className="hidden text-[12px] text-white/35 sm:inline">Press{" "}<kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans text-[10px] text-white/70">S</kbd>{" "}anywhere to snap</span>
            </div>
            <div className="flex items-center gap-1 text-white/55">
              <button type="button" aria-label="Closed captions" className="grid h-8 w-8 place-items-center rounded-lg text-[10px] font-semibold hover:bg-white/10">CC</button>
              <button type="button" aria-label="Maximize" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-white/10"><Maximize2 className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        {/* ================= RIGHT: SnapNotes ================= */}
        <div className="relative bg-[#111217] px-4 py-4 sm:px-5">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" className="grid h-8 place-items-center rounded-lg bg-snap-500 px-3 text-[12px] font-semibold text-white hover:bg-snap-400 transition-colors gap-1.5" style={{ gridTemplateColumns: "auto auto" }}>
              <Camera className="h-3.5 w-3.5" /> Snap
            </button>
            <button type="button" aria-label="New note" className="grid h-8 w-8 place-items-center rounded-lg text-white/70 hover:bg-white/10">
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-[12px] text-white/40">Captures</p>
            <span className="text-[11px] tabular-nums text-snap-300">{captured.length}</span>
          </div>

          <div className="sn-scroll flex max-h-[300px] flex-col gap-2.5 overflow-y-auto pr-1 md:max-h-[400px] md:min-h-[330px]">
            <AnimatePresence>
              {captured.map((s) => (
                <motion.article
                  key={`snap-${s.id}`}
                  layout
                  initial={{ opacity: 0, y: 14, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-3"
                >
                  <div className="flex items-center gap-3">
                    {/* mini thumbnail */}
                    <div className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-lg" style={{ background: s.color }}>
                      <svg viewBox="0 0 64 44" className="w-full h-full opacity-25 stroke-current text-ink-800" fill="none" aria-hidden="true">
                        <rect x="12" y="4" width="10" height="36" rx="2" />
                        <rect x="24" y="10" width="10" height="24" rx="2" />
                        <rect x="36" y="2" width="10" height="30" rx="2" />
                        <rect x="48" y="8" width="10" height="28" rx="2" />
                      </svg>
                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/50 px-1 text-[8px] font-semibold tabular-nums text-white">{s.at}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="mb-1 inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-snap-300">
                        <Camera className="h-2.5 w-2.5" /> {s.tag}
                      </span>
                      <p className="line-clamp-2 text-[12px] leading-snug text-white/85">{s.title}</p>
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
            {captured.length === 0 && (
              <p className="py-2 text-center text-[12px] text-white/30">Captures appear here as you go</p>
            )}
          </div>

          {/* note composer */}
          <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3">
            <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wide text-white/35">
              <span>Note • Binary Search</span>
              <span className="flex h-1.5 w-1.5 rounded-full bg-snap-400" />
            </div>
            <p className="relative text-[12.5px] leading-relaxed text-white/80">
              {activeSnap
                ? "BST keeps values ordered so each step can eliminate half the tree."
                : "Capture a moment to attach it to a note where you keep the context."}
              {captured.length === 0 && <span className="ml-1 inline-block h-[14px] w-[1px] animate-pulse bg-snap-300 align-text-bottom" />}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
              <span className="rounded-full bg-snap-500/15 px-2 py-0.5 text-snap-300">Binary Search</span>
              <span className="rounded-lg bg-white/[0.05] px-1.5 py-0.5 text-white/45">#cs</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
