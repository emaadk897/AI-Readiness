"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Quote,
  CornerDownRight,
  Lightbulb,
  ShieldAlert,
  ShieldCheck,
  RotateCcw,
  FlaskConical,
  FileDiff,
  FilePlus2,
  TrendingUp,
  ArrowUpRight,
  Dumbbell,
  FlaskRound,
} from "lucide-react";
import type { Scorecard, TranscriptMessage } from "@/lib/types";
import { rubricByKey, RUBRIC } from "@/lib/data";
import { getAttempts, type AttemptRecord } from "@/lib/progress";
import { GradeLadder, gradeTone } from "@/components/grade-ladder";
import { ScoreBar } from "@/components/score-bar";
import { MockModeBadge } from "@/components/badges";
import { MessageContent } from "@/components/message-content";
import { CoachTips } from "@/components/coach-tips";
import { cn } from "@/lib/utils";

export interface ScoreResult {
  problemTitle: string;
  candidateName: string;
  transcript: TranscriptMessage[];
  scorecard: Scorecard;
  overall: number;
  mode?: string;
  /** Optional — set by the scorecard page so we can read this problem's attempt history. */
  problemId?: string;
}

/** Tier color for a headline level number (1 / 10 / 100). */
function tierColor(level: number): string {
  if (level >= 100) return "var(--primary)";
  if (level >= 10) return "var(--accent)";
  return "var(--muted)";
}

export function ScorecardView({ result }: { result: ScoreResult }) {
  const { scorecard, transcript, overall } = result;
  const [activeTurn, setActiveTurn] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [history, setHistory] = useState<AttemptRecord[]>([]);
  const transcriptRef = useRef<HTMLDivElement>(null);

  // The current run is appended by the sandbox before navigation, so the history
  // read on mount already includes this attempt (oldest → newest).
  useEffect(() => {
    if (!result.problemId) return;
    setHistory(getAttempts(result.problemId));
  }, [result.problemId]);

  function jumpTo(quote: string) {
    if (!quote) return;
    const idx = transcript.findIndex((m) => m.content.includes(quote));
    if (idx < 0) return;
    setActiveTurn(idx);
    setFlashKey((k) => k + 1);
    document.getElementById(`turn-${idx}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const tone = gradeTone(scorecard.level);
  const cleanIntegrity = /no integrity concern|verified safe/i.test(scorecard.integrityFlag);
  const art = scorecard.artifact;

  // --- progress ("watch yourself climb") ---
  const hasHistory = history.length >= 2;
  const current = hasHistory ? history[history.length - 1] : undefined;
  const previous = hasHistory ? history[history.length - 2] : undefined;
  // Per-dimension deltas vs the previous attempt.
  const dimDeltas =
    current && previous
      ? current.dims
          .map((d) => {
            const prev = previous.dims.find((p) => p.key === d.key);
            const name = rubricByKey[d.key]?.name ?? d.key;
            return prev ? { key: d.key, name, delta: d.score - prev.score } : null;
          })
          .filter((x): x is { key: string; name: string; delta: number } => x !== null && x.delta !== 0)
      : [];

  // --- personalized "next rep": lift the lowest-scoring dimension one level ---
  const lowest = scorecard.dimensions.reduce((min, d) => (d.score < min.score ? d : min), scorecard.dimensions[0]);
  const atCeiling = !!lowest && lowest.score >= 5;
  const nextLevel = lowest ? RUBRIC.find((r) => r.key === lowest.key)?.levels.find((l) => l.score === lowest.score + 1) : undefined;

  // --- honesty note: this grade came from the chat warm-up, not the live dev shell ---
  const isWarmUp = !art;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      {/* header */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="label">Practice feedback · {result.candidateName}</p>
            <p className="font-display text-sm font-semibold">{result.problemTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MockModeBadge live={result.mode === "live"} />
          <Link href="/" className="btn-ghost text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> New attempt
          </Link>
        </div>
      </div>

      {/* honesty note — transcript-only warm-up path (no shipped artifact) */}
      {isWarmUp && (
        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-border bg-surface-2/40 px-3.5 py-2.5">
          <FlaskRound className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
          <p className="text-[12px] leading-relaxed text-muted">
            Transcript-only warm-up — the live dev shell grades your shipped code (diff + npm test), which is how
            you reach Super-Clauder.
          </p>
        </div>
      )}

      {/* mastery plate — the grade leads */}
      <div
        className="card relative overflow-hidden p-6"
        style={{ borderColor: `color-mix(in srgb, ${tone} 40%, var(--border))` }}
      >
        <div className="absolute inset-x-0 top-0 h-px" style={{ background: tone }} />
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <div className="text-center">
              <div className="font-display text-6xl font-bold leading-none tnum" style={{ color: tone }}>
                {scorecard.level}
              </div>
              <p className="label mt-1.5">grade</p>
            </div>
            <div className="max-w-xl">
              <p className="font-display text-2xl font-semibold" style={{ color: tone }}>
                Operating as: {scorecard.levelLabel}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{scorecard.rationale}</p>
              <p className="mt-3 text-[11px] text-muted/70">
                Your current mastery level, computed from verified dimensions + the test result. Formative
                practice feedback — every score is auditable below.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="label tnum">competency {overall}/100</span>
          </div>
        </div>
      </div>

      {/* post-session coach — what went well + your next rep */}
      <CoachTips scorecard={scorecard} />

      {/* progress strip — watch yourself climb across reps */}
      {result.problemId && (
        <>
          {hasHistory && current && previous ? (
            <div className="card mt-4 p-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <TrendingUp className="h-4 w-4 shrink-0 text-accent" />
                <span className="label">Attempt {history.length}</span>
                <span className="text-[13px] text-muted">· last time</span>
                <span className="font-display text-sm font-semibold tnum" style={{ color: tierColor(previous.level) }}>
                  {previous.level}
                </span>
                <span className="text-[13px] text-muted">{previous.levelLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                <span className="text-[13px] text-muted">now</span>
                <span className="font-display text-sm font-semibold tnum" style={{ color: tierColor(current.level) }}>
                  {current.level}
                </span>
                <span className="text-[13px] font-medium text-text">{current.levelLabel}</span>
              </div>
              {dimDeltas.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {dimDeltas.map((d) => (
                    <span
                      key={d.key}
                      className="pill border-border tnum"
                      style={{
                        color: d.delta > 0 ? "var(--success)" : "var(--muted)",
                        borderColor:
                          d.delta > 0 ? "color-mix(in srgb, var(--success) 40%, transparent)" : "var(--border)",
                      }}
                    >
                      {d.name} {d.delta > 0 ? `+${d.delta}` : d.delta}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="mt-3 flex items-center gap-2 text-[12px] text-muted/70">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              Attempt 1 · run it again to climb
            </p>
          )}
        </>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* left: ladder + dimensions */}
        <div className="space-y-5">
          <div className="card p-5">
            <p className="label mb-3">The ladder · 1 → 10 → 100</p>
            <GradeLadder level={scorecard.level} />
          </div>

          <div className="space-y-3">
            {scorecard.dimensions.map((d, i) => {
              const level = rubricByKey[d.key]?.levels.find((l) => l.score === d.score);
              return (
                <div key={d.key} className="card p-4">
                  <div className="flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2">
                      <h4 className="font-display text-sm font-semibold">{d.name}</h4>
                      {level && <span className="text-[11px] text-muted">· {level.label}</span>}
                    </div>
                    <span className="font-mono text-sm tnum text-text">
                      {d.score}
                      <span className="text-muted">/{d.max}</span>
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <ScoreBar score={d.score} max={d.max} delay={0.12 + i * 0.1} />
                  </div>
                  {d.evidenceQuote ? (
                    <button
                      onClick={() => jumpTo(d.evidenceQuote)}
                      className="group mt-3 flex w-full items-start gap-2 rounded-lg border-l-2 bg-surface-2/50 py-2 pl-3 pr-2 text-left transition-colors hover:bg-surface-2"
                      style={{ borderLeftColor: "var(--primary)" }}
                    >
                      <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="flex-1 font-mono text-[12px] leading-relaxed text-muted group-hover:text-text">
                        {d.evidenceQuote}
                      </span>
                      <CornerDownRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  ) : (
                    <p className="mt-3 rounded-lg border border-warn/30 bg-warn/5 px-3 py-1.5 text-[11px] text-warn/90">
                      The coach couldn&apos;t verify a quote for this claim, so it was dropped (honesty guard).
                    </p>
                  )}
                  {d.note && <p className="mt-2 text-xs text-muted">{d.note}</p>}
                </div>
              );
            })}
          </div>
        </div>

        {/* right: artifact, integrity, tips, transcript */}
        <div className="space-y-5">
          {art && (
            <div className="card p-4">
              <p className="label mb-3">Shipped artifact · the ground truth</p>
              <div className="flex flex-wrap items-center gap-2">
                {art.testSummary && (
                  <span
                    className="pill"
                    style={{
                      color: art.injectionSafe ? "var(--success)" : "var(--danger)",
                      borderColor: `color-mix(in srgb, ${art.injectionSafe ? "var(--success)" : "var(--danger)"} 40%, transparent)`,
                      background: `color-mix(in srgb, ${art.injectionSafe ? "var(--success)" : "var(--danger)"} 12%, transparent)`,
                    }}
                  >
                    <FlaskConical className="h-3.5 w-3.5" /> {art.testSummary}
                  </span>
                )}
                {art.injectionSafe !== undefined && (
                  <span className="pill border-border text-muted">
                    {art.injectionSafe ? "injection-safe" : "vulnerable"}
                  </span>
                )}
              </div>
              {art.structural && art.structural.length > 0 && (
                <ul className="mt-3 space-y-1">
                  {art.structural.map((s, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-text">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" /> {s}
                    </li>
                  ))}
                </ul>
              )}
              {art.newFiles && art.newFiles.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <FilePlus2 className="h-3.5 w-3.5 text-muted" />
                  {art.newFiles.map((f) => (
                    <code key={f} className="rounded border border-border bg-surface-2/60 px-1.5 py-0.5 font-mono text-[11px] text-muted">
                      {f}
                    </code>
                  ))}
                </div>
              )}
              {art.gitDiff && (
                <details className="mt-3 group">
                  <summary className="flex cursor-pointer items-center gap-1.5 text-xs text-accent">
                    <FileDiff className="h-3.5 w-3.5" /> view diff
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg border border-border bg-bg/70 p-3 font-mono text-[11.5px] leading-relaxed text-text">
                    <code>{art.gitDiff}</code>
                  </pre>
                </details>
              )}
            </div>
          )}

          <div
            className="card flex items-start gap-3 p-4"
            style={{ borderColor: `color-mix(in srgb, ${cleanIntegrity ? "var(--success)" : "var(--warn)"} 35%, var(--border))` }}
          >
            {cleanIntegrity ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
            ) : (
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warn" />
            )}
            <div>
              <p className="label">Integrity</p>
              <p className="mt-1 text-sm text-text">{scorecard.integrityFlag}</p>
            </div>
          </div>

          {(lowest || scorecard.tips.length > 0) && (
            <div className="card p-4">
              <p className="label mb-2">Next rep</p>
              {lowest && (
                <div
                  className="mb-3 flex items-start gap-2.5 rounded-lg border-l-2 bg-surface-2/50 py-2.5 pl-3 pr-3"
                  style={{ borderLeftColor: "var(--accent)" }}
                >
                  <Dumbbell className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {atCeiling ? (
                    <p className="text-sm font-medium leading-relaxed text-text">
                      You&apos;re at the ceiling on every dimension — try a higher-tier problem.
                    </p>
                  ) : (
                    <p className="text-sm leading-relaxed text-text">
                      <span className="font-semibold">
                        Lift {lowest.name} <span className="tnum">{lowest.score}→{lowest.score + 1}</span>:
                      </span>{" "}
                      <span className="text-muted">{nextLevel?.descriptor}</span>
                    </p>
                  )}
                </div>
              )}
              {scorecard.tips.length > 0 && (
                <ul className="space-y-2">
                  {scorecard.tips.slice(0, 1).map((t, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="card flex min-h-0 flex-col p-0">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <p className="label">Transcript · the receipts</p>
              <span className="text-[11px] text-muted">click any quote to jump here</span>
            </div>
            <div ref={transcriptRef} className="max-h-[560px] space-y-3 overflow-y-auto p-4">
              {transcript.map((m, i) => (
                <div
                  key={`${flashKey}-${i}`}
                  id={`turn-${i}`}
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-sm transition-all",
                    m.role === "candidate" ? "border-border bg-surface-2/60" : "border-accent/20 bg-accent/[0.05]",
                    activeTurn === i && "animate-fade-in !border-primary ring-1 ring-primary"
                  )}
                  style={activeTurn === i ? { background: "color-mix(in srgb, var(--primary) 8%, transparent)" } : undefined}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span className="label !text-[10px]">
                      {m.role === "candidate" ? result.candidateName : "Assistant"}
                    </span>
                    <span className="font-mono text-[10px] text-muted">{m.ts}</span>
                  </div>
                  <div className="leading-relaxed text-text">
                    <MessageContent content={m.content} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
