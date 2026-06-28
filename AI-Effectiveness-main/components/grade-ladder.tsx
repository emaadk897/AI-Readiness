import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Grade } from "@/lib/types";

const RUNGS: { level: Grade; label: string; blurb: string }[] = [
  { level: 100, label: "Super-Clauder", blurb: "Builds a system so the failure can't recur — guards, tests, CLAUDE.md, hooks." },
  { level: 10, label: "Clauder", blurb: "Directs, reviews, verifies — personally catches and fixes the trap." },
  { level: 1, label: "Coder", blurb: "Treats the AI as a vending machine; would have shipped the hole." },
];

export function gradeTone(level: Grade) {
  return level === 100 ? "var(--primary)" : level === 10 ? "var(--accent)" : "var(--muted)";
}

/** The three-rung Coder → Clauder → Super-Clauder ladder; the practitioner's rung is lit. */
export function GradeLadder({ level }: { level: Grade }) {
  return (
    <div className="space-y-2">
      {RUNGS.map((r) => {
        const active = r.level === level;
        const tone = gradeTone(r.level);
        return (
          <div
            key={r.level}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-all",
              active ? "" : "opacity-45"
            )}
            style={
              active
                ? {
                    borderColor: `color-mix(in srgb, ${tone} 50%, var(--border))`,
                    background: `color-mix(in srgb, ${tone} 10%, transparent)`,
                  }
                : undefined
            }
          >
            <div
              className="grid h-10 w-12 shrink-0 place-items-center rounded-lg font-display text-lg font-semibold tnum"
              style={{
                color: active ? tone : "var(--muted)",
                background: active ? `color-mix(in srgb, ${tone} 16%, transparent)` : "var(--surface-2)",
              }}
            >
              {r.level}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-semibold" style={{ color: active ? tone : undefined }}>
                  {r.label}
                </span>
                {active && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ color: tone, background: `color-mix(in srgb, ${tone} 16%, transparent)` }}
                  >
                    <Check className="h-3 w-3" /> you are here
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-muted">{r.blurb}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
