import type { ReactNode } from "react";
import { Lock, RotateCw, Star } from "lucide-react";

export default function BrowserFrame({
  children,
  url = "youtube.com/watch?v=bst-intro",
  className = "",
  interactive = true,
}: {
  children: ReactNode;
  url?: string;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={
        "overflow-hidden rounded-[18px] border border-black/10 bg-white shadow-[0_24px_80px_-24px_rgba(15,15,18,0.45),0_0_0_1px_rgba(15,15,18,0.03)] " +
        className
      }
    >
      {/* chrome bar */}
      <div className="flex h-11 items-center gap-3 border-b border-ink-950/[0.06] bg-white px-4">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
          <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
          <span className="h-3 w-3 rounded-full bg-[#28c840]" />
        </div>
        {interactive && (
          <div className="mx-auto flex h-7 min-w-0 max-w-md flex-1 items-center gap-2 rounded-lg bg-ink-950/[0.04] px-3">
            <Lock className="h-3 w-3 shrink-0 text-ink-950/30" />
            <span className="truncate text-[11.5px] text-ink-800/60">{url}</span>
          </div>
        )}
        <div className="flex items-center gap-3 text-ink-950/40" aria-hidden="true">
          <RotateCw className="h-3.5 w-3.5" />
          <Star className="h-3.5 w-3.5" />
        </div>
      </div>
      {children}
    </div>
  );
}
