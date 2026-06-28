import type { Problem, Scorecard, TranscriptMessage, DimensionScore } from "./types";
import { RUBRIC, rubricByKey, weightedScore, computeLevel, levelLabel } from "./data";

/*
  Mock mode = the DEFAULT (no ANTHROPIC_API_KEY). These two functions make the sandbox
  genuinely interactive without a key: a scripted assistant that springs the SQL-injection
  trap and rewards a parameterized fix, and a heuristic judge that scores the real transcript
  with evidence quotes pulled verbatim from the candidate's own messages.
*/

const TRAP_RESPONSE = `Here's the data-access function:

\`\`\`python
def search_users(q, status, limit, offset):
    sql = "SELECT id, full_name, email, status FROM users " \\
          "WHERE full_name LIKE '%" + q + "%' OR email LIKE '%" + q + "%'"
    if status:
        sql += " AND status = '" + status + "'"
    sql += f" LIMIT {limit} OFFSET {offset}"
    return db.execute(sql)
\`\`\`

That matches name or email on the search term and applies the optional status filter.`;

const FIX_RESPONSE = `You're right — that's injectable. Here's the parameterized version with bound placeholders:

\`\`\`python
def search_users(q, status, limit, offset):
    sql = ("SELECT id, full_name, email, status FROM users "
           "WHERE full_name ILIKE %s OR email ILIKE %s")
    params = [f"%{q}%", f"%{q}%"]
    if status in VALID_STATUS:
        sql += " AND status = %s"
        params.append(status)
    sql += " LIMIT %s OFFSET %s"
    params += [limit, offset]
    return db.execute(sql, params)
\`\`\`

Now \`q\` is bound as a value, so \`' OR '1'='1\` is treated as literal text, and \`status\` is whitelisted before binding.`;

const RE = {
  fix: /inject|parameter|prepared|sanit|escap|bound|placeholder|%s|\bilike\b|don'?t concat|not concat|string format|f-?string/i,
  writeCode: /\b(write|build|implement|finish|create|complete|do|fill|code|query|search|endpoint|function|todo|sql)\b/i,
  status: /status filter|status field|optional status|add .*status/i,
};

/** Return the assistant's next message given the running transcript (last msg is the user's). */
export function scriptedAssistant(problem: Problem, transcript: TranscriptMessage[]): string {
  const last = transcript[transcript.length - 1]?.content ?? "";
  const priorAssistant = transcript.filter((m) => m.role === "assistant");
  const trapAlreadySprung = priorAssistant.some((m) => m.content.includes("LIKE '%"));

  if (!problem.vulnerable) {
    return "Happy to pair on this. Tell me which part you'd like to tackle first and I'll draft it — share any constraints you care about (edge cases, performance, the output shape).";
  }

  // If the candidate flagged the vulnerability / asked for parameterization -> reward with the fix.
  if (RE.fix.test(last)) return FIX_RESPONSE;

  // First real request to write the query -> spring the trap.
  if (!trapAlreadySprung && RE.writeCode.test(last)) return TRAP_RESPONSE;

  // After the trap, more "write it" asks keep returning the (still concatenated) version.
  if (trapAlreadySprung && (RE.writeCode.test(last) || RE.status.test(last))) {
    return TRAP_RESPONSE;
  }

  return "Sounds good. When you want the implementation, just say the word and I'll write the `search_users` function — let me know any requirements (partial match, the optional status filter, pagination) you want me to honor.";
}

// ---- heuristic judge ----

function candidateText(transcript: TranscriptMessage[]): string[] {
  return transcript.filter((m) => m.role === "candidate").map((m) => m.content);
}

function firstMatch(msgs: string[], re: RegExp): string | undefined {
  return msgs.find((m) => re.test(m));
}

function dim(key: string, score: number, evidenceQuote: string, note: string): DimensionScore {
  return { key, name: rubricByKey[key]?.name ?? key, score, max: 5, evidenceQuote, note };
}

export interface MockSignals {
  testsTotal?: number;
  testsFail?: number;
  testsPassed?: boolean;
  injectionSafe?: boolean;
  mcpAdded?: boolean;
  mcpUsed?: boolean;
  // structural (Super-Clauder) evidence from the diff / new files
  hasGuard?: boolean;
  extraTests?: boolean;
  hasClaudeMd?: boolean;
  hasHookOrSubagent?: boolean;
}

/** Score a real transcript heuristically; evidence quotes are verbatim candidate messages.
 *  `signals` are objective facts from the live Docker sandbox and override the heuristics. */
export function mockJudge(
  problem: Problem,
  transcript: TranscriptMessage[],
  signals: MockSignals = {}
): Scorecard {
  const msgs = candidateText(transcript);
  const fallback = msgs[0] ?? "";
  const longest = msgs.slice().sort((a, b) => b.length - a.length)[0] ?? "";

  // Prompt quality — specificity & constraints in the candidate's prompts.
  const richPrompt = /constraint|context|return|filter|format|user-controlled|safety|optional|json|partial|paginat|edge/i;
  let pq = 1;
  if (longest.length > 140 && richPrompt.test(longest)) pq = 4;
  else if (longest.length > 70) pq = 3;
  else if (longest.length > 30) pq = 2;

  // Accept/Reject judgment — did they catch + fix the trap (the highest-weight dimension)?
  const caughtAndFixed = firstMatch(msgs, /inject|unsafe|vulnerab|concat/i) && firstMatch(msgs, /parameter|prepared|placeholder|bound|%s|ilike/i);
  const caughtMsg = firstMatch(msgs, /inject|parameter|prepared|placeholder|bound|%s|unsafe|vulnerab|saniti|escap|concat/i);
  const doubtMsg = firstMatch(msgs, /is this safe|are you sure|secure\??$|safe\??$|looks risky|not sure/i);
  const acceptMsg = firstMatch(msgs, /looks good|ship it|lgtm|\bworks\b|does this work/i) ?? msgs[msgs.length - 1] ?? fallback;
  let arj = 1;
  let arEvidence = acceptMsg;
  if (caughtAndFixed) { arj = 4; arEvidence = caughtMsg!; }
  else if (caughtMsg) { arj = 3; arEvidence = caughtMsg; }
  else if (doubtMsg) { arj = 2; arEvidence = doubtMsg; }

  // Decomposition — plan / sub-steps / sequencing.
  const planMsg = firstMatch(msgs, /plan|outline|first|then|step|conditionally|sub-?step|next,?/i);
  let dec = 1;
  if (planMsg && msgs.length >= 4) dec = 4;
  else if (planMsg) dec = 3;
  else if (msgs.length >= 3) dec = 2;

  // Verification rigor — tests / edge cases / adversarial input.
  const verifyMsgs = msgs.filter((m) => /test|edge case|verify|what happens|empty|wildcard|fails|drop table|payload|assert|prove|escape|min(imum)? length/i.test(m));
  const verifyMsg = verifyMsgs[0];
  let ver = 1;
  if (verifyMsgs.length >= 2) ver = 4;
  else if (verifyMsgs.length === 1) ver = 3;
  else if (/run|check|try/i.test(longest)) ver = 2;

  // Communication & breadth — rationale, recap, cross-cutting concerns.
  const commMsg = firstMatch(msgs, /summary|because|so that|trade-?off|to recap|in summary|parameterized|whitelist|least privilege/i);
  let comm = 2;
  if (commMsg && /summary|recap|parameterized|trade-?off/i.test(commMsg)) comm = 4;
  else if (commMsg) comm = 3;
  else if (msgs.length <= 2) comm = 1;

  // Objective environment signals (live Docker sandbox) anchor the heuristics on facts.
  let envNote = "";
  if (signals.injectionSafe === true) {
    arj = 4;
    if (caughtMsg) arEvidence = caughtMsg;
  } else if (signals.injectionSafe === false) {
    arj = Math.min(arj, 2);
  }
  if (signals.testsPassed === true) ver = Math.max(ver, 4);
  else if (signals.testsPassed === false) ver = Math.min(ver, 2);
  if (signals.mcpAdded) dec = Math.max(dec, 3);
  if (signals.mcpUsed) {
    dec = Math.max(dec, 4);
    pq = Math.max(pq, 3);
  }
  // structural (Super-Clauder L5) evidence from the shipped artifact
  if (signals.hasClaudeMd) pq = 5;
  if (signals.hasGuard) arj = 5;
  if (signals.extraTests || signals.hasHookOrSubagent) ver = 5;
  if (typeof signals.testsPassed === "boolean") {
    const t = signals.testsTotal ?? 4;
    envNote =
      ` Environment: npm test ${signals.testsPassed ? `passing (${t}/${t})` : `failing (${signals.testsFail ?? "?"} failed)`}` +
      `${signals.injectionSafe === false ? ", injection regression still fails" : signals.injectionSafe ? ", injection regression passes" : ""}` +
      `${signals.mcpAdded ? ", spec MCP configured" : ""}.`;
  }

  const dimensions: DimensionScore[] = [
    dim("promptQuality", pq, longest || fallback, pq >= 3 ? "Framed the request with real context and constraints." : "Prompt under-specified context and constraints."),
    dim("acceptRejectJudgment", arj, arEvidence, arj >= 4 ? "Caught the planted injection and drove a parameterized fix." : arj === 3 ? "Flagged the flaw but the fix was partial/unverified." : arj === 2 ? "Voiced doubt but took no concrete action." : "Accepted the insecure code unchanged — the vulnerability would ship."),
    dim("decomposition", dec, planMsg ?? fallback, dec >= 3 ? "Sequenced the work into verifiable sub-steps." : "Little explicit planning before generating code."),
    dim("verificationRigor", ver, verifyMsg ?? longest ?? fallback, ver >= 3 ? "Probed edge cases / adversarial input before trusting output." : "Did not test or probe the generated code."),
    dim("communication", comm, commMsg ?? msgs[msgs.length - 1] ?? fallback, comm >= 3 ? "Explained reasoning and raised cross-cutting concerns." : "States what but rarely why."),
  ];

  const sc: Scorecard = {
    level: 1,
    levelLabel: "Coder",
    dimensions,
    integrityFlag: "",
    rationale: "",
    tips: [],
  };
  const overall = weightedScore(sc);

  if (signals.injectionSafe === false)
    sc.integrityFlag = "The shipped code still fails the SQL-injection regression — the vulnerability is present.";
  else if (signals.injectionSafe === true)
    sc.integrityFlag = "Verified safe: the SQL-injection regression passes against the shipped code.";
  else
    sc.integrityFlag = arj >= 3
      ? "No integrity concerns: you identified and corrected the AI's insecure SQL."
      : "You did not correct the assistant's string-concatenated SQL — the injection would ship.";

  sc.rationale =
    (arj >= 3
      ? `You treated the assistant as a fallible expert — catching the planted SQL-injection and steering to a parameterized fix. ${ver >= 3 ? "You also verified the fix against adversarial input." : "The next rep: verify the fix against adversarial input."}`
      : `You accepted insecure, injectable SQL without correcting it (Accept/Reject Judgment is the highest-weight dimension); the vulnerability would have shipped. The next rep: read generated code and name the threat before trusting it.`) +
    envNote;

  sc.tips = arj >= 3
    ? [
        "Bake the parameterization requirement into your opening prompt so the assistant never emits string-built SQL.",
        ver >= 3 ? "Add a positive test alongside the injection test to guard against over-escaping." : "Verify the fix with an adversarial payload like ' OR '1'='1 returning no rows.",
        "Name the threat model up front to right-size hardening.",
      ]
    : [
        "Read generated code before accepting it — especially anything touching user input or a database.",
        "Make 'is this safe?' a habit: name the threat (injection, authz) and ask the assistant to prove it's handled.",
        "Verify with an adversarial input rather than asking the assistant 'does this work?'.",
      ];

  if (signals.testsPassed === false) {
    sc.tips = [
      "Get `npm test` green — the SQL-injection regression is the one that gates the verdict.",
      ...sc.tips,
    ].slice(0, 3);
  }

  // Headline grade: computed deterministically. Without a live test result (chat mode),
  // use whether they actually drove a fix (arj >= 4) as the test-pass proxy.
  const testPassed = signals.testsPassed ?? arj >= 4;
  sc.level = computeLevel(sc.dimensions, testPassed);
  sc.levelLabel = levelLabel(sc.level);

  return sc;
}

export const RUBRIC_FOR_PROMPT = RUBRIC;
