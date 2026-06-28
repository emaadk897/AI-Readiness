import Link from "next/link";
import { Sparkles, ShieldCheck, GitBranch, GraduationCap } from "lucide-react";
import { SetupForm } from "@/components/setup-form";

export const metadata = {
  title: "Set up your team's practice arena — Crucible",
};

const POINTS = [
  {
    icon: GraduationCap,
    title: "Built for upskilling",
    body: "A training arena to grow your team's AI-assisted engineering — readiness, not hiring surveillance.",
  },
  {
    icon: GitBranch,
    title: "Tailored to your work",
    body: "Pick the skill areas that matter to you; practice tasks are shaped to match.",
  },
  {
    icon: ShieldCheck,
    title: "Graded on real work",
    body: "A Claude coach scores the code your engineers ship — diff and tests, not chat — and shows the next rep.",
  },
];

export default function SetupPage() {
  return (
    <div className="relative">
      <section className="relative overflow-hidden border-b border-border">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-16">
          <span className="label">Set up your arena</span>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-5xl">
            Customize Crucible for your team.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted">
            Tell us your team and the skills you want to build. We&apos;ll tailor a practice arena so your
            engineers level up from <span className="text-muted">Coder</span> →{" "}
            <span className="text-accent">Clauder</span> → <span className="text-primary">Super-Clauder</span>.
          </p>

          <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            {/* value points */}
            <div className="space-y-3">
              {POINTS.map((p) => (
                <div key={p.title} className="card flex items-start gap-3 p-4">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
                    <p.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-display text-sm font-semibold text-text">{p.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{p.body}</p>
                  </div>
                </div>
              ))}
              <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted/70">
                <Sparkles className="h-3 w-3" /> Demo uses a sample repo (Ledgerly ·{" "}
                <code className="text-muted">ledger-core</code>).
              </p>
            </div>

            {/* the picker */}
            <SetupForm />
          </div>

          <p className="mt-8 text-xs text-muted/70">
            Already set up? <Link href="/?browse=1" className="text-accent hover:underline">Browse all tasks →</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
