import { NextResponse } from "next/server";
import { startSession } from "@/lib/sandbox-manager";

export const runtime = "nodejs";

export async function POST() {
  const r = await startSession();
  if (!r.ok) return NextResponse.json(r, { status: 400 });
  return NextResponse.json({
    ok: true,
    sessionId: r.meta.sessionId,
    url: r.url,
    port: r.meta.port,
    ready: r.ready,
    keyPresent: r.meta.keyPresent,
  });
}
