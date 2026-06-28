// Per-problem attempt history (localStorage) so a practitioner can watch themselves climb
// Coder → Clauder → Super-Clauder across reps. SSR-safe (guards `window`).

export interface AttemptRecord {
  problemId: string;
  problemTitle: string;
  level: number; // 1 | 10 | 100
  levelLabel: string;
  overall: number; // 0-100 supporting competency
  dims: { key: string; score: number; max: number }[];
  mode?: string;
  ts: number; // epoch ms
}

const KEY = "crucible:attempts";

function readAll(): Record<string, AttemptRecord[]> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

/** All prior attempts for a problem, oldest → newest. */
export function getAttempts(problemId: string): AttemptRecord[] {
  return readAll()[problemId] || [];
}

/** Append an attempt; returns the full history for that problem (incl. the new one). */
export function recordAttempt(r: Omit<AttemptRecord, "ts">): AttemptRecord[] {
  if (typeof window === "undefined") return [];
  const all = readAll();
  const list = all[r.problemId] || [];
  list.push({ ...r, ts: Date.now() });
  all[r.problemId] = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* quota / disabled — non-fatal */
  }
  return list;
}
