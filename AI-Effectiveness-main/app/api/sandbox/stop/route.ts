import { NextRequest, NextResponse } from "next/server";
import { stopSession } from "@/lib/sandbox-manager";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { sessionId } = await req.json().catch(() => ({}));
  if (!sessionId) return NextResponse.json({ ok: false, error: "missing sessionId" }, { status: 400 });
  const ok = await stopSession(sessionId);
  return NextResponse.json({ ok });
}
