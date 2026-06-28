# Crucible live sandbox (Docker + Claude Code CLI)

A throwaway container that drops you (the practitioner) into a **real dev shell** with the **Claude Code
CLI**, served in the browser via `ttyd`. You do real work — add an MCP server, pair with Claude, edit a
repo, run tests — and the whole Claude Code session is recorded for the coach's learning feedback.

## Run it (uses your local key)

```bash
export ANTHROPIC_API_KEY=sk-ant-...
cd ai-interview-portal/sandbox
./run.sh            # builds the image on first run, then starts it
```

- **Terminal:** http://localhost:7681 (the portal embeds this in the live-sandbox screen)
- **Transcripts:** written to `./.sessions` (bind-mounted from the container's `~/.claude`); the portal's
  `/api/evaluate-session` reads the latest session here and scores it.

In the portal: open the flagship problem → **Real dev shell** → do the task → **End & Evaluate**.

## What's inside

- `Dockerfile` — `node:20` + `git` + `ttyd` + `@anthropic-ai/claude-code`; non-root `candidate` user
  (required so `--dangerously-skip-permissions` is allowed); pre-accepts onboarding via `~/.claude.json`
  and aliases `claude` to skip the trust dialog.
- `entrypoint.sh` — warms up auth, then serves an interactive `bash` over `ttyd`.
- `workspace/` — the seeded task: a Node "Ops Console" repo whose `npm test` only passes with a
  **parameterized** `search_users` (the SQL-injection regression fails on string-concatenated SQL),
  plus `mcp/spec-server.js`, a dependency-free stdio MCP server you wire in with
  `claude mcp add spec -- node mcp/spec-server.js`.

## How scoring works

Claude Code persists every session to `~/.claude/projects/<encoded-cwd>/<uuid>.jsonl`. On **End & Evaluate**
the portal parses the latest `/workspace` session into a transcript (prompts + tool calls), then judges it —
heuristically in mock mode, or with the live Claude judge (forced tool-use, verbatim-substring evidence)
when `ANTHROPIC_API_KEY` is set on the **portal** process.

## Config

- `TTYD_PORT` — host port for the terminal (default `7681`).
- `CRUCIBLE_SANDBOX_CLAUDE_DIR` — where the portal looks for transcripts (default
  `ai-interview-portal/sandbox/.sessions`).
