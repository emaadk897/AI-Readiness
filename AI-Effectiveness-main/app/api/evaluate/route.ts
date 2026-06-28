import { NextRequest, NextResponse } from "next/server";
import { getProblem, rubricByKey, weightedScore, computeLevel, levelLabel } from "@/lib/data";
import { mockJudge } from "@/lib/mock";
import { JUDGE_SYSTEM, JUDGE_MODEL, SCORECARD_TOOL } from "@/lib/prompts";
import type { TranscriptMessage, Scorecard, DimensionScore } from "@/lib/types";

export const runtime = "nodejs";

function transcriptText(transcript: TranscriptMessage[]): string {
  return transcript.map((m) => `[${m.ts}] ${m.role}: ${m.content}`).join("\n");
}

export async function POST(req: NextRequest) {
  const { problemId, transcript } = (await req.json()) as {
    problemId: string;
    transcript: TranscriptMessage[];
  };
  const problem = getProblem(problemId);
  if (!problem) return NextResponse.json({ error: "unknown problem" }, { status: 404 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    const sc = mockJudge(problem, transcript);
    return NextResponse.json({ scorecard: sc, overall: weightedScore(sc), mode: "mock" });
  }

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: key });
    const fullText = transcriptText(transcript);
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
          content: `PROBLEM: ${problem.title}\n\nNOTE: this is the chat-only sandbox (no shipped artifact). Score from the transcript; the highest tiers (L5 / Super-Clauder) require structural evidence you cannot see here, so cap at 4 unless the transcript clearly shows it.\n\nFULL TRANSCRIPT:\n${fullText}\n\nScore the engineer's practice session now.`,
        },
      ],
    });
    const toolUse = resp.content.find((b: any) => b.type === "tool_use") as any;
    if (!toolUse) throw new Error("no tool_use");
    const raw = toolUse.input as {
      dimensions: Array<{ key: string; name?: string; score: number; evidenceQuote: string }>;
      integrityFlag: string;
      rationale: string;
      tips: string[];
    };

    // Validate every evidence quote is a verbatim substring; downgrade unverifiable ones.
    const dimensions: DimensionScore[] = raw.dimensions.map((d) => {
      const verified = d.evidenceQuote && fullText.includes(d.evidenceQuote);
      return {
        key: d.key,
        name: d.name || rubricByKey[d.key]?.name || d.key,
        score: Math.max(1, Math.min(5, Math.round(d.score))),
        max: 5,
        evidenceQuote: verified ? d.evidenceQuote : "",
        note: verified ? undefined : "(judge couldn't verify this quote, so it was dropped)",
      };
    });
    const ar = dimensions.find((d) => d.key === "acceptRejectJudgment")?.score ?? 0;
    const level = computeLevel(dimensions, ar >= 4); // chat proxy: a driven fix == "passing"
    const sc: Scorecard = {
      level,
      levelLabel: levelLabel(level),
      dimensions,
      integrityFlag: raw.integrityFlag,
      rationale: raw.rationale,
      tips: raw.tips || [],
    };
    return NextResponse.json({ scorecard: sc, overall: weightedScore(sc), level, mode: "live" });
  } catch (e) {
    const sc = mockJudge(problem, transcript);
    return NextResponse.json({ scorecard: sc, overall: weightedScore(sc), mode: "mock-fallback" });
  }
}
