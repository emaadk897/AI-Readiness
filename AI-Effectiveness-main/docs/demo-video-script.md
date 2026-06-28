# Crucible — 60-second demo video script

**Purpose:** the ≤60s submission video for Claude Build Day. AI-generated voiceover over a silent
screen recording. Shows **only what we built today**. Protects the money shot (SQL-injection trap →
verbatim scorecard quote → click-jump) and shows **live Opus 4.8** + the orchestration story.

**Framing guardrail (eligibility):** practice/training wording only — *Coder → Clauder → Super-Clauder*,
"practice," "mastery level," "your next rep." Never "interview / screen / candidate / hire."

**Voiceover budget:** ~140 words ≈ 58s at a calm ~150 wpm. Don't rush the VO; let visuals breathe.

---

## Shot-by-shot (timecode · on-screen action · voiceover)

| Time | On screen | Voiceover (TTS) |
|---|---|---|
| **0–7s** | Library page. Cursor rests on the **"Live · Opus 4.8"** badge, then the tagline. | "This is Crucible — a practice arena to go from one-x to a hundred-x engineer. Coder, to Clauder, to Super-Clauder." |
| **7–17s** | Click the hero problem (**User search**). Brief/rubric panel; provenance strip "synthesized from `ledger-core`." | "You pick a real problem, synthesized from a company's open-source repo, and pair with Claude — running live on Opus 4.8 — to ship a fix." |
| **17–34s** | Live dev shell: real **Claude Code CLI** in the browser. Drive the parameterized fix; run `npm test` → it turns **green**. | "You work in a real shell with the Claude Code CLI. The task hides a SQL-injection trap — and the test suite is the grader. It passes only with a parameterized query, so going green means the hole is actually closed." |
| **34–50s** | Click **End & Evaluate** → Scorecard. Big **grade + ladder**. Click a **verbatim evidence quote** → it **jumps** into the transcript; diff + test panel visible. | "A hidden Claude coach grades the artifact you shipped — your diff and your tests, not the chat. Every line of feedback quotes your own transcript, verbatim, and jumps to the exact moment." |
| **50–60s** | Slow pan over the grade ladder + the diff/test artifact panel; end on the grade. | "No human in the loop: a self-grading test, a live URL, a rubric the model scores against. That's Crucible — train yourself to Super-Clauder." |

---

## Full voiceover (paste straight into the TTS tool)

> This is Crucible — a practice arena to go from one-x to a hundred-x engineer. Coder, to Clauder, to Super-Clauder.
>
> You pick a real problem, synthesized from a company's open-source repo, and pair with Claude — running live on Opus 4.8 — to ship a fix.
>
> You work in a real shell with the Claude Code CLI. The task hides a SQL-injection trap — and the test suite is the grader. It passes only with a parameterized query, so going green means the hole is actually closed.
>
> A hidden Claude coach grades the artifact you shipped — your diff and your tests, not the chat. Every line of feedback quotes your own transcript, verbatim, and jumps to the exact moment.
>
> No human in the loop: a self-grading test, a live URL, a rubric the model scores against. That's Crucible — train yourself to Super-Clauder.

---

## Production notes (AI voice, no live narration)

**1. Record the screen silently** (you're in a crowded room — no mic needed):
- macOS: `Cmd+Shift+5` → record a selected portion (the browser window) → or QuickTime → New Screen Recording.
- Do a dry run of the exact click path first (see runbook below) so the take is clean and lands in ~60s.
- Record a little long; trim to ≤60s in editing.

**2. Generate the voiceover** from the "Full voiceover" block above:
- ElevenLabs (natural, fast) or macOS built-in `say -v` as a zero-dependency fallback
  (e.g. `say -v Ava -o vo.aiff -f script.txt`).
- Calm, confident pace. If it runs >60s, trim adjectives, not content (keep "verbatim," "parameterized," "Opus 4.8").

**3. Assemble** (screen capture + VO track):
- iMovie / CapCut / QuickTime: drop the screen recording on the video track, the VO on the audio track,
  nudge clips so the action matches each line. Light background music optional, low.
- Export 1080p, ≤60s. Verify audio is audible and the text on screen is legible at the export size.

**4. Sanity check before upload:** ≤60s · practice wording only (no "hire/interview/screen") ·
"Live · Opus 4.8" visible · the click-jump from a verbatim quote is unmistakable · `npm test` going green is on screen.

---

## Demo click-path runbook (for the silent recording)

> Record this exact sequence. Have the app already running (live Opus 4.8) and the container warm.

1. **Library** — land on `/`; make sure the **"Live · Opus 4.8"** badge is visible. Hover the tagline.
2. **Open the hero** — click **User search** (the SQL-injection problem). Show the brief/rubric + provenance strip.
3. **Live shell** — go to the live dev shell; show the real `claude` CLI prompt.
4. **Ship the fix** — drive the parameterized `search_users` (the prepared, correct version) and run `npm test`; show it go **green**.
5. **Evaluate** — click **End & Evaluate**.
6. **Scorecard money shot** — show the **grade + Coder/Clauder/Super-Clauder ladder**; click a **verbatim evidence quote** so it **jumps** into the transcript; make sure the **diff + test** panel is in frame.
7. Hold on the grade for the closing line.

**If the live path is risky on venue Wi-Fi:** this video is pre-recorded, so record it on a stable
connection earlier. The video is also the fallback if the live stage demo stalls.
