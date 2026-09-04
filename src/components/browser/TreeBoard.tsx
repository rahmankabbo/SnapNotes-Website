// A compact, animated Binary Search Tree diagram used as the "lecture" content.
import { motion } from "framer-motion";

type NodeState = "empty" | "circle" | "good" | "missed";

function positions(): { x: number; y: number }[] {
  // level 0
  const root = { x: 50, y: 22 };
  // level 1
  const n1 = { x: 50 - 26, y: 48 };
  const n2 = { x: 50 + 26, y: 48 };
  // level 2 (right subtree emphasized: left, node, right)
  const n3 = { x: 50 - 42, y: 74 };
  const n4 = { x: 50 - 10, y: 74 };
  const n5 = { x: 50 + 22, y: 74 };
  const n6 = { x: 50 + 42, y: 74 };
  return [root, n1, n2, n3, n4, n5, n6];
}

export default function TreeBoard({ step }: { step: number }) {
  const pos = positions();

  // step drives which nodes light up as "good" / traced
  // node order after root: left(1), right(2)
  function state(i: number): NodeState {
    // sequence of search: 50 (root) -> 78 (right) -> 64 (right-left) -> found 64
    const path = [0, 2, 4]; // root -> n2 -> n4 (=64 found)
    // n4 is index 4
    const doneUntil = step; // 0..3
    if (i === 4 && step >= 3) return "good";
    if (path.indexOf(i) >= 0 && path.indexOf(i) < doneUntil) return "good";
    if (i === 2 && step >= 1) return "missed";
    if (i === 0) return "circle";
    return "circle";
  }

  return (
    <svg
      viewBox="0 0 100 92"
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      role="img"
      aria-label="Animated binary search tree showing a search for value 64"
    >
      {/* edges */}
      <g stroke="rgba(20,20,24,0.16)" strokeWidth="0.9">
        <line x1="50" y1="26" x2="24" y2="52" />
        <line x1="50" y1="26" x2="76" y2="52" />
        <line x1="24" y1="52" x2="8" y2="78" />
        <line x1="24" y1="52" x2="40" y2="78" />
        <line x1="76" y1="52" x2="60" y2="78" />
        <line x1="76" y1="52" x2="92" y2="78" />
      </g>

      {pos.map((p, i) => {
        const s = state(i);
        const label =
          ["50", "29", "78", "12", "72", "88", "64"][i] ?? "";
        const found = s === "good" && label === "72";
        const fill = s === "missed" ? "#fde6e0" : s === "good" ? "#fff3e2" : "#fff";
        const stroke = s === "missed" ? "#e67855" : s === "good" ? "#e8892c" : "rgba(20,20,24,0.35)";
        const textFill = s === "missed" ? "#b33a18" : label === "72" && s === "good" ? "#9a4d08" : "#3a3a41";
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="8.6" fill={fill} stroke={stroke} strokeWidth="1.4" />
            <text
              x={p.x}
              y={p.y + 2.4}
              textAnchor="middle"
              fontSize="7"
              fontWeight="600"
              fill={textFill}
            >
              {label}
            </text>
            {found && (
              <motion.circle
                cx={p.x}
                cy={p.y}
                r="8.6"
                fill="none"
                stroke="#f57f11"
                strokeWidth="1.4"
                initial={{ opacity: 0, scale: 1 }}
                animate={step >= 2 ? { opacity: [0, 1, 1, 0], scale: [1, 1.4, 1.8, 2.1] } : {}}
                transition={{ duration: 2.2, times: [0, 0.2, 0.7, 1], repeat: Infinity }}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
