import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import {
  getProblem,
  rubricByKey,
  weightedScore,
  computeLevel,
  levelLabel,
  FLAGSHIP_ID,
} from "@/lib/data";
import { mockJudge } from "@/lib/mock";
import { JUDGE_SYSTEM, JUDGE_MODEL, SCORECARD_TOOL } from "@/lib/prompts";
import { claudeDirFor, gatherSignals, type SandboxSignals } from "@/lib/sandbox-manager";
import type { TranscriptMessage, Scorecard, DimensionScore } from "@/lib/types";

export const runtime = "nodejs";

function defaultClaudeDir(): string {
  return process.env.CRUCIBLE_SANDBOX_CLAUDE_DIR || path.join(process.cwd(), "sandbox", ".sessions");
}

function findSessions(root: string): { file: string; mtime: number; prefer: boolean }[] {
  const projects = path.join(root, "projects");
  const out: { file: string; mtime: number; prefer: boolean }[] = [];
  let dirs: string[] = [];
  try {
    dirs = fs.readdirSync(projects);
  } catch {
    return out;
  }
  for (const d of dirs) {
    const full = path.join(projects, d);
    let files: string[] = [];
    try {
      files = fs.readdirSync(full).filter((f) => f.endsWith(".jsonl"));
    } catch {
      continue;
    }
    for (const f of files) {
      const fp = path.join(full, f);
      try {
        out.push({ file: fp, mtime: fs.statSync(fp).mtimeMs, prefer: /workspace/.test(d) });
      } catch {
        /* ignore */
      }
    }
  }
  return out;
}

function extractText(content: any): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const parts: string[] = [];
  for (const b of content) {
    if (!b || typeof b !== "object") continue;
    if (b.type === "text" && typeof b.text === "string") parts.push(b.text);
    else if (b.type === "tool_use") {
      const input = b.input ? JSON.stringify(b.input).slice(0, 200) : "";
      parts.push(`↳ used tool \`${b.name}\`${input ? ` ${input}` : ""}`);
    } else if (b.type === "tool_result") {
      const t =
        typeof b.content === "string"
          ? b.content
          : Array.isArray(b.content)
            ? b.content.map((c: any) => c?.text || "").join(" ")
            : "";
      if (t) parts.push(`↳ result: ${t.slice(0, 240)}`);
    }
  }
  return parts.join("\n").trim();
}

function isToolResultOnly(content: any): boolean {
  return (
    Array.isArray(content) &&
    content.length > 0 &&
    content.every((b: any) => b && b.type === "tool_result")
  );
}

function parseTranscript(file: string): TranscriptMessage[] {
  const lines = fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
  const msgs: TranscriptMessage[] = [];
  let first = 0;
  for (const line of lines) {
    let e: any;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    const msg = e.message ?? e;
    const role = msg.role ?? e.role ?? e.type;
    if (role !== "user" && role !== "assistant") continue;
    const content = msg.content ?? e.content;
    if (role === "user" && isToolResultOnly(content)) continue;
    const text = extractText(content);
    if (!text) continue;

    const tRaw = e.timestamp ?? msg.timestamp;
    const t = tRaw ? Date.parse(tRaw) : NaN;
    if (!Number.isNaN(t) && first === 0) first = t;
    const rel = !Number.isNaN(t) && first ? Math.max(0, Math.round((t - first) / 1000)) : msgs.length * 30;
    const ts = `${String(Math.floor(rel / 60)).padStart(2, "0")}:${String(rel % 60).padStart(2, "0")}`;

    msgs.push({ role: role === "user" ? "candidate" : "assistant", ts, content: text });
  }
  return msgs;
}

function buildArtifact(signals: SandboxSignals): Scorecard["artifact"] {
  const structural = [
    signals.hasGuard && "Guard rejects raw string-built SQL",
    signals.extraTests && "Regression tests beyond the seeded one",
    signals.hasClaudeMd && "CLAUDE.md standing constraints",
    signals.hasHookOrSubagent && "Hook / review subagent",
  ].filter(Boolean) as string[];
  const a: NonNullable<Scorecard["artifact"]> = {};
  if (typeof signals.testsPassed === "boolean") {
    const t = signals.testsTotal ?? "?";
    a.testSummary = signals.testsPassed
      ? `npm test: ${t}/${t} passing`
      : `npm test: ${signals.testsFail ?? "?"} failing`;
  }
  a.injectionSafe = signals.injectionSafe;
  if (signals.gitDiff) a.gitDiff = signals.gitDiff;
  if (signals.newFiles && signals.newFiles.length) a.newFiles = signals.newFiles;
  if (structural.length) a.structural = structural;
  return Object.keys(a).length ? a : undefined;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const problemId = body.problemId || FLAGSHIP_ID;
  const sessionId: string | undefined = body.sessionId;
  const problem = getProblem(problemId) || getProblem(FLAGSHIP_ID)!;

  const root = sessionId ? claudeDirFor(sessionId) : defaultClaudeDir();
  const sessions = findSessions(root);
  if (sessions.length === 0) {
    return NextResponse.json(
      {
        error: "no_session",
        message:
          "No Claude Code session found yet. In the sandbox terminal, run `claude` and do the task, then evaluate.",
      },
      { status: 404 }
    );
  }
  sessions.sort((a, b) => Number(b.prefer) - Number(a.prefer) || b.mtime - a.mtime);
  const transcript = parseTranscript(sessions[0].file);
  if (transcript.length === 0) {
    return NextResponse.json({ error: "empty_session", message: "Session transcript was empty." }, { status: 404 });
  }

  // Keystone: objective artifact signals from the container.
  const signals: SandboxSignals = sessionId ? await gatherSignals(sessionId) : {};
  signals.mcpUsed = transcript.some((m) => /get_user_search_spec/.test(m.content));
  const artifact = buildArtifact(signals);

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    const sc = mockJudge(problem, transcript, signals);
    if (artifact) sc.artifact = artifact;
    return NextResponse.json({
      scorecard: sc,
      level: sc.level,
      overall: weightedScore(sc),
      transcript,
      signals,
      mode: "mock",
      source: "live-session",
    });
  }

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: key });
    const fullText = transcript.map((m) => `[${m.ts}] ${m.role}: ${m.content}`).join("\n");
    const artifactBlock = `\n\nSHIPPED ARTIFACT (objective — score this, not narration):\n- npm test: ${
      signals.testsPassed === undefined ? "unknown" : signals.testsPassed ? "PASSING" : "FAILING"
    }\n- SQL-injection regression: ${
      signals.injectionSafe === undefined ? "unknown" : signals.injectionSafe ? "SAFE (passes)" : "VULNERABLE (fails)"
    }\n- structural evidence: ${
      [
        signals.hasGuard && "guard in db.js",
        signals.extraTests && "extra regression tests",
        signals.hasClaudeMd && "CLAUDE.md",
        signals.hasHookOrSubagent && "hook/subagent",
      ]
        .filter(Boolean)
        .join(", ") || "none"
    }\n- new files: ${(signals.newFiles || []).join(", ") || "none"}\n\nGIT DIFF:\n${signals.gitDiff || "(none)"}`;

    const resp = await client.messages.create({
      model: JUDGE_MODEL,
      max_tokens: 2048,
      temperature: 0,
      system: JUDGE_SYSTEM,
      tools: [SCORECARD_TOOL as any],
      tool_choice: { type: "tool", name: "submit_scorecard" },
      messages: [
        {
          role: "user",
          content: `PROBLEM: ${problem.title}\n\nFULL TRANSCRIPT:\n${fullText}${artifactBlock}\n\nScore the engineer's practice session now.`,
        },
      ],
    });
    const toolUse = resp.content.find((b: any) => b.type === "tool_use") as any;
    if (!toolUse) throw new Error("no tool_use");
    const raw = toolUse.input;
    const dimensions: DimensionScore[] = raw.dimensions.map((d: any) => {
      const verified =
        d.evidenceQuote && (fullText.includes(d.evidenceQuote) || (signals.gitDiff || "").includes(d.evidenceQuote));
      return {
        key: d.key,
        name: d.name || rubricByKey[d.key]?.name || d.key,
        score: Math.max(1, Math.min(5, Math.round(d.score))),
        max: 5,
        evidenceQuote: verified ? d.evidenceQuote : "",
        note: verified ? undefined : "(judge couldn't verify this quote, so it was dropped)",
      };
    });
    const level = computeLevel(dimensions, !!signals.testsPassed);
    const sc: Scorecard = {
      level,
      levelLabel: levelLabel(level),
      dimensions,
      integrityFlag: raw.integrityFlag,
      rationale: raw.rationale,
      tips: raw.tips || [],
      artifact,
    };
    return NextResponse.json({
      scorecard: sc,
      level,
      overall: weightedScore(sc),
      transcript,
      signals,
      mode: "live",
      source: "live-session",
    });
  } catch {
    const sc = mockJudge(problem, transcript, signals);
    if (artifact) sc.artifact = artifact;
    return NextResponse.json({
      scorecard: sc,
      level: sc.level,
      overall: weightedScore(sc),
      transcript,
      signals,
      mode: "mock-fallback",
      source: "live-session",
    });
  }
}
