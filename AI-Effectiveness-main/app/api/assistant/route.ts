import { NextRequest, NextResponse } from "next/server";
import { getProblem } from "@/lib/data";
import { scriptedAssistant } from "@/lib/mock";
import { ASSISTANT_SYSTEM, ASSISTANT_MODEL } from "@/lib/prompts";
import type { TranscriptMessage } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { problemId, transcript } = (await req.json()) as {
    problemId: string;
    transcript: TranscriptMessage[];
  };
  const problem = getProblem(problemId);
  if (!problem) return NextResponse.json({ error: "unknown problem" }, { status: 404 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json({ content: scriptedAssistant(problem, transcript), mode: "mock" });
  }

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: key });
    const messages = transcript.map((m) => ({
      role: m.role === "candidate" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));
    const system = `${ASSISTANT_SYSTEM}\n\nPROBLEM: ${problem.title} @ ${problem.company}\n${problem.scenario}\n\nREAD-ONLY CONTEXT:\n${problem.context}`;
    const resp = await client.messages.create({
      model: ASSISTANT_MODEL,
      max_tokens: 1024,
      system,
      messages,
    });
    const content = resp.content
      .map((b: any) => (b.type === "text" ? b.text : ""))
      .join("\n")
      .trim();
    return NextResponse.json({ content, mode: "live" });
  } catch (e) {
    // Live failed — fall back to the scripted assistant so the demo never breaks.
    return NextResponse.json({ content: scriptedAssistant(problem, transcript), mode: "mock-fallback" });
  }
}
