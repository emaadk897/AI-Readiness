"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { RUBRIC } from "@/lib/data";
import { cn } from "@/lib/utils";

/**
 * Company setup: name the team's arena + pick the skill areas (rubric competencies)
 * to focus on. Routes to the customized library (`/?company=…&areas=…`). Stateless /
 * scripted — no backend; the library reads these params to filter + brand.
 */

// Skill areas ARE the rubric dimensions — derive from the single source of truth in
// lib/data.ts so the picker can't drift from Problem.competencies / the library filter.
const BLURBS: Record<string, string> = {
  "Accept/Reject Judgment": "Catching & correcting unsafe AI output",
  "Verification Rigor": "Testing & probing what the AI ships",
  "Prompt Quality": "Framing precise, context-rich requests",
  "Problem Decomposition": "Breaking work into verifiable steps",
  "Communication & Breadth": "Clear reasoning & trade-offs",
};
const AREAS = RUBRIC.map((d) => ({ key: d.name, blurb: BLURBS[d.name] ?? "" }));

export function SetupForm() {
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [picked, setPicked] = useState<string[]>(AREAS.map((a) => a.key));

  function toggle(key: string) {
    setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  }

  function go() {
    const params = new URLSearchParams();
    if (company.trim()) params.set("company", company.trim());
    // empty selection ⇒ no filter (show everything)
    if (picked.length && picked.length < AREAS.length) params.set("areas", picked.join(","));
    router.push(`/?${params.toString()}`);
  }

  return (
    <div className="card p-6">
      <label className="label" htmlFor="company">
        Your team or company
      </label>
      <input
        id="company"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && go()}
        placeholder="e.g. Acme Engineering"
        className="mt-2 w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-text outline-none placeholder:text-muted/70 focus:border-accent/50"
      />

      <p className="label mt-6">Skill areas to focus on</p>
      <p className="mt-1 text-xs text-muted">
        We&apos;ll tailor the practice tasks to the skills your team wants to build.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {AREAS.map((a) => {
          const on = picked.includes(a.key);
          return (
            <button
              key={a.key}
              type="button"
              onClick={() => toggle(a.key)}
              className={cn(
                "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors",
                on ? "border-accent/50 bg-accent/[0.06]" : "border-border hover:border-border/80"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border",
                  on ? "border-accent bg-accent text-bg" : "border-muted/50"
                )}
              >
                {on && <Check className="h-3 w-3" />}
              </span>
              <span className="min-w-0">
                <span className={cn("block text-sm font-medium", on ? "text-text" : "text-muted")}>
                  {a.key}
                </span>
                <span className="block text-xs text-muted">{a.blurb}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <button onClick={go} className="btn-primary">
          Build my team&apos;s arena <ArrowRight className="h-4 w-4" />
        </button>
        <button onClick={() => router.push("/?browse=1")} className="btn-ghost text-xs">
          Skip — browse all tasks
        </button>
      </div>
    </div>
  );
}
