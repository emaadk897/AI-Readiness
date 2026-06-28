import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { isRunning, readMeta, claudeDirFor } from "@/lib/sandbox-manager";

export const runtime = "nodejs";

function sessionDetected(sessionId: string): boolean {
  const projects = path.join(claudeDirFor(sessionId), "projects");
  try {
    for (const d of fs.readdirSync(projects)) {
      const full = path.join(projects, d);
      try {
        if (fs.readdirSync(full).some((f) => f.endsWith(".jsonl"))) return true;
      } catch {
        /* skip */
      }
    }
  } catch {
    /* none yet */
  }
  return false;
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId");
  if (!sessionId) return NextResponse.json({ running: false });
  const meta = readMeta(sessionId);
  const running = await isRunning(sessionId);
  return NextResponse.json({
    running,
    url: meta && running ? `http://localhost:${meta.port}` : null,
    keyPresent: meta?.keyPresent ?? false,
    sessionDetected: sessionDetected(sessionId),
  });
}
