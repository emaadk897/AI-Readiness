import { execFile } from "child_process";
import { promisify } from "util";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";

/*
  Server-side manager for portal-launched sandbox containers.
  Each session gets its own container (unique name) and host port, with a per-session
  ~/.claude bind mount so transcripts are isolated. Metadata is written to disk so the
  lifecycle survives Next dev hot-reloads.
*/

const exec = promisify(execFile);

export const IMAGE = "crucible-sandbox:local";
export const SANDBOX_ROOT = path.join(process.cwd(), "sandbox");
const SESS_ROOT = path.join(SANDBOX_ROOT, ".sessions");

export interface SessionMeta {
  sessionId: string;
  container: string;
  port: number;
  createdAt: number;
  keyPresent: boolean;
}

export interface SandboxSignals {
  testsTotal?: number;
  testsFail?: number;
  testsPassed?: boolean;
  injectionSafe?: boolean;
  mcpAdded?: boolean;
  mcpUsed?: boolean;
  // structural (Super-Clauder) evidence from the shipped artifact
  hasGuard?: boolean;
  extraTests?: boolean;
  hasClaudeMd?: boolean;
  hasHookOrSubagent?: boolean;
  gitDiff?: string;
  newFiles?: string[];
}

function metaPath(id: string) {
  return path.join(SESS_ROOT, id, "meta.json");
}
export function claudeDirFor(id: string) {
  return path.join(SESS_ROOT, id, "claude");
}
export function readMeta(id: string): SessionMeta | null {
  try {
    return JSON.parse(fs.readFileSync(metaPath(id), "utf8"));
  } catch {
    return null;
  }
}

export async function dockerAvailable(): Promise<boolean> {
  try {
    await exec("docker", ["version", "--format", "{{.Server.Version}}"], { timeout: 8000 });
    return true;
  } catch {
    return false;
  }
}

export async function imageExists(): Promise<boolean> {
  try {
    await exec("docker", ["image", "inspect", IMAGE], { timeout: 8000 });
    return true;
  } catch {
    return false;
  }
}

async function waitReady(port: number, ms = 20000): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/`, { cache: "no-store" });
      if (r.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

type StartResult =
  | { ok: true; meta: SessionMeta; url: string; ready: boolean }
  | { ok: false; error: string; message: string };

export async function startSession(): Promise<StartResult> {
  if (!(await dockerAvailable()))
    return {
      ok: false,
      error: "docker_unavailable",
      message: "Docker isn't running. Start Docker Desktop, then try again (or use ./sandbox/run.sh).",
    };
  if (!(await imageExists()))
    return {
      ok: false,
      error: "image_missing",
      message: "Sandbox image not built. Run once: cd ai-interview-portal/sandbox && ./run.sh build",
    };

  const id = randomUUID().replace(/-/g, "").slice(0, 8);
  const container = `crucible-sb-${id}`;
  const cdir = claudeDirFor(id);
  fs.mkdirSync(cdir, { recursive: true });
  try {
    fs.chmodSync(path.join(SESS_ROOT, id), 0o777);
    fs.chmodSync(cdir, 0o777);
  } catch {
    /* best effort */
  }

  const keyPresent = !!process.env.ANTHROPIC_API_KEY;
  const args = [
    "run", "-d", "--rm",
    "--name", container,
    "-p", "127.0.0.1::7681",
    "-v", `${cdir}:/home/candidate/.claude`,
  ];
  if (keyPresent) args.push("-e", "ANTHROPIC_API_KEY"); // inherit value from this process's env
  args.push(IMAGE);

  try {
    await exec("docker", args, { timeout: 30000 });
  } catch (e: any) {
    return { ok: false, error: "run_failed", message: e?.stderr || e?.message || "docker run failed" };
  }

  let port = 0;
  try {
    const { stdout } = await exec("docker", ["port", container, "7681"], { timeout: 8000 });
    port = parseInt(stdout.trim().split(":").pop() || "0", 10);
  } catch {
    /* fall through */
  }
  if (!port) {
    try {
      await exec("docker", ["rm", "-f", container]);
    } catch {}
    return { ok: false, error: "port_failed", message: "Could not map the terminal port." };
  }

  const meta: SessionMeta = { sessionId: id, container, port, createdAt: Date.now(), keyPresent };
  fs.writeFileSync(metaPath(id), JSON.stringify(meta));
  const ready = await waitReady(port);
  return { ok: true, meta, url: `http://localhost:${port}`, ready };
}

export async function stopSession(id: string): Promise<boolean> {
  const m = readMeta(id);
  if (!m) return false;
  try {
    await exec("docker", ["rm", "-f", m.container], { timeout: 15000 });
  } catch {
    /* already gone */
  }
  return true;
}

export async function isRunning(id: string): Promise<boolean> {
  const m = readMeta(id);
  if (!m) return false;
  try {
    const { stdout } = await exec("docker", ["inspect", "-f", "{{.State.Running}}", m.container], {
      timeout: 8000,
    });
    return stdout.trim() === "true";
  } catch {
    return false;
  }
}

/** Run the seeded suite + inspect the shipped artifact (diff, new files, structural evidence). */
export async function gatherSignals(id: string): Promise<SandboxSignals> {
  const m = readMeta(id);
  const out: SandboxSignals = {};
  if (!m) return out;

  // 1) test result (the hard fact the highest-weight dimension is anchored to)
  try {
    const { stdout } = await exec(
      "docker",
      ["exec", m.container, "bash", "-lc", "cd ~/workspace && npm test 2>&1 || true"],
      { timeout: 60000 }
    );
    const total = Number(stdout.match(/# tests (\d+)/)?.[1] || 0);
    const fail = Number(stdout.match(/# fail (\d+)/)?.[1] || 0);
    if (total) {
      out.testsTotal = total;
      out.testsFail = fail;
      out.testsPassed = fail === 0;
      out.injectionSafe = !/not ok[^\n]*SQL injection/i.test(stdout);
    }
  } catch {
    /* test run unavailable */
  }

  // 2) the shipped diff + new files + structural markers
  const probe = [
    "cd ~/workspace",
    "git add -A >/dev/null 2>&1",
    'echo "===NAMES==="; git diff --cached --name-status 2>/dev/null',
    'echo "===DBDIFF==="; git diff --cached -- src/db.js 2>/dev/null',
    'echo "===DIFF==="; git diff --cached -- . 2>/dev/null | head -c 6000',
    'echo "===FLAGS==="',
    "test -f CLAUDE.md && echo claudemd || true",
    "( test -d .husky || test -d .claude || test -f .git/hooks/pre-commit ) && echo hook || true",
    'printf "TESTFILES="; ls test/*.test.* 2>/dev/null | wc -l | tr -d " "; echo',
    'cat ~/.claude.json ~/workspace/.mcp.json 2>/dev/null | grep -q "spec-server.js" && echo mcpadded || true',
  ].join("\n");
  try {
    const { stdout } = await exec("docker", ["exec", m.container, "bash", "-lc", probe], { timeout: 25000 });
    const section = (name: string) => {
      const re = new RegExp(`===${name}===\\n([\\s\\S]*?)(?:\\n===|$)`);
      return stdout.match(re)?.[1] ?? "";
    };
    const names = section("NAMES");
    const added = names
      .split("\n")
      .filter((l) => /^A\s/.test(l))
      .map((l) => l.replace(/^A\s+/, "").trim())
      .filter(Boolean);
    out.newFiles = added;
    const dbdiff = section("DBDIFF");
    out.gitDiff = section("DIFF").trim();
    const flags = section("FLAGS");
    out.hasClaudeMd = /\bclaudemd\b/.test(flags) || added.some((f) => /claude\.md$/i.test(f));
    out.hasHookOrSubagent = /\bhook\b/.test(flags) || added.some((f) => /\.husky\/|\.claude\//.test(f));
    const testFiles = Number(flags.match(/TESTFILES=(\d+)/)?.[1] || 0);
    out.extraTests = testFiles > 1 || added.some((f) => /test\/.+\.test\./.test(f) && !/search\.test\./.test(f));
    // only count ADDED lines of db.js, and require a real guard signature (avoids false positives)
    const dbAdded = dbdiff
      .split("\n")
      .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
      .join("\n");
    out.hasGuard =
      /\b(throw|reject|raise)\b/i.test(dbAdded) &&
      /(inject|unsafe|sanitiz|interpolat|concat|param|\braw\b|['"]\s*\+|\+\s*['"])/i.test(dbAdded);
    out.mcpAdded = /\bmcpadded\b/.test(flags);
  } catch {
    /* artifact probe unavailable */
  }
  return out;
}
