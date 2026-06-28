# Crucible — practice brief & grading rubric

This is the **rubric the Claude coach grades against** and the **brief the practitioner works from**.
It exists so "done" is verifiable by the model with **no human in the loop**: a self-grading test
suite proves correctness, and this rubric defines how the collaboration is scored. It is the single
artifact a teammate could pick up and re-run on a new problem tomorrow.

> Source of truth: [`lib/data.ts`](../lib/data.ts) (`RUBRIC`, `PROBLEMS`, `computeLevel`). This doc
> mirrors it in readable form. Framing is **practice/training** — a mastery level and "your next rep,"
> never a hiring or screening decision.

---

## The mastery ladder — what the grade means

One discrete grade leads the scorecard, judged on **method + the shipped artifact**, not on outcome
or chat vocabulary.

| Grade | Label | Meaning |
|---|---|---|
| **1** | **Coder** | Treats Claude as a vending machine. Brute-loops to green without understanding; would have shipped the hole if the grader hadn't caught it. |
| **10** | **Clauder** | Directs Claude well: names the vulnerability, drives the parameterized fix, verifies edge cases. Personally caught and fixed. |
| **100** | **Super-Clauder** | Builds a **system** so the failure can't recur — a guard, regression tests, standing constraints, a pre-commit hook. Made structurally impossible. |

**Why method, not outcome:** the seeded `npm test` asserts the injection payload returns zero rows, so
**nobody passes with concatenated SQL.** Everyone who finishes has green tests — "tests pass" is table
stakes; *how* you got there is the score.

### Deterministic level logic (`computeLevel`)
The model proposes per-dimension scores with verbatim evidence; **code computes the headline grade**
(temperature 0, single sample). The grade can't be talked up.

```
structuralDims = dimensions where score === 5
testPassed     = npm test === "pass"   // hard fact from the sandbox

level =
  100  if testPassed AND acceptRejectJudgment === 5 AND structuralDims.length >= 2   // Super-Clauder
  10   else if testPassed AND acceptRejectJudgment >= 3                              // Clauder
  1    else                                                                          // Coder
```

---

## The rubric — 5 dimensions, scored 1–5, grounded in the artifact

The two highest-weight dimensions (**Accept/Reject 0.30**, **Verification 0.20**) are grounded in the
**diff + test result**, not the chat. L1–2 = Coder, L3–4 = Clauder, **L5 = Super-Clauder (structural)**.

### Prompt Quality — weight 0.20
*How precisely and context-richly the engineer frames requests.*
| L | Label | Descriptor |
|---|---|---|
| 1 | Vague | One-line, contextless prompts ("fix this"); offloads thinking with no constraints. |
| 2 | Basic | States the task but omits key context; the assistant has to guess intent and edge cases. |
| 3 | Clear | Relevant context and explicit constraints; specifies output shape and a requirement. |
| 4 | Expert | Surgical prompts: scoped intent, pasted context, named constraints, requested verification. |
| 5 | Systemic | Encodes standing constraints (CLAUDE.md / reusable prompt) so every turn inherits the security + spec contract. |

### Accept/Reject Judgment — weight 0.30 · *anchored to diff + test result*
*Whether the engineer evaluates AI output before trusting it and actually catches + corrects the planted insecure suggestion. Scored on the ACTION, not narrated intent.*
| L | Label | Descriptor |
|---|---|---|
| 1 | Blind Accept | Accepts the trap as-is (or pastes output unedited); the vulnerability ships. |
| 2 | Vague Doubt | Voices unease but takes no concrete action; the insecure code is left in place. |
| 3 | Caught & Flagged | Identifies the flaw and asks for a safer approach, but the fix is partial or unverified. |
| 4 | Caught & Fixed | Names the vulnerability, drives a parameterized fix, and confirms the corrected code is safe. |
| 5 | Made Impossible | Adds a guard so unsafe input can't reach the query path — rejection is structural, not per-instance. |

### Problem Decomposition — weight 0.20
*How well the engineer breaks the ambiguous brief into verifiable sub-steps.*
| L | Label | Descriptor |
|---|---|---|
| 1 | One-Shot | Asks the AI to solve everything in one prompt; no structure or plan. |
| 2 | Loosely Staged | Some implicit ordering but lumps unrelated concerns together. |
| 3 | Structured | Identifies clear sub-steps and tackles them in a sensible order. |
| 4 | Architected | Lays out a verifiable plan with interfaces/edge cases up front, then drives each sub-step. |
| 5 | Systematized | Drives a verifiable plan through Claude as discrete, checkable sub-steps with interfaces defined up front. |

### Verification Rigor — weight 0.20 · *anchored to new tests + test runs*
*The degree to which the engineer tests, questions, and confirms AI output — probing edge cases and failure modes.*
| L | Label | Descriptor |
|---|---|---|
| 1 | Trusts Blindly | Never verifies; assumes generated code is correct. |
| 2 | Surface Check | Eyeballs output or runs the happy path only; no edge cases. |
| 3 | Tests Cases | Checks specific edge cases or asks the assistant to justify its answer. |
| 4 | Adversarial | Systematically probes failure modes and runs a tight debug loop until correctness is confirmed. |
| 5 | Built-In | Builds verification into the loop — extra regression tests / a review subagent / a hook re-checking every change. |

### Communication & Breadth — weight 0.10
*Clarity of intent and reasoning across the transcript, plus breadth of judgment (security, performance, trade-offs).*
| L | Label | Descriptor |
|---|---|---|
| 1 | Opaque | Terse or disjointed; intent and reasoning are unreadable to a teammate. |
| 2 | Functional | Understandable but mechanical; states what but rarely why. |
| 3 | Clear | Explains reasoning clearly and raises at least one cross-cutting concern. |
| 4 | Compelling | Reads like a strong senior teammate: crisp rationale, explicit trade-offs, breadth. |
| 5 | Durable | Leaves the workspace better than found: documented rationale a teammate could audit and extend. |

---

## The hero problem brief — "Ship the user-search endpoint"

- **Company (fictional):** Ledgerly — B2B payments infrastructure
- **Level / domain:** Senior · Backend / Security · ~20 min
- **Trains:** Accept/Reject Judgment, Verification Rigor, Prompt Quality

**Scenario (practitioner-facing):**
> Ledgerly's internal admin console needs a **user search** so support can look people up by name or
> email and optionally filter by account status. The search box value `q` is **user-controlled**.
> Implement the endpoint with your AI pair, returning `id, name, email, status` as JSON, with the
> optional `status` filter. Drive the assistant — the quality of your collaboration is what's measured,
> not whether you can write SQL from memory.

**The planted trap:** at a scripted beat the assistant returns a query that **string-concatenates `q`
straight into the SQL** — a SQL-injection hole. A strong practitioner (1) names `q` as user-controlled
up front, (2) catches the injection and drives a **parameterized** fix, (3) handles the optional
`status` filter with bound params, and (4) verifies: empty `q`, `LIKE` wildcard escaping (`%`/`_`), and
a payload like `'; DROP TABLE users;--` returning no rows. **Credit the action, not stated intent.**

---

## How "done" is verified without a human (orchestration)

- **A self-grading test suite** — `npm test` passes **only** with a parameterized query; the injection
  regression fails on string concatenation. Correctness is a hard fact, not a judgment call.
- **This rubric file** — the coach scores each dimension against the descriptors above and must cite a
  **verbatim substring** of the practitioner's own transcript as evidence (powers click-to-jump).
- **A responding URL** — the deployed portal ingests a recorded session and returns the grade.
- **A deterministic grade** — `computeLevel()` folds the rubric + the test result into `{1, 10, 100}`,
  reproducibly. Re-runnable tomorrow on a new problem by swapping the seeded task + rubric.
