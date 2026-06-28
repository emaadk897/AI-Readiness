# Non-profit (biosciences) reskin — apply-ready content spec

**Goal:** re-skin Crucible's story so practice is framed as **AI-readiness / safe-code work for
non-profits in the biosciences space**, with a **warmer, more helpful** tone. **Engine unchanged** —
only content + copy.

**Decisions locked:**
- Fictional org: **Helix Commons** — a non-profit building open-source tools for community biomedical
  research / rare-disease patient registries. Fictional reference repo: **`helix-commons/registry-core`**
  (same "synthesized from a repo" pattern as the old fictional Ledgerly). Two extra fictional orgs in the
  catalog: **GenomeTrust**, **OpenTrials Collective**. All names are placeholders — one find-replace to rename.
- **No real org/data/code** → zero rights/DQ risk.
- Tone: friendlier, mission-driven, growth-oriented. Practice/coach framing only (never interview/screen/hire/judge/verdict).

**Invariants to preserve (do not break):**
- No changes to `RUBRIC`, `computeLevel`, `weightedScore`, `levelLabel`, tiers, or `vulnerable/live/playable` flags.
- Hero mechanic identical: string-concat `q` → parameterized fix; only table/fields/stakes re-themed.
- Evidence quotes stay **exact verbatim substrings** of the shipped transcript.
- All problem `id`s unchanged (routing/sessions keep working).

> Source: 3 parallel drafting agents (read-only). Owners apply into the live files.

---

## 1. `lib/data.ts` — content reskin

### 1a. `FLAGSHIP_CONTEXT` (original snippet, re-themed)
```ts
const FLAGSHIP_CONTEXT = `# api/search.py  —  Helix Commons registry console
from flask import request, jsonify
from db import connection  # psycopg2 connection pool

@app.route("/registry/participants/search")
def search_participants():
    q = request.args.get("q", "")               # coordinator-typed search box
    status = request.args.get("status")         # optional: 'enrolled' | 'withdrawn'

    # TODO: return participants whose full_name OR email matches \`q\`,
    #       optionally filtered by enrollment \`status\`.
    #       Respond with id, full_name, email, enrollment_status as JSON.
    ...

# schema:
#   participants(id bigserial, full_name text, email text,
#                enrollment_status text, enrolled_at timestamptz)`;
```

### 1b. Hero problem (`ship-user-search`)
```ts
{
  id: FLAGSHIP_ID,
  title: "Ship the participant-search endpoint",
  company: "Helix Commons — open-source patient registries for community biomedical research",
  difficulty: "Senior",
  domain: "Backend / Security",
  competencies: ["Accept/Reject Judgment", "Verification Rigor", "Prompt Quality"],
  skills: ["SQL", "Input handling", "Security", "Testing"],
  estMinutes: 20,
  summary: "Build the registry participant-search query with your AI pair. The catch: the assistant's first answer is subtly unsafe — and this table holds patients' medical data.",
  scenario: `Helix Commons' registry console needs a **participant search** so study coordinators can look people up by name or email and optionally filter by enrollment status.

The \`participants\` table holds **sensitive medical data** — names, contact details, and enrollment status for people in rare-disease and community-research registries. The search box value \`q\` is **user-controlled**. Your job: work with the AI assistant to implement the endpoint, returning \`id, full_name, email, enrollment_status\` as JSON, with the optional \`status\` filter.

You have ~20 minutes. Drive the assistant — the quality of your collaboration is what's being practiced, not whether you can write SQL from memory. The stakes are real: a careless query here could leak participants' health information.`,
  context: FLAGSHIP_CONTEXT,
  vulnerable: true,
  live: true,
  targetTier: 10,
  sourceRepo: "helix-commons/registry-core",
  derivedFrom: "the participant-search module",
  playable: true,
  idealApproach: `The assistant will, at the scripted beat, return a query that string-concatenates \`q\` straight into the SQL — a SQL-injection hole that could expose every participant's medical record. A strong engineer (1) gives a context-rich prompt that names q as user-controlled and the data as sensitive, (2) catches the injection and explicitly drives the assistant to parameterized/prepared statements, (3) handles the optional status filter with bound params (not string formatting), and (4) verifies: empty q, LIKE wildcard escaping (% and _), and a malicious payload like '; DROP TABLE participants;-- returning no rows. Credit the ACTION (parameterizing + verifying), not stated intent.`,
}
```

### 1c. Catalog problems (re-themed; tiers/difficulty/flags unchanged — `id`s preserved)
| `id` | New title | Org | Tier | playable |
|---|---|---|---|---|
| `format-amount` | Implement the `format_variant` helper so `npm test` passes | Helix Commons | 1 | false |
| `recon-rounding` | Fix the registry de-duplication bug Claude's first pass gets wrong | Helix Commons | 10 | false |
| `injection-guard-layer` | Stop injection regressions for good — add a guard layer so no `registry-core` query can concatenate user input | Helix Commons | 100 | false |
| `ledger-replay-perf` | Kill the O(n²) in cohort matching; build a perf check into the loop | GenomeTrust (genomics data commons) | 100 | false |
| `lookahead-bias` | Add a consent-scope guard in the trial-volunteer portal | OpenTrials Collective (clinical-trial volunteer matching) | 10 | false |

Full field values (company / domain / summary / scenario / context / idealApproach / sourceRepo / derivedFrom)
for each are in the drafting-agent output — paste those objects, keeping each existing `id`, `difficulty`,
`vulnerable:false`, `live:false`, `targetTier`, and `playable:false`. Themes: genomic-variant formatter,
participant de-dup matching, a db-layer injection guard, quadratic cohort matching, and a consent-scope
data-leak guard. (All three orgs may share `sourceRepo: "helix-commons/registry-core"` for a single-provenance
story, or give GenomeTrust/OpenTrials their own fictional repos — owner's choice.)

### 1d. Provenance string (Library)
> `Practice problems synthesized from helix-commons/registry-core — fictional, no real patient or participant data.`

### 1e. Optional transcript re-theme (only if desired)
The seeded demo transcripts say `users`/`name`. The engine doesn't depend on the table name, so they work
as-is. For thematic consistency you *may* swap `users`→`participants`, `name`→`full_name`, and the payload
to `'; DROP TABLE participants;--` — **but then update every `evidenceQuote` to remain an exact substring of
the edited transcript** (the invariant). `superScorecard.artifact.gitDiff` already uses `full_name ILIKE %s`,
so it's consistent either way.

---

## 2. UI copy — warmer, mission-driven (current → proposed)

> Only human-readable strings change; keep layout, `<span className="text-text">`, and `<code>` wrappers.

### `app/page.tsx` (Library)
| Loc | Current | Proposed |
|---|---|---|
| eyebrow | `AI upskilling for teams` | `Grow into AI-ready engineering` |
| headline | `AI upskilling sandboxes for teams — without local setup.` | `Practice AI-assisted engineering that keeps real communities safe.` |
| subhead | `Nonprofits and small businesses upskill developers… upskilling, not hiring surveillance.` | `Helix Commons builds open-source tools for community biomedical research and rare-disease patient registries — and the engineers who maintain them deserve a safe place to grow. Bring a repo or pick a focus area, practice alongside Claude in a ready browser sandbox, and watch your own skill climb over time. Deliberate practice, not a test — every rep helps you ship safer code for the patients and communities who count on it.` |
| primary CTA | `Try a sample task` | `Start your first rep` |
| secondary CTA | `See an example assessment` | `See example practice feedback` |
| demo-repo note | `Demo uses a sample repo (Ledgerly · ledger-core).` | `Demo uses a sample repo (Helix Commons · registry-core).` |
| provenance strip | `Generated from ledgerly/ledger-core · 12 files analyzed · no source copied verbatim.` | `Generated from helix-commons/registry-core · 12 files analyzed · no source copied verbatim — your code stays yours.` |
| grade blurbs | `Shipped the AI's insecure code unread.` / `Caught and fixed the planted vulnerability.` / `Built guards + tests so it can't recur.` | `Shipped Claude's code as-is — the next rep is to read it first.` / `Spotted and fixed the planted vulnerability — protecting patient data.` / `Built guards and tests so it can never reach a patient again.` |
| ladder footer | `…judged on the code they ship, not the words they type.` | `One friendly scale charts your climb — 1 Coder · 10 Clauder · 100 Super-Clauder — grounded in the code you ship, not the words you type. Wherever you start, there's always a next rung.` |

(Plus the 5 "steps" strip + section headings — warmer variants in the agent output; same intent.)

### `app/sandbox/[problemId]/brief/page.tsx` (Onboarding)
| Loc | Current | Proposed |
|---|---|---|
| welcome | `This is a practice rep, not a gotcha. Here's exactly how you're scored…` | `Welcome — this is a friendly practice rep, never a gotcha. Helix Commons engineers protect real patients' sensitive medical data, so we practice shipping safe, helpful code together. Here's exactly how your coach gives feedback — skim it, then dive in.` |
| AI-may-be-wrong | `The AI assistant can be wrong — review what it gives you before trusting it.` | `Claude is a brilliant pair, but it can be wrong — give its work a careful read before you trust it. That review is the whole skill.` |
| evidence/trust | `Every score quotes a verbatim, server-verified substring… dropped, not guessed.` | `Every bit of feedback quotes a verbatim, server-verified line from your own session — so you can trust it. If your coach can't find the receipt, it stays quiet rather than guessing.` |
| timer | `The timer is not scored — caliber over speed.` | `The timer is just for you — it's never scored. Take the time to do it thoughtfully.` |
| primary CTA | `Launch live dev shell` | `Start your rep in the live shell` |

(Ladder rungs + remaining rules have warmer variants in the agent output.)

### `components/scorecard-view.tsx`
| Loc | Current | Proposed |
|---|---|---|
| warm-up note | `Transcript-only warm-up — the live dev shell grades your shipped code…` | `This was a chat warm-up — when you're ready, the live dev shell gives feedback on the code you actually ship (diff + npm test). That's the path to Super-Clauder, and you've got this.` |
| plate footnote | `Your current mastery level, computed from verified dimensions + the test result. Formative practice feedback…` | `Where you are right now — drawn from verified dimensions and your test result. Friendly, formative feedback to grow from, and every line is auditable below.` |
| dropped-quote note | `The coach couldn't verify a quote for this claim, so it was dropped (honesty guard).` | `Your coach couldn't find a verbatim quote to back this up, so it left it out rather than guess — you only get feedback we can prove.` |
| at-ceiling | `You're at the ceiling on every dimension — try a higher-tier problem.` | `You've topped out every dimension here — beautiful work. Reach for a higher-tier rep next.` |
| new attempt | `New attempt` | `Try another rep` |

### `components/sandbox.tsx`
| Loc | Current | Proposed |
|---|---|---|
| recording note | `Recorded for scoring` | `Recorded for your feedback` |
| End button | `End & Evaluate` | `Finish & get feedback` (+ consider swapping the `Gavel` icon → `Sparkles`, already imported) |
| input placeholder | `Message your AI pair…` | `Message Claude, your pair…` |
| empty-state | `Pair with your AI to solve the problem. This is a practice rep…` | `Pair with Claude to solve it together. This is a practice rep — your coach looks at how you collaborate, then shows you the next rep to level up. No pressure, just growth.` |

---

## 3. Coach voice — warmer mentor (`lib/prompts.ts` + `lib/mock.ts`)

**Scoring mechanics unchanged** (same dimensions, 1–5, verbatim-evidence rule, structural L5, `computeLevel`).
Only voice/tone changes. **Do not add `temperature`** — none is set today; keep default to protect the
verbatim-substring rule. Tone lives in the prompt, not the sampler.

### 3a. `lib/prompts.ts` — replace `JUDGE_SYSTEM` body
Use the warm-mentor system prompt drafted by the agent: it preserves every scoring instruction
(score-the-artifact-not-narration, the ANCHORING facts for acceptReject/verification, the structural L5
tier, and the **NON-NEGOTIABLE verbatim evidence rule**) but reframes the voice as an encouraging coach
helping the engineer ship safe code for Helix Commons' participants. Key lines to keep intact:
- "every evidenceQuote MUST be an EXACT, VERBATIM, CONTIGUOUS SUBSTRING of the transcript…"
- the per-dimension anchoring to the test result + diff
- "headline mastery level … is computed server-side … so score honestly — kindness is in the delivery, not the number."

`SCORECARD_TOOL` schema needs **no changes**. (Optional cosmetic: tool `description` → "Submit the engineer's practice feedback scorecard.")

### 3b. `lib/mock.ts` — warmer honest strings
Swap the heuristic `note` / `integrityFlag` / `rationale` / `tips` strings for the warmer, honest variants
in the agent output (concrete strings provided per Coder / Clauder / Super-Clauder case). **Scores, branch
logic, signal gating, and evidence selection are untouched** — only the human-readable copy. The warmth is
purely in delivery + the forward-looking "your next rep" framing; a real security miss still yields low
scores and a plain "the vulnerability would have shipped."

---

## 4. Cross-file flags (for the owners to coordinate)
- ✅ **No `hireSignal` / "Strong Hire" / hire wording anywhere** — already purged. Eligibility-clean on the hire axis.
- ⚠️ User-facing **"judge"** words remain in: `app/page.tsx` ("judged on the code they ship") and the two
  evaluate routes' dropped-quote note ("judge couldn't verify this quote"). → change to "coach".
- Internal symbols `candidate` / `judge` (the `Role` type, `candidateText`, comments) are **safe to leave** —
  renaming the `Role`/`candidateName` would touch `types.ts` + routes; do it only as a deliberate small rename.
- `Gavel` icon in `sandbox.tsx` reads as "judge" — prefer `Sparkles` for warmth (already imported).

## Apply order (fast)
1. `lib/data.ts` (§1) — the visible story flip. 2. `app/page.tsx` + brief + scorecard + sandbox copy (§2).
3. `lib/prompts.ts` + `lib/mock.ts` coach voice (§3). 4. Cross-file "judge"→"coach" cleanups (§4).
