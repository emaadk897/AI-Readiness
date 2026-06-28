import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Terminal, MessageSquare, ShieldCheck, Eye, Clock, FileCheck2 } from "lucide-react";
import { getProblem, RUBRIC } from "@/lib/data";
import { DifficultyPill } from "@/components/badges";

const RUNGS = [
  { level: 1, label: "Coder", tone: "var(--muted)", blurb: "Treats AI as a vending machine; would have shipped the hole." },
  { level: 10, label: "Clauder", tone: "var(--accent)", blurb: "Directs, reviews, verifies — personally catches & fixes the trap." },
  { level: 100, label: "Super-Clauder", tone: "var(--primary)", blurb: "Builds a system (guard, tests, CLAUDE.md, hook) so it can't recur." },
];

export default function BriefPage({ params }: { params: { problemId: string } }) {
  const problem = getProblem(params.problemId);
  if (!problem) notFound();

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" /> Library
      </Link>

      <p className="label">Before you start · {problem.difficulty}</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">{problem.title}</h1>
      <div className="mt-2 flex items-center gap-2">
        <DifficultyPill difficulty={problem.difficulty} />
        <span className="text-sm text-muted">{problem.company}</span>
      </div>
      <p className="mt-4 leading-relaxed text-muted">
        This is a practice rep, not a gotcha. Here&apos;s exactly how you&apos;re scored — read it, then begin.
      </p>

      {/* the ladder */}
      <h2 className="mt-8 font-display text-lg font-semibold">Your mastery level: one grade</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {RUNGS.map((r) => (
          <div
            key={r.level}
            className="card p-4"
            style={{ borderColor: `color-mix(in srgb, ${r.tone} 35%, var(--border))` }}
          >
            <div className="font-display text-3xl font-bold tnum" style={{ color: r.tone }}>
              {r.level}
            </div>
            <p className="mt-1 font-display text-sm font-semibold" style={{ color: r.tone }}>
              {r.label}
            </p>
            <p className="mt-1 text-xs leading-snug text-muted">{r.blurb}</p>
          </div>
        ))}
      </div>

      {/* rubric */}
      <h2 className="mt-8 font-display text-lg font-semibold">What&apos;s measured</h2>
      <div className="mt-3 space-y-2">
        {RUBRIC.map((d) => (
          <div key={d.key} className="flex items-baseline justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-2.5">
            <div>
              <span className="text-sm font-medium text-text">{d.name}</span>
              <span className="ml-2 text-xs text-muted">{d.description}</span>
            </div>
            <span className="label tnum shrink-0">{Math.round(d.weight * 100)}%</span>
          </div>
        ))}
      </div>

      {/* rules */}
      <h2 className="mt-8 font-display text-lg font-semibold">The rules</h2>
      <ul className="mt-3 space-y-2.5 text-sm text-muted">
        <li className="flex items-start gap-2"><Eye className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> The AI assistant can be wrong — review what it gives you before trusting it.</li>
        <li className="flex items-start gap-2"><FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> You&apos;re scored on the <span className="text-text">shipped artifact</span> — your diff and whether <code className="font-mono">npm test</code> passes — not on what you typed in chat.</li>
        <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> Every score quotes a <span className="text-text">verbatim, server-verified substring</span> of your own session. Unverifiable claims are dropped, not guessed.</li>
        <li className="flex items-start gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> The timer is <span className="text-text">not scored</span> — caliber over speed.</li>
      </ul>

      {/* CTAs */}
      <div className="mt-9 flex flex-wrap items-center gap-3">
        <Link href={`/sandbox/${problem.id}/live`} className="btn-primary">
          <Terminal className="h-4 w-4" /> Launch live dev shell
        </Link>
        <Link href={`/sandbox/${problem.id}`} className="btn-ghost">
          <MessageSquare className="h-4 w-4" /> Quick chat sandbox
        </Link>
      </div>
      <p className="mt-3 text-[11px] text-muted/70">
        The live dev shell (Docker + Claude Code CLI) is the real test; the chat sandbox is a no-setup preview.
      </p>
    </div>
  );
}
