"use client";

import { motion } from "framer-motion";

/** Thin track; fill animates left-to-right, teal at low scores warming toward amber at high. */
export function ScoreBar({ score, max = 4, delay = 0 }: { score: number; max?: number; delay?: number }) {
  const pct = Math.max(0, Math.min(1, score / max));
  // low → teal (--accent), high → ember (--primary)
  const fill =
    pct >= 0.85
      ? "var(--primary)"
      : `color-mix(in srgb, var(--primary) ${Math.round(pct * 100)}%, var(--accent))`;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
      <motion.div
        className="h-full rounded-full"
        style={{ background: fill }}
        initial={{ width: 0 }}
        animate={{ width: `${pct * 100}%` }}
        transition={{ duration: 0.7, delay, ease: "easeOut" }}
      />
    </div>
  );
}
