import { cn } from "@/lib/utils";
import type { Difficulty } from "@/lib/types";

/** A tinted pill. `tone` is a CSS color (var or hex); we derive border + bg via color-mix. */
export function Tag({
  tone = "var(--muted)",
  children,
  className,
  style,
}: {
  tone?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={cn("pill", className)}
      style={{
        color: tone,
        borderColor: `color-mix(in srgb, ${tone} 38%, transparent)`,
        background: `color-mix(in srgb, ${tone} 12%, transparent)`,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

const DIFFICULTY_TONE: Record<Difficulty, string> = {
  Junior: "var(--success)",
  Mid: "var(--accent)",
  Senior: "var(--warn)",
  Staff: "var(--danger)",
};

export function DifficultyPill({ difficulty }: { difficulty: Difficulty }) {
  return <Tag tone={DIFFICULTY_TONE[difficulty]}>{difficulty}</Tag>;
}

export function CompetencyChip({ label }: { label: string }) {
  return (
    <span className="rounded-md border border-border bg-surface-2/60 px-2 py-0.5 text-[11px] text-muted">
      {label}
    </span>
  );
}

export function MockModeBadge({ live }: { live?: boolean }) {
  const tone = live ? "var(--primary)" : "var(--success)";
  return (
    <Tag tone={tone} className="label !text-[10px]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
      {live ? "Live · Opus 4.8" : "Mock mode · no API key"}
    </Tag>
  );
}
