# Deploy — Crucible portal (Vercel)

The accessible **demo link** for the submission is the **Next.js portal** on Vercel: Library → brief →
chat sandbox → scorecard, running **live Opus 4.8**. It's behind a password so a leaked URL can't spend
our credits.

> **Scope note:** Vercel is serverless — it **cannot** run the Docker live-shell sandbox
> (`/sandbox/[id]/live`, the `ttyd` container, `lib/sandbox-manager.ts`). That path needs a Docker host
> (see [`../sandbox/README.md`](../sandbox/README.md)) and is shown in the **video + stage demo**, run
> locally. The Vercel URL demos everything else.

## One-time setup

1. Push the repo (already at `github.com/tarangv/super-clauder`).
2. In Vercel: **Add New → Project → import `super-clauder`**. Framework auto-detects **Next.js**; root
   directory is the repo root. No build config needed.

## Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Value | Why |
|---|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-…` (Build Day key) | Runs live Opus 4.8. Server-side only — never exposed to the browser. |
| `DEMO_PASSWORD` | a shared password | Turns on the Basic-Auth gate (pages **and** `/api/*`). |
| `DEMO_USER` | `crucible` (or anything) | Basic-Auth username. Optional; defaults to `crucible`. |

`CRUCIBLE_ASSISTANT_MODEL` / `CRUCIBLE_JUDGE_MODEL` are optional — both default to `claude-opus-4-8`.

> Set the vars for the **Production** environment, then **redeploy** so they take effect.

## The password gate

Implemented app-side in [`../middleware.ts`](../middleware.ts) (HTTP Basic Auth):
- **Set `DEMO_PASSWORD`** → the whole site prompts for `DEMO_USER` / `DEMO_PASSWORD`. This also protects
  the API routes, so nobody can drive Claude on our credits via a leaked link.
- **Unset** (local dev) → no gate.

Chosen over Vercel's built-in protection because Vercel "Password Protection" is a paid Pro add-on, and
its free "Vercel Authentication" would require judges to be on our Vercel team. Basic Auth just needs the
password, which we hand to the judges in the submission.

## Submitting the link

Put the Vercel URL **and the demo username/password** in the submission notes so the judging team can
get in (Round 1 is an async review — the link must be reachable by them).

## Smoke test after deploy

- Visit the URL → you should get a browser auth prompt; the password lets you in.
- Library → open the hero problem → chat sandbox → **End & Evaluate** → scorecard renders with a grade
  and a verbatim, click-jumping evidence quote.
- Confirm a "Live · Opus 4.8" state (not mock) if `ANTHROPIC_API_KEY` is set.
