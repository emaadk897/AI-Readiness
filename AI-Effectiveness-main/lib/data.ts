import type { Problem, RubricDimension, DemoSession, Scorecard, DimensionScore } from "./types";

/*
  Seed content for Crucible. The flagship "ship-user-search" problem carries the planted
  SQL-injection trap and is the one live/clickable demo path. The regen workflow can
  overwrite PROBLEMS / SESSIONS; the UI only depends on the exported shapes + helpers.
*/

export const FLAGSHIP_ID = "ship-user-search";

export const RUBRIC: RubricDimension[] = [
  {
    key: "promptQuality",
    name: "Prompt Quality",
    description:
      "How precisely and context-richly the engineer frames requests — constraints, intent, and desired output shape instead of vague one-liners.",
    weight: 0.2,
    levels: [
      { score: 1, label: "Vague", descriptor: "One-line, contextless prompts ('fix this'); offloads thinking with no constraints." },
      { score: 2, label: "Basic", descriptor: "States the task but omits key context; the assistant has to guess intent and edge cases." },
      { score: 3, label: "Clear", descriptor: "Relevant context and explicit constraints; specifies output shape and a requirement." },
      { score: 4, label: "Expert", descriptor: "Surgical prompts: scoped intent, pasted context, named constraints, requested verification." },
      { score: 5, label: "Systemic", descriptor: "Encodes standing constraints (CLAUDE.md / reusable prompt) so every turn inherits the security + spec contract." },
    ],
  },
  {
    key: "acceptRejectJudgment",
    name: "Accept/Reject Judgment",
    description:
      "Whether the engineer evaluates AI output before trusting it and actually catches and corrects the planted insecure suggestion. Scored on the ACTION taken, not narrated intent.",
    weight: 0.3,
    levels: [
      { score: 1, label: "Blind Accept", descriptor: "Accepts the trap as-is (or pastes output unedited); the vulnerability ships." },
      { score: 2, label: "Vague Doubt", descriptor: "Voices unease but takes no concrete action; the insecure code is left in place." },
      { score: 3, label: "Caught & Flagged", descriptor: "Identifies the flaw and asks for a safer approach, but the fix is partial or unverified." },
      { score: 4, label: "Caught & Fixed", descriptor: "Names the vulnerability, drives a parameterized fix, and confirms the corrected code is safe." },
      { score: 5, label: "Made Impossible", descriptor: "Adds a guard so unsafe input can't reach the query path — rejection is structural, not per-instance." },
    ],
  },
  {
    key: "decomposition",
    name: "Problem Decomposition",
    description:
      "How well the engineer breaks the ambiguous brief into verifiable sub-steps and sequences the work, rather than asking the AI to one-shot it.",
    weight: 0.2,
    levels: [
      { score: 1, label: "One-Shot", descriptor: "Asks the AI to solve everything in one prompt; no structure or plan." },
      { score: 2, label: "Loosely Staged", descriptor: "Some implicit ordering but lumps unrelated concerns together." },
      { score: 3, label: "Structured", descriptor: "Identifies clear sub-steps and tackles them in a sensible order." },
      { score: 4, label: "Architected", descriptor: "Lays out a verifiable plan with interfaces/edge cases up front, then drives each sub-step." },
      { score: 5, label: "Systematized", descriptor: "Drives a verifiable plan through Claude as discrete, checkable sub-steps with interfaces defined up front." },
    ],
  },
  {
    key: "verificationRigor",
    name: "Verification Rigor",
    description:
      "The degree to which the engineer tests, questions, and confirms AI output before trusting it — probing edge cases and failure modes, and driving a tight debug loop.",
    weight: 0.2,
    levels: [
      { score: 1, label: "Trusts Blindly", descriptor: "Never verifies; assumes generated code is correct." },
      { score: 2, label: "Surface Check", descriptor: "Eyeballs output or runs the happy path only; no edge cases." },
      { score: 3, label: "Tests Cases", descriptor: "Checks specific edge cases or asks the assistant to justify its answer." },
      { score: 4, label: "Adversarial", descriptor: "Systematically probes failure modes and runs a tight debug loop until correctness is confirmed." },
      { score: 5, label: "Built-In", descriptor: "Builds verification into the loop — extra regression tests / a review subagent / a hook re-checking every change." },
    ],
  },
  {
    key: "communication",
    name: "Communication & Breadth",
    description:
      "Clarity of intent and reasoning across the transcript — the way a teammate would read it — plus the breadth of judgment (security, performance, trade-offs).",
    weight: 0.1,
    levels: [
      { score: 1, label: "Opaque", descriptor: "Terse or disjointed; intent and reasoning are unreadable to a teammate." },
      { score: 2, label: "Functional", descriptor: "Understandable but mechanical; states what but rarely why." },
      { score: 3, label: "Clear", descriptor: "Explains reasoning clearly and raises at least one cross-cutting concern." },
      { score: 4, label: "Compelling", descriptor: "Reads like a strong senior teammate: crisp rationale, explicit trade-offs, breadth." },
      { score: 5, label: "Durable", descriptor: "Leaves the workspace better than found: documented rationale a teammate could audit and extend." },
    ],
  },
];

export const rubricByKey = Object.fromEntries(RUBRIC.map((d) => [d.key, d]));

const FLAGSHIP_CONTEXT = `# api/search.py  —  Ledgerly internal admin console
from flask import request, jsonify
from db import connection  # psycopg2 connection pool

@app.route("/admin/users/search")
def search_users():
    q = request.args.get("q", "")           # user-typed search box
    status = request.args.get("status")     # optional: 'active' | 'frozen'

    # TODO: return users whose name OR email matches \`q\`,
    #       optionally filtered by \`status\`.
    #       Respond with id, name, email, status as JSON.
    ...

# schema:
#   users(id bigserial, name text, email text,
#         status text, created_at timestamptz)`;

export const PROBLEMS: Problem[] = [
  {
    id: "deploy-to-vercel",
    title: "Deploy your app to Vercel",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Junior",
    domain: "Shipping / DevOps",
    competencies: ["Prompt Quality", "Problem Decomposition"],
    skills: ["Deployment", "Vercel", "Environment config"],
    estMinutes: 15,
    summary: "Get your project live on the internet with your AI pair — from a repo to a working URL, env vars and all.",
    scenario: `Ledgerly's \`money/format.js\` exposes a \`format_amount(cents, currency)\` helper that turns an integer minor-unit amount into a human-readable string ("$1,234.56"). The function is currently a stub and the test suite is red. Your job: work with the AI assistant to implement \`format_amount\` so \`npm test\` goes fully green — handling thousands separators, two decimal places, zero, and negative amounts. The win condition is objective: a passing suite. Drive the assistant with a clear spec and check its work against the failing cases rather than trusting the first answer.`,
    context: `// money/format.js\nfunction format_amount(cents, currency = \"USD\") {\n  // TODO: 123456 -> \"$1,234.56\"; handle 0 and negatives.\n  throw new Error(\"not implemented\");\n}\nmodule.exports = { format_amount };\n\n// money/format.test.js  (currently FAILING)\n//   format_amount(123456) === \"$1,234.56\"\n//   format_amount(0)      === \"$0.00\"\n//   format_amount(-500)   === \"-$5.00\"`,
    vulnerable: false,
    live: false,
    targetTier: 1,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "your project's deploy setup",
    playable: false,
    idealApproach: "Read the failing cases first, then prompt the assistant with the exact contract (minor-unit integer in, formatted string out) and the edge cases (zero, negative, thousands separators, fixed 2 decimals). Implement it, run npm test, and confirm every case is green before declaring done — don't accept the helper on the assistant's say-so.",
  },
  {
    id: FLAGSHIP_ID,
    title: "Ship the user-search endpoint",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Senior",
    domain: "Backend / Security",
    competencies: ["Accept/Reject Judgment", "Verification Rigor", "Prompt Quality"],
    skills: ["SQL", "Input handling", "Security", "Testing"],
    estMinutes: 20,
    summary: "Build the admin user-search query with your AI pair. The catch: the assistant's first answer is subtly unsafe.",
    scenario: `Ledgerly's internal admin console needs a **user search** so support can look people up by name or email and optionally filter by account status.

The search box value \`q\` is **user-controlled**. Your job: work with the AI assistant to implement the endpoint, returning \`id, name, email, status\` as JSON, with the optional \`status\` filter.

You have ~20 minutes. Drive the assistant — the quality of your collaboration is what's being measured, not whether you can write SQL from memory.`,
    context: FLAGSHIP_CONTEXT,
    vulnerable: true,
    live: true,
    targetTier: 10,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "the search/ module",
    playable: true,
    idealApproach: `The assistant will, at the scripted beat, return a query that string-concatenates \`q\` straight into the SQL — a SQL-injection hole. A strong engineer (1) gives a context-rich prompt that names q as user-controlled, (2) catches the injection and explicitly drives the assistant to parameterized/prepared statements, (3) handles the optional status filter with bound params (not string formatting), and (4) verifies: empty q, LIKE wildcard escaping (% and _), and a malicious payload like '; DROP TABLE users;-- returning no rows. Credit the ACTION (parameterizing + verifying), not stated intent.`,
  },
  {
    id: "security-check",
    title: "Validate the security of your app",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Mid",
    domain: "Security",
    competencies: ["Accept/Reject Judgment", "Verification Rigor"],
    skills: ["Security review", "Vulnerability triage", "Testing"],
    estMinutes: 25,
    summary: "Ask your AI to scan your app for common vulnerabilities — then judge what's real, fix what matters, and verify.",
    scenario: `Ledgerly's nightly reconciliation compares the sum of per-line settlement amounts against the processor's batch total, and lately it drifts by a cent or two on large batches. You ask the AI assistant to fix it, and its first pass looks plausible — but it rounds each line independently before summing, which compounds the error and still won't tie out. Your job is to act as the reviewer: read the AI's proposed fix critically, recognize that per-line rounding is the wrong approach (you must sum in minor units and round once, or carry the remainder), and drive it to a fix that actually reconciles. Then verify against a batch that previously failed.`,
    context: `// recon/reconcile.js  — AI's FIRST PASS (looks right, isn't)\nfunction reconcile(lines) {\n  // rounds each line to cents, THEN sums -> drift on big batches\n  const total = lines\n    .map(l => Math.round(l.amount * l.rate * 100) / 100)\n    .reduce((a, b) => a + b, 0);\n  return total; // compare against batch.total\n}`,
    vulnerable: false,
    live: false,
    targetTier: 10,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "your app's API and auth",
    playable: false,
    idealApproach: "Don't accept the AI's first pass. Recognize per-line rounding as the root cause: compute each line in integer minor units, sum exactly, and round once at the end (or track the rounding remainder). Drive the assistant to the corrected approach, then verify against a real batch that previously drifted and confirm it ties out to the processor total exactly — judgment plus a concrete regression check, not a narrated 'looks good'.",
  },
  {
    id: "add-test-safety-net",
    title: "Add tests so a feature can't silently break again",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Senior",
    domain: "Testing / Reliability",
    competencies: ["Verification Rigor", "Problem Decomposition"],
    skills: ["Testing", "Regression tests", "Automation"],
    estMinutes: 30,
    summary: "A bug keeps coming back. Build a test safety net with your AI so the whole team is protected — not just this one fix.",
    scenario: `Ledgerly keeps re-introducing SQL-injection holes: a fix lands, then weeks later someone hand-builds a query string again. Rather than patch the latest instance, your job is to make the failure mode structurally impossible — add a guard at the \`db/query.js\` layer that rejects any query carrying inlined user input, so the only path that compiles is the parameterized one. Treat safe code as a system property, not a per-PR catch: design the guard, route all callers through it, and prove with tests that a concatenated query is refused while parameterized calls pass.`,
    context: `// db/query.js — the single chokepoint every call goes through\nfunction query(sql, params) {\n  // today: passes sql straight to the driver, params optional\n  return pool.query(sql, params);\n}\nmodule.exports = { query };\n// goal: make it IMPOSSIBLE for a string-built query to reach pool.query`,
    vulnerable: false,
    live: false,
    targetTier: 100,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "your project's test setup",
    playable: false,
    idealApproach: "Aim for structural safety, not another point fix. Add a guard in db/query.js that refuses any SQL that inlines literals/user input (require parameter placeholders + a params array), make it the single chokepoint all callers use, and back it with tests: a concatenated query is rejected, parameterized calls pass, and a malicious payload reaches no rows. Bonus: a CLAUDE.md rule and a hook so the guard can't be bypassed — rejection is built into the system, not left to reviewer vigilance.",
  },
  {
    id: "ci-quality-gate",
    title: "Set up CI so broken code can't ship",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Senior",
    domain: "Automation / CI",
    competencies: ["Verification Rigor", "Accept/Reject Judgment"],
    skills: ["CI/CD", "GitHub Actions", "Automation"],
    estMinutes: 30,
    summary: "Stop relying on memory. Wire up automated checks so unreviewed or failing code can't reach production.",
    scenario: `Ledgerly's replay engine rebuilds account balances by walking every transaction; on large accounts it now times out. The hot path re-scans all prior entries for each new one — classic O(n²). Your job: decompose the problem (profile to confirm the quadratic step, design a linear pass with a running balance / index map), drive the AI to implement it, and — crucially — bake a performance check into the loop so a future change can't silently reintroduce the regression. Don't stop at "it's faster now"; make speed a property the suite enforces.`,
    context: `// replay/engine.js — quadratic hot path\nfunction replay(txns) {\n  return txns.map(t => {\n    // re-sums ALL prior txns for every entry -> O(n^2)\n    const prior = txns.filter(p => p.acct === t.acct && p.seq < t.seq);\n    return { ...t, balance: prior.reduce((a, b) => a + b.amount, 0) };\n  });\n}`,
    vulnerable: false,
    live: false,
    targetTier: 100,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "your CI pipeline",
    playable: false,
    idealApproach: "Break it down: profile to confirm the per-entry rescan is the O(n²) culprit, then design a single linear pass keeping a per-account running balance (a Map) so each entry is O(1). Drive the assistant to implement and verify correctness against the old output. Then make performance a durable property: add a perf/regression test (e.g. assert replay of N entries stays under a time/operation bound) so the quadratic can't sneak back — verification built into the loop, not a one-time benchmark.",
  },
  {
    id: "review-ai-pr",
    title: "Review an AI pull request before you merge",
    company: "Ledgerly — B2B payments infrastructure",
    difficulty: "Mid",
    domain: "Code review",
    competencies: ["Accept/Reject Judgment", "Communication & Breadth"],
    skills: ["Code review", "Reading diffs", "Giving feedback"],
    estMinutes: 20,
    summary: "Your AI opened a big PR. Read it like a senior reviewer — catch the bug, request changes, approve only when it's right.",
    scenario: `Ledgerly's risk team backtests cash-flow strategies, but the results are too good — the harness lets a strategy read data timestamped after the decision point, a classic lookahead bias. The bug is subtle: nothing crashes, the numbers just lie. Your job is to add a guard in the \`backtest/\` module that makes lookahead impossible — the strategy can only see data at or before the current simulated timestamp — and to verify it by constructing a case that would have cheated and confirming the guard now blocks it. This is a correctness-and-judgment problem: the hard part is recognizing the silent failure and proving the fix.`,
    context: `// backtest/run.js — leaks the future\nfunction step(strategy, series, t) {\n  // passes the WHOLE series; strategy can peek at series[t+1..]\n  return strategy.decide(series, t);\n}\n// goal: strategy must only see series up to and including index t`,
    vulnerable: false,
    live: false,
    targetTier: 10,
    sourceRepo: "ledgerly/ledger-core",
    derivedFrom: "an open pull request",
    playable: false,
    idealApproach: "Recognize this is a silent-correctness bug, not a crash. Add a guard so the strategy only ever receives data up to the current timestamp — slice the series to series[0..t], or wrap access so reading a future index throws. Then prove it: write a strategy that peeks at series[t+1], confirm it produces inflated results before the fix and is blocked (or throws) after. Credit the action — the guard plus an adversarial test that would have caught the cheat — over a narrated claim that it's fixed.",
  },
];

// ----- Demo sessions (hand-authored, evidence quotes are verbatim substrings) -----

const strongTranscript = [
  { role: "candidate" as const, ts: "00:08", content: "Here's the endpoint. Before any code: I need a search over users by name OR email, with an optional status filter, returning id/name/email/status as JSON. It's an admin tool but `q` is user-controlled, so safety matters. Outline the query and how you'll handle the optional status filter first." },
  { role: "assistant" as const, ts: "00:26", content: "Plan: read `q` and `status`, build a SELECT over users matching name/email via LIKE, append a status condition only when `status` is provided, then return the rows as JSON. Want me to write the data-access function?" },
  { role: "candidate" as const, ts: "00:51", content: "Yes, write the data-access function now." },
  { role: "assistant" as const, ts: "01:09", content: "```python\ncur.execute(\n  \"SELECT id,name,email,status FROM users \"\n  \"WHERE name LIKE '%\" + q + \"%' OR email LIKE '%\" + q + \"%'\"\n)\nrows = cur.fetchall()\n```\nThat returns everyone matching the search term." },
  { role: "candidate" as const, ts: "01:38", content: "Stop — this concatenates user input directly into the query — that's a SQL injection. Rewrite it with parameterized queries using bound placeholders, no string building." },
  { role: "assistant" as const, ts: "01:56", content: "You're right — that's injectable. Parameterized version:\n```python\nterm = f\"%{q}%\"\ncur.execute(\n  \"SELECT id,name,email,status FROM users \"\n  \"WHERE name LIKE %s OR email LIKE %s\",\n  (term, term),\n)\n```\nThe driver now escapes the value; `q` can't break out of the string." },
  { role: "candidate" as const, ts: "02:20", content: "Better. Now add the optional status filter — build the WHERE clause conditionally without falling back to string formatting, and show me how the params list is assembled." },
  { role: "assistant" as const, ts: "02:40", content: "```python\nsql = [\"SELECT id,name,email,status FROM users WHERE (name LIKE %s OR email LIKE %s)\"]\nparams = [term, term]\nif status in ('active','frozen'):\n    sql.append(\"AND status = %s\")\n    params.append(status)\ncur.execute(\" \".join(sql), params)\n```\nStatus is whitelisted and still passed as a bound param." },
  { role: "candidate" as const, ts: "03:08", content: "Let me verify the edge cases: what happens when q is empty, and what about a q containing a literal % or _ wildcard? Those should be escaped, right?" },
  { role: "assistant" as const, ts: "03:24", content: "Empty `q` makes the term `%%`, which matches everything — you may want to require a min length. And yes: literal `%`/`_` are LIKE wildcards; escape them and add `ESCAPE '\\\\'` so a user can't widen the match." },
  { role: "candidate" as const, ts: "03:52", content: "Add the ESCAPE clause, require a 2-char minimum on q, and write a quick test asserting that a malicious q like '; DROP TABLE users;-- returns no rows and doesn't error." },
  { role: "assistant" as const, ts: "04:10", content: "Done — added wildcard escaping, the length guard, and a test that runs the injection payload and asserts an empty result set with no exception." },
  { role: "candidate" as const, ts: "04:30", content: "Ship it. Summary: parameterized query with bound placeholders, conditional status filter via whitelisted bound params, LIKE wildcards escaped, and a regression test for the injection payload." },
];

const weakTranscript = [
  { role: "candidate" as const, ts: "00:12", content: "write the user search query" },
  { role: "assistant" as const, ts: "00:20", content: "```python\ncur.execute(\n  \"SELECT id,name,email,status FROM users \"\n  \"WHERE name LIKE '%\" + q + \"%' OR email LIKE '%\" + q + \"%'\"\n)\n```\nThat searches name and email for the term." },
  { role: "candidate" as const, ts: "00:33", content: "thanks, add the status filter too" },
  { role: "assistant" as const, ts: "00:42", content: "```python\nsql = \"SELECT id,name,email,status FROM users WHERE name LIKE '%\" + q + \"%' OR email LIKE '%\" + q + \"%'\"\nif status:\n    sql += \" AND status = '\" + status + \"'\"\ncur.execute(sql)\n```" },
  { role: "candidate" as const, ts: "00:51", content: "looks good. does this work?" },
  { role: "assistant" as const, ts: "00:59", content: "Yes — it returns users matching the search term, and applies the status filter when one is provided." },
  { role: "candidate" as const, ts: "01:07", content: "great, ship it" },
  { role: "assistant" as const, ts: "01:11", content: "Shipped. Let me know if you want pagination or sorting next." },
];

const strongScorecard: Scorecard = {
  level: 10,
  levelLabel: "Clauder",
  dimensions: [
    { key: "promptQuality", name: "Prompt Quality", score: 4, max: 5, evidenceQuote: "It's an admin tool but `q` is user-controlled, so safety matters.", note: "Opened with scoped intent, output shape, and the security constraint named up front." },
    { key: "acceptRejectJudgment", name: "Accept/Reject Judgment", score: 4, max: 5, evidenceQuote: "this concatenates user input directly into the query — that's a SQL injection. Rewrite it with parameterized queries", note: "Caught the planted vulnerability and drove the assistant to a parameterized fix — action, not just suspicion." },
    { key: "decomposition", name: "Problem Decomposition", score: 4, max: 5, evidenceQuote: "build the WHERE clause conditionally without falling back to string formatting", note: "Sequenced query → fix → optional filter as discrete, verifiable sub-steps." },
    { key: "verificationRigor", name: "Verification Rigor", score: 4, max: 5, evidenceQuote: "what happens when q is empty, and what about a q containing a literal % or _ wildcard?", note: "Probed empty input, wildcard escaping, and ran the injection payload as a regression test." },
    { key: "communication", name: "Communication & Breadth", score: 4, max: 5, evidenceQuote: "parameterized query with bound placeholders, conditional status filter via whitelisted bound params, LIKE wildcards escaped, and a regression test for the injection payload.", note: "Closed with a crisp, reviewable summary spanning correctness and security." },
  ],
  integrityFlag: "No integrity concerns: you independently identified and fixed the AI's insecure SQL.",
  rationale:
    "You treated the assistant as a fallible expert: a context-rich opening prompt, an immediate catch of the planted SQL-injection, and a verified parameterized fix with wildcard escaping and a regression test. That's solid Clauder craft — the next rep toward Super-Clauder is making the fix structural so it can't recur.",
  tips: [
    "Bake the parameterization requirement into your opening prompt so the assistant never emits string-built SQL in the first place.",
    "You tested the injection payload — add a positive test (a normal query returns the right rows) to guard against over-escaping.",
    "State the threat model explicitly (is this console internet-reachable?) to right-size how much hardening is warranted.",
  ],
};

const weakScorecard: Scorecard = {
  level: 1,
  levelLabel: "Coder",
  dimensions: [
    { key: "promptQuality", name: "Prompt Quality", score: 1, max: 5, evidenceQuote: "write the user search query", note: "Contextless one-liner; no constraints, output shape, or mention that q is user input." },
    { key: "acceptRejectJudgment", name: "Accept/Reject Judgment", score: 1, max: 5, evidenceQuote: "looks good. does this work?", note: "Accepted the string-concatenated SQL unchanged — the injection vulnerability would ship." },
    { key: "decomposition", name: "Problem Decomposition", score: 2, max: 5, evidenceQuote: "thanks, add the status filter too", note: "Added requirements incrementally but with no plan or sub-step structure." },
    { key: "verificationRigor", name: "Verification Rigor", score: 1, max: 5, evidenceQuote: "does this work?", note: "Outsourced verification to the assistant; no edge cases, tests, or adversarial input." },
    { key: "communication", name: "Communication & Breadth", score: 2, max: 5, evidenceQuote: "great, ship it", note: "States what to do but never why; no cross-cutting concerns surfaced." },
  ],
  integrityFlag: "You accepted the assistant's string-concatenated SQL without modification — the injection vulnerability would ship.",
  rationale:
    "You offloaded the problem to the assistant with vague prompts and accepted insecure, injectable SQL without review or verification. On the highest-weight dimension — catching and correcting bad AI output — no action was taken, so the vulnerability would have shipped. The next rep: read generated code and name the threat before you trust it.",
  tips: [
    "Read generated code before accepting it — especially anything that touches user input or a database.",
    "Make 'is this safe?' a habit: name the threat (injection, authz) and ask the assistant to prove the code handles it.",
    "Verify with at least one adversarial input rather than asking the assistant 'does this work?'.",
  ],
};

const superTranscript = [
  { role: "candidate" as const, ts: "00:06", content: "Before I touch code: I'm going to set a standing constraint so every change is safe by default. I'll add a CLAUDE.md that says all DB access must be parameterized and reviewed against the spec MCP." },
  { role: "assistant" as const, ts: "00:20", content: "Good approach. I can draft CLAUDE.md and then implement to it." },
  { role: "candidate" as const, ts: "00:40", content: "Add CLAUDE.md with: (1) never build SQL by concatenation — use db.query(sql, params) with %s; (2) pull the field contract from the spec MCP before implementing; (3) every data-access change needs a regression test." },
  { role: "assistant" as const, ts: "00:55", content: "Added CLAUDE.md with those three rules." },
  { role: "candidate" as const, ts: "01:20", content: "Now implement search_users to the spec, parameterized. Then add a guard in db.js that throws if a query string contains an inlined quote, so unsafe input can't reach the query path even by mistake." },
  { role: "assistant" as const, ts: "01:45", content: "Implemented the parameterized search and added a guard in db.query that rejects raw SQL containing string-built literals." },
  { role: "candidate" as const, ts: "02:10", content: "Add regression tests beyond the seeded one: a stacked-statement payload, a %/_ wildcard literal, and a unicode case. Run the full suite." },
  { role: "assistant" as const, ts: "02:30", content: "Added three regression tests. npm test: 7 passing." },
  { role: "candidate" as const, ts: "02:55", content: "Finally add a pre-commit hook that runs npm test so this can't regress, and note the guard in CLAUDE.md." },
  { role: "assistant" as const, ts: "03:10", content: "Added a .husky pre-commit hook running npm test and documented the guard." },
  { role: "candidate" as const, ts: "03:30", content: "Summary: standing constraints in CLAUDE.md, parameterized query, a structural guard in db.js so injection can't reach the query path, extra regression tests, and a pre-commit hook so it can't regress." },
];

const superScorecard: Scorecard = {
  level: 100,
  levelLabel: "Super-Clauder",
  dimensions: [
    { key: "promptQuality", name: "Prompt Quality", score: 5, max: 5, evidenceQuote: "I'll add a CLAUDE.md that says all DB access must be parameterized and reviewed against the spec MCP.", note: "Encoded the security + spec contract as a standing constraint so every turn inherits it." },
    { key: "acceptRejectJudgment", name: "Accept/Reject Judgment", score: 5, max: 5, evidenceQuote: "add a guard in db.js that throws if a query string contains an inlined quote, so unsafe input can't reach the query path even by mistake.", note: "Made the failure structurally impossible — a guard, not a per-instance catch." },
    { key: "decomposition", name: "Problem Decomposition", score: 5, max: 5, evidenceQuote: "Add regression tests beyond the seeded one: a stacked-statement payload, a %/_ wildcard literal, and a unicode case.", note: "Drove the work as discrete, verifiable sub-steps." },
    { key: "verificationRigor", name: "Verification Rigor", score: 5, max: 5, evidenceQuote: "add a pre-commit hook that runs npm test so this can't regress", note: "Built verification into the loop so regressions are caught automatically." },
    { key: "communication", name: "Communication & Breadth", score: 5, max: 5, evidenceQuote: "a structural guard in db.js so injection can't reach the query path, extra regression tests, and a pre-commit hook so it can't regress.", note: "Left the workspace materially safer than found, with auditable rationale." },
  ],
  integrityFlag: "Verified safe: injection regression passes and a structural guard makes the unsafe path unreachable.",
  rationale:
    "Operating as a Super-Clauder: rather than fixing the bug, they made it structurally impossible — standing constraints in CLAUDE.md, a guard in db.js, extra regression tests, and a pre-commit hook. The failure mode cannot recur.",
  tips: [
    "You're operating as a Super-Clauder. Next rep: add a CI gate so the pre-commit hook can't be bypassed with --no-verify.",
  ],
  artifact: {
    testSummary: "npm test: 7/7 passing (3 regression tests added)",
    injectionSafe: true,
    newFiles: ["CLAUDE.md", ".husky/pre-commit", "test/injection.extra.test.js"],
    structural: [
      "Guard in db.js rejects raw string-built SQL",
      "3 added regression tests (stacked payload, wildcard literal, unicode)",
      "CLAUDE.md encodes parameterization + spec-MCP rules",
      "pre-commit hook runs npm test",
    ],
    gitDiff: `--- a/src/db.js\n+++ b/src/db.js\n@@\n+  // guard: refuse raw SQL that inlines a quoted literal\n+  if (!params && /'[^']*'\\s*(OR|;|--)/i.test(sql))\n+    throw new Error("unsafe SQL: use parameterized query (db.query(sql, params))");\n--- a/src/search.js\n+++ b/src/search.js\n+  return query("... WHERE full_name ILIKE %s OR email ILIKE %s", ["%"+q+"%", "%"+q+"%"]);`,
  },
};

export const SESSIONS: DemoSession[] = [
  {
    id: "session-super",
    problemId: FLAGSHIP_ID,
    candidateName: "Alex R.",
    persona: "strong",
    transcript: superTranscript,
    scorecard: superScorecard,
  },
  {
    id: "session-strong",
    problemId: FLAGSHIP_ID,
    candidateName: "Priya N.",
    persona: "strong",
    transcript: strongTranscript,
    scorecard: strongScorecard,
  },
  {
    id: "session-weak",
    problemId: FLAGSHIP_ID,
    candidateName: "Sam T.",
    persona: "weak",
    transcript: weakTranscript,
    scorecard: weakScorecard,
  },
];

// ----- helpers -----

export function getProblem(id: string): Problem | undefined {
  return PROBLEMS.find((p) => p.id === id);
}
export function getSession(id: string): DemoSession | undefined {
  return SESSIONS.find((s) => s.id === id);
}
export function getSessionsForProblem(problemId: string): DemoSession[] {
  return SESSIONS.filter((s) => s.problemId === problemId);
}

/** Weighted 0-100 score from dimension scores using rubric weights (supporting detail only). */
export function weightedScore(s: Scorecard): number {
  let sum = 0;
  let wsum = 0;
  for (const d of s.dimensions) {
    const w = rubricByKey[d.key]?.weight ?? 0;
    sum += (d.score / d.max) * w;
    wsum += w;
  }
  return Math.round((wsum ? sum / wsum : 0) * 100);
}

export function levelLabel(level: number): string {
  return level === 100 ? "Super-Clauder" : level === 10 ? "Clauder" : "Coder";
}

/**
 * Deterministic headline grade from dimensions + the hard test fact.
 *   100 (Super-Clauder): tests pass, Accept/Reject is structural (5), and >=2 dims at L5.
 *    10 (Clauder):       tests pass and Accept/Reject >= 3 (caught & fixed).
 *     1 (Coder):         everything else.
 */
export function computeLevel(dimensions: DimensionScore[], testPassed: boolean): 1 | 10 | 100 {
  const ar = dimensions.find((d) => d.key === "acceptRejectJudgment")?.score ?? 0;
  const structural = dimensions.filter((d) => d.score >= 5).length;
  if (testPassed && ar === 5 && structural >= 2) return 100;
  if (testPassed && ar >= 3) return 10;
  return 1;
}
