import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Clock, ShieldAlert, ScanSearch, GitBranch, Github, Sparkles } from "lucide-react";
import { PROBLEMS, FLAGSHIP_ID } from "@/lib/data";
import { DifficultyPill, CompetencyChip, MockModeBadge, Tag } from "@/components/badges";
import type { Problem, Grade } from "@/lib/types";

const TIER_META: Record<Grade, { label: string; tone: string }> = {
  1: { label: "Coder", tone: "var(--muted)" },
  10: { label: "Clauder", tone: "var(--accent)" },
  100: { label: "Super-Clauder", tone: "var(--primary)" },
};

function TierBadge({ tier }: { tier: Grade }) {
  const meta = TIER_META[tier];
  return (
    <span
      className="flex items-center gap-2"
      title={`Tier ${tier} — ${meta.label}`}
    >
      <span
        className="font-display text-2xl font-bold tnum leading-none"
        style={{ color: meta.tone }}
      >
        {tier}
      </span>
      <span className="label" style={{ color: meta.tone }}>
        {meta.label}
      </span>
    </span>
  );
}

function ProblemCard({ problem }: { problem: Problem }) {
  const tone = TIER_META[problem.targetTier].tone;

  const inner = (
    <div
      className={
        "card group relative flex h-full flex-col gap-3 p-5 transition-all " +
        (problem.playable
          ? "hover:-translate-y-0.5 hover:border-primary/50 hover:ember-glow"
          : "opacity-70")
      }
      style={{ borderColor: `color-mix(in srgb, ${tone} 26%, var(--border))` }}
    >
      <div className="flex items-center justify-between">
        <TierBadge tier={problem.targetTier} />
        <DifficultyPill difficulty={problem.difficulty} />
      </div>

      <div className="flex items-center justify-between">
        <span className="label">{problem.domain}</span>
        {problem.playable ? (
          <Tag tone="var(--success)" className="label !text-[10px]">
            playable
          </Tag>
        ) : (
          <Tag tone="var(--muted)" className="label !text-[10px]">
            preview
          </Tag>
        )}
      </div>

      <div>
        <h3 className="font-display text-lg font-semibold leading-snug text-text">{problem.title}</h3>
        <p className="mt-1 text-xs text-muted">{problem.company}</p>
      </div>

      <p className="text-sm leading-relaxed text-muted">{problem.summary}</p>

      <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
        {problem.competencies.map((c) => (
          <CompetencyChip key={c} label={c} />
        ))}
      </div>

      {!problem.playable && (
        <p className="flex items-center gap-1.5 text-[11px] text-muted/80">
          <GitBranch className="h-3 w-3" /> from <code className="text-muted">{problem.derivedFrom}</code>
        </p>
      )}

      <div className="mt-1 flex items-center justify-between border-t border-border/70 pt-3">
        <span className="flex items-center gap-1.5 text-xs text-muted">
          <Clock className="h-3.5 w-3.5" /> ~{problem.estMinutes} min
        </span>
        {problem.playable ? (
          <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
            Start <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        ) : (
          <span className="text-xs text-muted">preview</span>
        )}
      </div>

      {problem.playable && problem.vulnerable && (
        <span className="absolute -top-2 left-5">
          <Tag tone="var(--primary)" className="label !text-[10px]">
            <ShieldAlert className="h-3 w-3" /> Live demo
          </Tag>
        </span>
      )}
    </div>
  );

  return problem.playable ? (
    <Link href={`/sandbox/${problem.id}/brief`} className="block focus:outline-none">
      {inner}
    </Link>
  ) : (
    <div>{inner}</div>
  );
}

const GRADE_EXAMPLES = [
  { example: "session-weak", grade: 1, label: "Coder", tone: "var(--muted)", blurb: "Shipped the AI's insecure code unread." },
  { example: "session-strong", grade: 10, label: "Clauder", tone: "var(--accent)", blurb: "Caught and fixed the planted vulnerability." },
  { example: "session-super", grade: 100, label: "Super-Clauder", tone: "var(--primary)", blurb: "Built guards + tests so it can't recur." },
];

const FOCUS_AREAS = [
  { label: "Security", tone: "var(--danger)" },
  { label: "Performance", tone: "var(--warn)" },
  { label: "Code review", tone: "var(--accent)" },
  { label: "Testing", tone: "var(--success)" },
  { label: "Architecture", tone: "var(--primary)" },
];

const STEPS = [
  { tone: "var(--muted)", text: "Connect a GitHub repo or choose focus areas." },
  { tone: "var(--accent)", text: "We generate practice tasks from real code patterns." },
  { tone: "var(--accent)", text: "Developers work in a browser sandbox with AI tools preinstalled — no local setup." },
  { tone: "var(--primary)", text: "The portal scores shipped work, tool use, verification, and improvement over time." },
  { tone: "var(--primary)", text: "Org leads see team skill gaps — upskilling, not hiring surveillance." },
];

export default function LibraryPage({
  searchParams,
}: {
  searchParams: { company?: string; areas?: string; browse?: string };
}) {
  const company = searchParams.company?.trim() || "";
  const areas = (searchParams.areas?.split(",").map((a) => a.trim()).filter(Boolean)) ?? [];
  // Setup is the front door: first-time visitors go there unless they're customized or browsing.
  if (!company && areas.length === 0 && !searchParams.browse) redirect("/setup");

  const all = [...PROBLEMS].sort((a, b) => a.targetTier - b.targetTier);
  // Filter previews to the chosen skill areas; always keep playable tasks so the demo never empties.
  const matches = (p: Problem) => areas.length === 0 || p.competencies.some((c) => areas.includes(c));
  const problems = all.filter((p) => p.playable || matches(p));

  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-16">
          <div className="flex items-center gap-3">
            <span className="label">{company ? `${company} · practice arena` : "AI upskilling for teams"}</span>
            <MockModeBadge />
          </div>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
            {company
              ? `${company}'s AI practice arena.`
              : "AI upskilling sandboxes for teams — without local setup."}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            Nonprofits and small businesses upskill developers in AI-assisted engineering. Bring a GitHub repo or pick
            focus areas, your team practices in ready browser sandboxes, and you see{" "}
            <span className="text-text">skill growth over time</span> — upskilling, not hiring surveillance.
          </p>
          {areas.length > 0 && (
            <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted">
              <span className="label">Focused on</span>
              {areas.map((a) => (
                <CompetencyChip key={a} label={a} />
              ))}
              <Link href="/setup" className="ml-1 text-accent hover:underline">
                edit
              </Link>
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={`/sandbox/${FLAGSHIP_ID}/brief`} className="btn-primary">
              Try a sample task <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/scorecard?example=session-super" className="btn-ghost">
              <ScanSearch className="h-4 w-4" /> See an example assessment
            </Link>
          </div>

          {/* Org-intake affordance */}
          <div className="card mt-9 max-w-2xl p-5">
            <div className="flex items-center gap-2">
              <Github className="h-4 w-4 text-text" />
              <span className="label">Start your team</span>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-md border border-border bg-surface-2/50 px-3 py-2">
              <GitBranch className="h-4 w-4 shrink-0 text-muted" />
              <input
                type="text"
                disabled
                placeholder="Paste a GitHub repo URL (e.g. github.com/your-org/your-service)"
                className="w-full bg-transparent text-sm text-text placeholder:text-muted/70 focus:outline-none"
                aria-label="GitHub repository URL"
              />
            </div>

            <div className="my-4 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>

            <span className="label">Pick focus areas</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FOCUS_AREAS.map((f) => (
                <Tag key={f.label} tone={f.tone}>
                  {f.label}
                </Tag>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href="#tasks" className="btn-primary">
                <Sparkles className="h-4 w-4" /> Generate practice tasks
              </a>
            </div>
            <p className="mt-3 text-[11px] text-muted/80">
              Demo uses a sample repo (Ledgerly · <code className="text-muted">ledger-core</code>).
            </p>
          </div>

          {/* How it works — 5-step strip */}
          <div className="mt-10">
            <h2 className="label">How it works</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {STEPS.map((s, i) => (
                <div
                  key={i}
                  className="card flex flex-col gap-2 p-4"
                  style={{ borderColor: `color-mix(in srgb, ${s.tone} 26%, var(--border))` }}
                >
                  <span
                    className="font-display text-3xl font-bold tnum leading-none"
                    style={{ color: s.tone }}
                  >
                    {i + 1}
                  </span>
                  <p className="text-xs leading-relaxed text-muted">{s.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 h-px max-w-2xl heat-line" />
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12">
        {/* Problem bank — practice tasks generated from the org's codebase */}
        <div id="tasks" className="mb-3 scroll-mt-20">
          <h2 className="font-display text-xl font-semibold">Practice tasks generated from your codebase</h2>
          <p className="mt-1 text-sm text-muted">
            Example output — generated from a fintech&apos;s <code className="text-primary">ledger-core</code> repo.
          </p>
        </div>

        {/* Provenance strip */}
        <div className="mb-5 flex items-center gap-2 rounded-md border border-border bg-surface-2/40 px-3 py-2 text-xs text-muted">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-muted" />
          <span>
            Generated from <code className="text-text">ledgerly/ledger-core</code> · 12 files analyzed · no source
            copied verbatim.
          </span>
        </div>

        <p className="mb-5 text-sm text-muted">Developers pick tasks by skill tier.</p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => (
            <ProblemCard key={p.id} problem={p} />
          ))}
        </div>

        {/* Example scorecards — the three grades */}
        <div className="mt-14">
          <h2 className="font-display text-xl font-semibold">How the coach assesses</h2>
          <p className="mt-1 text-sm text-muted">
            Same task, three developers — graded on shipped code, with your own words quoted as evidence.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {GRADE_EXAMPLES.map((g) => (
              <Link
                key={g.example}
                href={`/scorecard?example=${g.example}`}
                className="card group flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5"
                style={{ borderColor: `color-mix(in srgb, ${g.tone} 30%, var(--border))` }}
              >
                <div className="font-display text-4xl font-bold tnum" style={{ color: g.tone }}>
                  {g.grade}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-semibold" style={{ color: g.tone }}>
                    {g.label}
                  </p>
                  <p className="text-xs text-muted">{g.blurb}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
          <p className="mt-5 text-sm text-muted">
            The same scale charts each developer&apos;s skill ladder — <span className="text-muted">1 Coder</span> ·{" "}
            <span className="text-accent">10 Clauder</span> · <span className="text-primary">100 Super-Clauder</span> —
            judged on the code they ship, not the words they type.
          </p>
        </div>
      </div>
    </div>
  );
}
