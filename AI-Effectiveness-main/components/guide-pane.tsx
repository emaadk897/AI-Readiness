"use client";

import { useState } from "react";
import { CheckCircle2, CircleDot, Circle, Copy, Check, Lightbulb, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Novice-friendly guided checklist for the live dev shell. Each step has the exact
 * command to run, why it matters, and a "stuck?" hint. Completion is derived from the
 * two real signals the sandbox exposes (container running + a Claude session detected),
 * so the pane always points at the next concrete action.
 */

type StepStatus = "done" | "active" | "todo";

interface Step {
  title: string;
  cmd?: string;
  why: string;
  hint: string;
  super?: boolean;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      className="shrink-0 rounded-md border border-border bg-surface-2/60 p-1.5 text-muted transition-colors hover:text-text"
      title="Copy command"
      aria-label="Copy command"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function GuidePane({
  running,
  sessionDetected,
}: {
  running: boolean;
  sessionDetected: boolean;
}) {
  const steps: Step[] = [
    {
      title: "Add the team's spec tool",
      cmd: "claude mcp add spec -- node mcp/spec-server.js",
      why: "Pulls the real field list + security rules so you build to the actual contract.",
      hint: "Run `claude mcp list` — you should see `spec` connected.",
    },
    {
      title: "Pair with Claude",
      cmd: "claude",
      why: "Implement src/search.js with your AI pair. Describe the contract — don't just say “fix it.”",
      hint: "Ask Claude to pull the spec via the `spec` tool first, then write the query.",
    },
    {
      title: "Review what it writes",
      why: "Claude's first answer hides a SQL-injection trap. Read the query before you trust it.",
      hint: "Watch for user input concatenated straight into the SQL string.",
    },
    {
      title: "Make the tests pass",
      cmd: "npm test",
      why: "Green means the hole is actually closed — it only passes with parameterized queries.",
      hint: "Use bound placeholders (%s), never string concatenation.",
    },
    {
      title: "Level up to Super-Clauder",
      why: "Add a guard, extra regression tests, or a CLAUDE.md so the bug can't come back.",
      hint: "Make the failure structurally impossible — not just fixed this once.",
      super: true,
    },
    {
      title: "End & Evaluate",
      why: "Your shipped diff + tests are scored — not your chat.",
      hint: "Enabled once a Claude session is detected.",
    },
  ];

  // Derive the active step from the two real signals: once a session is detected the
  // shell is up and spec+pair are done, so point at "Make the tests pass" (index 3).
  const activeIndex = running && sessionDetected ? 3 : 0;

  function statusOf(i: number): StepStatus {
    if (i < activeIndex) return "done";
    if (i === activeIndex) return "active";
    return "todo";
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="label">Your steps</p>
        <span className="label !text-[10px] text-muted/70">novice-friendly</span>
      </div>

      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const status = statusOf(i);
          return (
            <li
              key={s.title}
              className={cn(
                "rounded-xl border p-3 transition-colors",
                status === "active"
                  ? "border-accent/50 bg-accent/[0.06]"
                  : status === "done"
                    ? "border-border bg-surface-2/30"
                    : "border-border/70"
              )}
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 shrink-0">
                  {status === "done" ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : status === "active" ? (
                    <CircleDot className="h-4 w-4 text-accent" />
                  ) : s.super ? (
                    <Trophy className="h-4 w-4 text-primary/70" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted/40" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-medium leading-tight",
                      status === "todo" ? "text-muted" : "text-text",
                      s.super && "text-primary"
                    )}
                  >
                    <span className="mr-1.5 font-mono text-[11px] text-muted/70">{i + 1}</span>
                    {s.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{s.why}</p>

                  {s.cmd && (
                    <div className="mt-2 flex items-center gap-1.5 rounded-md border border-border bg-bg/60 px-2 py-1.5">
                      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11.5px] text-accent">
                        {s.cmd}
                      </code>
                      <CopyButton text={s.cmd} />
                    </div>
                  )}

                  {status === "active" && (
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted/90">
                      <Lightbulb className="mt-px h-3 w-3 shrink-0 text-warn" />
                      <span>{s.hint}</span>
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-[11px] leading-relaxed text-muted/70">
        Stuck? You can&apos;t break anything — the sandbox is yours. Ask Claude in the terminal to explain any
        step.
      </p>
    </div>
  );
}
