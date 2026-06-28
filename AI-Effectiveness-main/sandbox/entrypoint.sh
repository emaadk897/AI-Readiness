#!/usr/bin/env bash
set -euo pipefail

cd "$HOME/workspace"

# Warm up auth in a throwaway cwd so it doesn't pollute the /workspace session transcript
# that the judge will parse. Best-effort; never block startup on it.
if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
  ( cd /tmp && timeout 60 claude -p "Reply with exactly: READY" \
      --dangerously-skip-permissions >/tmp/warmup.log 2>&1 || true )
fi

# Serve an interactive shell over a web terminal. The candidate types `claude` here.
exec ttyd -p 7681 -W \
  -t fontSize=14 \
  -t 'theme={"background":"#0b0d10","foreground":"#eceef1","selection":"#46b5a033"}' \
  bash -lc 'clear; cat "$HOME/workspace/WELCOME.txt" 2>/dev/null; cd "$HOME/workspace"; exec bash'
