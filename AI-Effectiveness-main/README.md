# Crucible — AI upskilling sandboxes for teams (no local setup)

**Crucible helps nonprofits and small businesses upskill their developers in AI-assisted
engineering — without anyone installing a thing.** An org lead brings a GitHub repo (or just
picks focus areas), the portal generates real practice tasks, and developers work in ready
browser sandboxes with AI tools preinstalled. The portal scores the work that actually
shipped — the diff, the tool use, the verification, and improvement over time — so org leads
can see where the team's skill gaps are. This is upskilling, **not hiring surveillance**.

---

## How it works

1. **Connect a repo or pick focus areas.** An org lead points Crucible at a GitHub repo or
   selects the skills they want the team to practice.
2. **The portal generates practice tasks.** Real, company-aligned engineering problems —
   seeded with the kind of traps that show up in production.
3. **Developers open a browser sandbox.** AI tools are preinstalled and the project is ready
   to run. **No local setup** — no toolchains, no Docker on a laptop, no "works on my machine."
4. **The portal scores what shipped.** It grades the shipped artifact, how the developer used
   the AI tools, whether they verified their work, and how they improve over time.
5. **Org leads see team skill gaps.** A view of where the team is strong and where to invest
   in upskilling — aimed at growing developers, **not surveilling them for hiring decisions.**

---

## What it measures

Crucible grades the **shipped artifact**, not the chat someone narrated. Every grade is
computed from the `git diff`, any new files, and whether `npm test` passes — then placed on a
three-rung mastery ladder:

> ### 🪜 The 1 / 10 / 100 ladder — Coder → Clauder → Super-Clauder
> - **1 — Coder:** got something working.
> - **10 — Clauder:** caught the trap and fixed it (tests pass, the failure was handled).
> - **100 — Super-Clauder:** made the failure *structurally impossible* — standing constraints,
>   guards, regression tests, a pre-commit hook. It can't recur.

The scorecard backs every judgment with **verbatim, click-to-jump evidence**: each quote is an
exact substring of the recorded session, and clicking it jumps to that moment in the transcript.
The judge runs on live **Opus 4.8** when an API key is set, and the headline grade is computed
**deterministically server-side** (`computeLevel()` in `lib/data.ts`) from the rubric dimensions
*plus the hard test result* — so the grade reflects what shipped, not what was claimed.

---

## Guided learning vs Assessment

Crucible runs the same task in two modes, depending on whether the goal is practice or honest
measurement.

- **Learning mode — guided onboarding.** The task itself reveals the trap and the safe approach,
  so a developer can practice the right pattern with full context. Good for ramping people up.
  See [`sandbox/workspace/TASK.md`](sandbox/workspace/TASK.md).
- **Assessment mode — honest evaluation.** The task **withholds the spoiler**. The developer has
  to spot and fix the issue themselves, treating the AI's output like a coworker's PR. The spec
  contract is fetched at runtime via the `spec` MCP server (not printed in the doc), and the
  self-grading `npm test` still enforces correctness — so the grader, not the prose, decides
  whether they got it. See [`sandbox/workspace/TASK.assessment.md`](sandbox/workspace/TASK.assessment.md).

---

## Orchestration — "done" is machine-verifiable

Everything the judge needs to grade without a human is in the repo and rerunnable tomorrow on a
new problem:

- **A self-grading `npm test`.** The seeded task's suite passes **only** on the correct,
  parameterized implementation. The planted regression **fails on string-concatenated SQL** —
  so a working-but-unsafe answer can't sneak through.
- **A coach rubric file.** `lib/data.ts` holds the rubric dimensions and level descriptors; the
  judge is forced (tool use) to emit a score per dimension with verbatim evidence.
- **A deterministic grade.** `computeLevel()` folds the rubric + the hard test fact into one of
  `{1, 10, 100}` — reproducible, not vibes.

Together, the self-grading test plus the rubric mean "done" is **machine-verifiable.**

---

## Architecture

Next.js 14 (App Router) + TypeScript + Tailwind.

**Screens**
| Route | What it is |
|---|---|
| `/` | Library — pick a problem |
| `/sandbox/[problemId]/brief` | Onboarding + the brief/rubric |
| `/sandbox/[problemId]` | Chat sandbox — pair with the Claude assistant |
| `/sandbox/[problemId]/live` | Live dev shell — real Claude Code CLI in the browser |
| `/scorecard` | The grade, the ladder, the artifact (diff + test), evidence quotes |

**APIs**
| Route | Role |
|---|---|
| `/api/assistant` | The pairing assistant (streamed) |
| `/api/evaluate` | Judge the chat-sandbox transcript |
| `/api/evaluate-session` | Parse the recorded Claude Code session JSONL and judge the **shipped artifact** |
| `/api/sandbox/start` · `/stop` · `/status` | Drive the live Docker sandbox |

**Key files**
- `lib/data.ts` — seed problems, rubric, and `computeLevel()` (evidence quotes are verbatim
  substrings — **keep that invariant**).
- `lib/prompts.ts` — live Claude prompts; forced-tool-use judge.
- `lib/mock.ts` — scripted assistant + heuristic judge (the no-key default).
- `sandbox/` — the Docker live-sandbox (see `sandbox/README.md`).

---

## Run it

The **hosted sandbox is the no-setup path** — developers just open a browser and start working,
with AI tools already installed. The instructions below are for **self-hosting / running it
yourself.**

```bash
cd ai-interview-portal
npm install
npm run dev          # http://localhost:3000
```

### Mock mode (default — no API key)
Runs out of the box: a scripted assistant + heuristic judge (`lib/mock.ts`). Good for a guaranteed
offline path.

### Live Claude mode
Setting an API key is all it takes to flip on the real assistant + the forced-tool-use judge.
Both the assistant and the judge default to **`claude-opus-4-8`** (live Opus 4.8), so in a cloud
deploy the only variable you need to set is the key:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

To pin a different model, override `CRUCIBLE_ASSISTANT_MODEL` / `CRUCIBLE_JUDGE_MODEL`.

### Live dev-shell sandbox (real Claude Code CLI — self-host)
A throwaway Docker container serves the **Claude Code CLI** in the browser via `ttyd`; the developer
does real work and the whole session is recorded and judged. See **[`sandbox/README.md`](sandbox/README.md)**.

```bash
export ANTHROPIC_API_KEY=sk-ant-...
cd ai-interview-portal/sandbox && ./run.sh
```

---

## Built at Claude Build Day (2026-06-13)

Crucible was originally built on **June 13, 2026** during Claude Build Day (Anthropic × Cerebral
Valley) — the Next.js portal (library / brief / chat sandbox / live shell / scorecard), the
deterministic grade ladder, the Docker Claude-Code live sandbox with its self-grading seeded task
and dependency-free MCP server, and the session-JSONL parser → judge pipeline.

> _Maintainer note: keep this section accurate as provenance — list here anything brought in from
> prior work so original contributions are unmistakable._
