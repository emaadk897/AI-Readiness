"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Gavel,
  Loader2,
  Terminal,
  ExternalLink,
  Play,
  Square,
  TriangleAlert,
  Dot,
  CheckCircle2,
  Circle,
} from "lucide-react";
import type { Problem } from "@/lib/types";
import { Tag } from "@/components/badges";
import { GuidePane } from "@/components/guide-pane";
import { recordAttempt } from "@/lib/progress";
import { cn } from "@/lib/utils";

type Phase = "idle" | "starting" | "running" | "stopping" | "error" | "unavailable";

function fmt(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LiveSandbox({ problem }: { problem: Problem }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [keyPresent, setKeyPresent] = useState(true);
  const [sessionDetected, setSessionDetected] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // count-up (not scored)
  useEffect(() => {
    if (phase !== "running") return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const pollStatus = useCallback(async (sid: string) => {
    try {
      const r = await fetch(`/api/sandbox/status?sessionId=${sid}`, { cache: "no-store" });
      const d = await r.json();
      return d as { running: boolean; url: string | null; keyPresent: boolean; sessionDetected: boolean };
    } catch {
      return null;
    }
  }, []);

  // resume an existing session on mount
  useEffect(() => {
    const raw = sessionStorage.getItem("crucible:sandbox");
    if (!raw) return;
    let saved: { sessionId: string } | null = null;
    try {
      saved = JSON.parse(raw);
    } catch {
      return;
    }
    if (!saved?.sessionId) return;
    (async () => {
      const s = await pollStatus(saved!.sessionId);
      if (s?.running) {
        setSessionId(saved!.sessionId);
        setUrl(s.url);
        setKeyPresent(s.keyPresent);
        setSessionDetected(s.sessionDetected);
        setPhase("running");
      } else {
        sessionStorage.removeItem("crucible:sandbox");
      }
    })();
  }, [pollStatus]);

  // poll while running (container reachable + session detected)
  useEffect(() => {
    if (phase !== "running" || !sessionId) return;
    const id = setInterval(async () => {
      const s = await pollStatus(sessionId);
      if (s) {
        setSessionDetected(s.sessionDetected);
        if (!s.running) setPhase("error"), setError("The sandbox container stopped.");
      }
    }, 4000);
    return () => clearInterval(id);
  }, [phase, sessionId, pollStatus]);

  async function launch() {
    setPhase("starting");
    setError(null);
    try {
      const r = await fetch("/api/sandbox/start", { method: "POST" });
      const d = await r.json();
      if (!d.ok) {
        // Hosted URL has no Docker — degrade to a friendly "local hero" panel
        // instead of a cryptic error line.
        setError(null);
        setPhase("unavailable");
        return;
      }
      setSessionId(d.sessionId);
      setUrl(d.url);
      setKeyPresent(d.keyPresent);
      setPhase("running");
      sessionStorage.setItem("crucible:sandbox", JSON.stringify({ sessionId: d.sessionId }));
    } catch {
      setError("Could not reach the portal API.");
      setPhase("error");
    }
  }

  async function stop() {
    if (!sessionId) return;
    setPhase("stopping");
    try {
      await fetch("/api/sandbox/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      /* ignore */
    }
    sessionStorage.removeItem("crucible:sandbox");
    setSessionId(null);
    setUrl(null);
    setSessionDetected(false);
    setElapsed(0);
    setPhase("idle");
  }

  async function evaluate() {
    if (evaluating || !sessionId) return;
    setEvaluating(true);
    setError(null);
    try {
      const res = await fetch("/api/evaluate-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, problemId: problem.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Could not read a session transcript yet.");
        setEvaluating(false);
        return;
      }
      sessionStorage.setItem(
        "crucible:result",
        JSON.stringify({
          problemId: problem.id,
          problemTitle: `${problem.title} · live dev shell`,
          candidateName: "You",
          transcript: data.transcript,
          scorecard: data.scorecard,
          overall: data.overall,
          mode: data.mode,
        })
      );
      recordAttempt({
        problemId: problem.id,
        problemTitle: problem.title,
        level: data.scorecard.level,
        levelLabel: data.scorecard.levelLabel,
        overall: data.overall,
        dims: data.scorecard.dimensions.map((d: { key: string; score: number; max: number }) => ({
          key: d.key,
          score: d.score,
          max: d.max,
        })),
        mode: data.mode,
      });
      router.push("/scorecard");
    } catch {
      setError("Evaluation request failed.");
      setEvaluating(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* top bar */}
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <div className="flex items-center gap-3">
          <Link href={`/sandbox/${problem.id}`} className="text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-semibold leading-tight">{problem.title}</p>
              <Tag tone="var(--primary)" className="label !text-[10px]">
                <Terminal className="h-3 w-3" /> live dev shell
              </Tag>
              <Tag tone="var(--accent)" className="label !text-[10px]">
                Hosted sandbox
              </Tag>
            </div>
            <p className="text-[11px] text-muted">Hosted browser sandbox · Claude Code preinstalled · no local setup</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {phase === "running" && (
            <>
              <span className="flex items-center gap-1.5 text-xs text-muted">
                <Dot className="h-4 w-4 text-accent" /> Recorded for scoring
              </span>
              <span className="label tnum text-xs" title="The timer is not part of your score.">
                {fmt(elapsed)} · not scored
              </span>
              <button onClick={stop} className="btn-ghost text-xs">
                <Square className="h-3.5 w-3.5" /> Stop
              </button>
              <button
                onClick={evaluate}
                disabled={evaluating || !sessionDetected}
                title={sessionDetected ? "" : "Run `claude` in the terminal first — no session to score yet."}
                className="btn-primary"
              >
                {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
                End &amp; Evaluate
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 border-b border-warn/40 bg-warn/10 px-5 py-2 text-xs text-warn">
          <TriangleAlert className="h-3.5 w-3.5" /> {error}
        </div>
      )}
      {phase === "running" && !keyPresent && (
        <div className="flex items-center gap-2 border-b border-warn/40 bg-warn/10 px-5 py-2 text-xs text-warn">
          <TriangleAlert className="h-3.5 w-3.5" /> The portal has no <code className="font-mono">ANTHROPIC_API_KEY</code>,
          so <code className="font-mono">claude</code> in the shell won&apos;t authenticate. Restart the portal with
          your key to use the CLI.
          <Link href={`/sandbox/${problem.id}`} className="ml-1 underline hover:text-text">
            Try the chat warm-up &rarr;
          </Link>
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* left rail */}
        <div className="min-h-0 overflow-y-auto border-r border-border p-5 text-sm">
          {/* status strip */}
          <div className="mb-4 space-y-1.5 rounded-xl border border-border bg-surface-2/40 p-3">
            <StatusRow ok={phase === "running"} label="Container reachable" />
            <StatusRow ok={sessionDetected} label="Claude session detected" />
          </div>

          <GuidePane running={phase === "running"} sessionDetected={sessionDetected} />

          {url && (
            <a href={url} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1 text-xs text-accent hover:underline">
              open terminal in new tab <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <p className="mt-4 text-[11px] text-muted/70">
            Session is recorded to <code className="font-mono">sandbox/.sessions</code>; End &amp; Evaluate replays the
            diff, runs <code className="font-mono">npm test</code>, and grades 1 / 10 / 100.
          </p>
        </div>

        {/* terminal / launch */}
        <div className="relative min-h-0 bg-black">
          {phase === "running" && url ? (
            <iframe src={url} className="h-full w-full border-0" title="Live dev shell" />
          ) : phase === "unavailable" ? (
            <div className="grid h-full place-items-center p-6">
              <div className="card max-w-md text-left">
                <div className="flex items-center gap-2">
                  <Tag tone="var(--accent)" className="label !text-[10px]">
                    Hosted sandbox
                  </Tag>
                  <span className="label">managed runners</span>
                </div>
                <h2 className="mt-3 font-display text-lg font-semibold text-text">
                  Hosted sandbox — managed runners (preview)
                </h2>
                <p className="mt-2 text-sm text-muted">
                  We run the sandbox for you — no local setup. Managed runners are in preview on this
                  hosted demo. Try the no-setup browser warm-up now, or self-host the runner locally.
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  <Link href={`/sandbox/${problem.id}`} className="btn-primary">
                    Open the browser warm-up &rarr;
                  </Link>
                </div>
                <div className="mt-5">
                  <p className="label">Self-host the runner</p>
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-bg/60 p-3 font-mono text-[12px] leading-relaxed text-text">
                    <code>export ANTHROPIC_API_KEY=&hellip; && cd sandbox && ./run.sh</code>
                  </pre>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid h-full place-items-center p-6">
              <div className="max-w-sm text-center">
                {phase === "starting" || phase === "stopping" ? (
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent" />
                ) : (
                  <Terminal className="mx-auto h-8 w-8 text-muted" />
                )}
                <h2 className="mt-4 font-display text-lg font-semibold text-text">
                  {phase === "starting"
                    ? "Starting your sandbox…"
                    : phase === "stopping"
                      ? "Stopping…"
                      : "Launch the live dev shell"}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  Spins up a Docker container with the Claude Code CLI, on your key. The terminal appears here.
                </p>
                {phase !== "starting" && phase !== "stopping" && (
                  <button onClick={launch} className="btn-primary mx-auto mt-5">
                    <Play className="h-4 w-4" /> Launch sandbox
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {ok ? (
        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
      ) : (
        <Circle className="h-3.5 w-3.5 text-muted/50" />
      )}
      <span className={cn(ok ? "text-text" : "text-muted")}>{label}</span>
    </div>
  );
}
