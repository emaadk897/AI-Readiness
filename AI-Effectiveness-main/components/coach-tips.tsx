import { GraduationCap, ThumbsUp, TrendingUp } from "lucide-react";
import { rubricByKey } from "@/lib/data";
import type { Scorecard } from "@/lib/types";

/**
 * Friendly post-session "coach" — a wizard read-out of what went well and the single
 * highest-leverage thing to improve, derived from the scorecard (works in mock + live).
 * Deliberately small: one card, one win, one next rep.
 */

const GREETING: Record<number, string> = {
  1: "Solid start. The instinct to ship is there — now let's build the habit of checking the AI's work.",
  10: "Nice work — you directed the AI well and caught what mattered. One move takes you to Super-Clauder.",
  100: "Outstanding. You didn't just fix it — you made the failure impossible. That's a 100x habit.",
};

export function CoachTips({ scorecard }: { scorecard: Scorecard }) {
  const dims = scorecard.dimensions;
  if (!dims || dims.length === 0) return null;

  const well = dims.reduce((a, b) => (b.score > a.score ? b : a), dims[0]);
  const grow = dims.reduce((a, b) => (b.score < a.score ? b : a), dims[0]);

  const wellLevel = rubricByKey[well.key]?.levels.find((l) => l.score === well.score);
  const nextScore = Math.min(grow.score + 1, grow.max);
  const nextLevel = rubricByKey[grow.key]?.levels.find((l) => l.score === nextScore);

  return (
    <div className="mt-6 card overflow-hidden p-0">
      <div className="flex items-start gap-3 p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
          <GraduationCap className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-display text-sm font-semibold text-text">Your coach</p>
            <span className="label !text-[10px] text-muted/70">how to improve</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {GREETING[scorecard.level] ?? "Here's your read-out."}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* what went well */}
            <div className="rounded-xl border border-success/30 bg-success/[0.05] p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
                <ThumbsUp className="h-3.5 w-3.5" /> What went well
              </p>
              <p className="mt-1.5 text-sm font-medium text-text">{well.name}</p>
              {wellLevel && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  <span className="text-text">{wellLevel.label}.</span> {wellLevel.descriptor}
                </p>
              )}
            </div>

            {/* your next rep */}
            <div className="rounded-xl border border-accent/30 bg-accent/[0.05] p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                <TrendingUp className="h-3.5 w-3.5" /> Your next rep
              </p>
              <p className="mt-1.5 text-sm font-medium text-text">{grow.name}</p>
              {nextLevel && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Reach <span className="text-text">{nextLevel.label}</span>: {nextLevel.descriptor}
                </p>
              )}
            </div>
          </div>

          {scorecard.tips.length > 0 && (
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              <span className="text-text">Try this next time:</span> {scorecard.tips[0]}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
