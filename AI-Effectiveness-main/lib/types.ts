// Core domain types for Crucible. Shapes mirror the build spec so that both the
// (mock or live) Claude judge and the seed content speak the same language.

export type Difficulty = "Junior" | "Mid" | "Senior" | "Staff";

/** The headline mastery level: 1 = Coder, 10 = Clauder, 100 = Super-Clauder. */
export type Grade = 1 | 10 | 100;

/** Objective signals read from the shipped artifact in the live sandbox (the keystone). */
export interface ArtifactSignals {
  testsTotal?: number;
  testsFail?: number;
  testsPassed?: boolean;
  injectionSafe?: boolean;
  mcpAdded?: boolean;
  mcpUsed?: boolean;
  /** Structural (Super-Clauder) evidence detected in the diff / new files. */
  hasGuard?: boolean; // a guard in db.js (or elsewhere) rejecting raw interpolation
  extraTests?: boolean; // regression tests beyond the seeded suite
  hasClaudeMd?: boolean; // a CLAUDE.md / standing-constraint file
  hasHookOrSubagent?: boolean; // .claude hooks or review subagent
  gitDiff?: string;
  newFiles?: string[];
}

/** A company-aligned, AI-era practice problem shown in the library and the sandbox. */
export interface Problem {
  id: string;
  title: string;
  company: string;
  difficulty: Difficulty;
  domain: string;
  /** 2-3 rubric competencies this problem most probes (shown as chips). */
  competencies: string[];
  skills: string[];
  estMinutes: number;
  summary: string;
  /** Full problem statement (markdown) shown to the practitioner. */
  scenario: string;
  /** A concrete, read-only artifact the practitioner works from: code / log / schema. */
  context: string;
  /** True for the flagship problem whose context contains the planted SQL-injection trap. */
  vulnerable: boolean;
  /** True for the one clickable demo problem; others render as "coming soon". */
  live: boolean;
  /** The mastery tier this problem is calibrated to train: 1 Coder / 10 Clauder / 100 Super-Clauder. */
  targetTier: Grade;
  /** Provenance — the (fictional, public) repo the bank was synthesized from. */
  sourceRepo: string;
  /** Sanitized area of the source repo (no verbatim source copied). */
  derivedFrom: string;
  /** True when it has a wired sandbox + self-grader; false = honest catalog `preview` entry. */
  playable: boolean;
  /** Hidden from the practitioner; the gold standard the coach scores against. */
  idealApproach: string;
}

export interface RubricLevel {
  score: number;
  label: string;
  descriptor: string;
}

/** A single competency the judge scores. `key` is the stable id used across code + scores. */
export interface RubricDimension {
  key: string;
  name: string;
  description: string;
  weight: number;
  levels: RubricLevel[];
}

// Internal transcript-role label (legacy key; never user-facing). 'candidate' = the practitioner's turn.
export type Role = "candidate" | "assistant";

export interface TranscriptMessage {
  role: Role;
  /** mm:ss timestamp — the forensic "every moment is logged" motif. */
  ts: string;
  content: string;
}

/** The judge's score for one rubric dimension. evidenceQuote MUST be a verbatim substring of the transcript. */
export interface DimensionScore {
  key: string;
  name: string;
  score: number; // 1-4
  max: number; // 4
  evidenceQuote: string;
  note?: string;
}

export interface Scorecard {
  /** Headline mastery level, computed deterministically from dimensions + the test result. */
  level: Grade;
  levelLabel: string; // "Coder" | "Clauder" | "Super-Clauder"
  dimensions: DimensionScore[];
  integrityFlag: string;
  rationale: string;
  tips: string[]; // "your next rep" — how to climb a tier
  /** Artifact evidence surfaced next to the chat receipts (live sandbox only). */
  artifact?: {
    testSummary?: string;
    injectionSafe?: boolean;
    gitDiff?: string;
    newFiles?: string[];
    structural?: string[];
  };
}

/** A complete practice session: transcript + judged scorecard. */
export interface DemoSession {
  id: string;
  problemId: string;
  candidateName: string;
  persona: "strong" | "weak";
  transcript: TranscriptMessage[];
  scorecard: Scorecard;
}

export interface DesignTokens {
  productName: string;
  tagline: string;
  vibe: string;
  motifs: string[];
}
