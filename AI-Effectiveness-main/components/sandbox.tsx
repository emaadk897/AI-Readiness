"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Send,
  Gavel,
  Loader2,
  FileText,
  Code2,
  Sparkles,
  ShieldCheck,
  Terminal,
  Dot,
} from "lucide-react";
import Link from "next/link";
import type { Problem, TranscriptMessage } from "@/lib/types";
import { RichText } from "@/components/rich-text";
import { MessageContent } from "@/components/message-content";
import { MockModeBadge, Tag } from "@/components/badges";
import { recordAttempt } from "@/lib/progress";
import { cn } from "@/lib/utils";

function fmt(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function Sandbox({ problem }: { problem: Problem }) {
  const router = useRouter();
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState(false);
  const [tab, setTab] = useState<"brief" | "code">("brief");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [transcript, thinking]);

  async function send(text: string) {
    const msg = text.trim();
    if (!msg || thinking) return;
    const ts = fmt(elapsed);
    const next = [...transcript, { role: "candidate" as const, ts, content: msg }];
    setTranscript(next);
    setInput("");
    setThinking(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, transcript: next }),
      });
      const data = await res.json();
      if (data.mode === "live") setLive(true);
      setTranscript((t) => [
        ...t,
        { role: "assistant", ts: fmt(elapsed), content: data.content ?? "(no response)" },
      ]);
    } catch {
      setTranscript((t) => [
        ...t,
        { role: "assistant", ts: fmt(elapsed), content: "(assistant unavailable)" },
      ]);
    } finally {
      setThinking(false);
    }
  }

  async function evaluate() {
    if (evaluating) return;
    setEvaluating(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, transcript }),
      });
      const data = await res.json();
      sessionStorage.setItem(
        "crucible:result",
        JSON.stringify({
          problemId: problem.id,
          problemTitle: problem.title,
          candidateName: "You",
          transcript,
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
      setEvaluating(false);
    }
  }

  const canEvaluate = transcript.some((m) => m.role === "candidate");

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* top bar */}
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-muted hover:text-text">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-semibold leading-tight">{problem.title}</p>
              <Tag tone="var(--muted)" className="label !text-[10px]">
                Browser warm-up · no setup
              </Tag>
            </div>
            <p className="text-[11px] text-muted">{problem.company}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-xs text-muted">
            <Dot className="h-4 w-4 text-accent" /> Recorded for scoring
          </span>
          <span className="label tnum text-xs" title="The timer is not part of your score.">
            {fmt(elapsed)} · not scored
          </span>
          <Link href={`/sandbox/${problem.id}/live`} className="btn-ghost text-xs" title="Open the hosted dev shell with the Claude Code CLI">
            <Terminal className="h-3.5 w-3.5" /> Hosted dev shell
          </Link>
          <button
            onClick={evaluate}
            disabled={!canEvaluate || evaluating}
            className="btn-primary"
          >
            {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gavel className="h-4 w-4" />}
            End &amp; Evaluate
          </button>
        </div>
      </div>

      {/* split */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* context pane */}
        <div className="flex min-h-0 flex-col border-r border-border">
          <div className="flex items-center gap-1 border-b border-border px-4 py-2">
            <button
              onClick={() => setTab("brief")}
              className={cn(
                "btn !px-3 !py-1.5 text-xs",
                tab === "brief" ? "bg-surface-2 text-text" : "text-muted"
              )}
            >
              <FileText className="h-3.5 w-3.5" /> Brief
            </button>
            <button
              onClick={() => setTab("code")}
              className={cn(
                "btn !px-3 !py-1.5 text-xs",
                tab === "code" ? "bg-surface-2 text-text" : "text-muted"
              )}
            >
              <Code2 className="h-3.5 w-3.5" /> Context
            </button>
            <span className="ml-auto label">read-only</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {tab === "brief" ? (
              <RichText text={problem.scenario} className="text-sm" />
            ) : (
              <pre className="overflow-x-auto rounded-lg border border-border bg-bg/60 p-4 font-mono text-[12.5px] leading-relaxed text-text">
                <code>{problem.context}</code>
              </pre>
            )}
          </div>
        </div>

        {/* chat */}
        <div className="flex min-h-0 flex-col bg-surface/30">
          <div className="flex items-center justify-between border-b border-border px-4 py-2">
            <span className="flex items-center gap-2 text-xs text-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" /> Claude assistant
            </span>
            <MockModeBadge live={live} />
          </div>

          <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {transcript.length === 0 && (
              <div className="mx-auto mt-10 max-w-sm text-center">
                <ShieldCheck className="mx-auto h-7 w-7 text-muted" />
                <p className="mt-3 text-sm text-muted">
                  Pair with your AI to solve the problem. This is a practice rep — the coach reviews{" "}
                  <span className="text-text">how you collaborate with the AI</span> and shows you the
                  next rep to level up.
                </p>
              </div>
            )}
            {transcript.map((m, i) => (
              <div
                key={i}
                className={cn("flex flex-col gap-1", m.role === "candidate" ? "items-end" : "items-start")}
              >
                <div className="flex items-center gap-2 px-1">
                  <span className="label !text-[10px]">
                    {m.role === "candidate" ? "You" : "Assistant"}
                  </span>
                  <span className="font-mono text-[10px] text-muted">{m.ts}</span>
                </div>
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl border px-4 py-2.5 text-sm leading-relaxed",
                    m.role === "candidate"
                      ? "border-border bg-surface-2 text-text"
                      : "border-accent/25 bg-accent/[0.06] text-text"
                  )}
                >
                  <MessageContent content={m.content} />
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex items-center gap-2 text-xs text-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" /> Assistant is typing…
              </div>
            )}
          </div>

          {/* input */}
          <div className="border-t border-border p-3">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                rows={2}
                placeholder="Message your AI pair…  (Enter to send, Shift+Enter for newline)"
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-border bg-bg px-3 py-2 text-sm text-text outline-none placeholder:text-muted/70 focus:border-accent/50"
              />
              <button onClick={() => send(input)} disabled={thinking || !input.trim()} className="btn-primary h-11">
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
