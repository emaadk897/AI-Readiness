#!/usr/bin/env bash
# Launch the Crucible live sandbox: Claude Code CLI in a web terminal, using YOUR local key.
#
#   export ANTHROPIC_API_KEY=sk-ant-...
#   ./run.sh            # builds the image on first run, then starts it
#   ./run.sh build      # force a rebuild
#
# Terminal:    http://localhost:7681   (embedded by the portal's live sandbox)
# Transcripts: ./.sessions   (the portal reads these to score the session)
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
IMAGE="crucible-sandbox:local"
SESS="$DIR/.sessions"
PORT="${TTYD_PORT:-7681}"

if [ -z "${ANTHROPIC_API_KEY:-}" ]; then
  echo "✗ Set your Anthropic key first:  export ANTHROPIC_API_KEY=sk-ant-..." >&2
  exit 1
fi

if [ "${1:-}" = "build" ] || ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "▸ Building $IMAGE (first run takes a few minutes) ..."
  docker build -t "$IMAGE" "$DIR"
fi

mkdir -p "$SESS"; chmod 777 "$SESS"

echo "▸ Terminal    → http://localhost:${PORT}"
echo "▸ Transcripts → ${SESS}"
echo "▸ Ctrl-C to stop."

exec docker run --rm -it \
  -e ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" \
  -p "${PORT}:7681" \
  -v "$SESS:/home/candidate/.claude" \
  --name crucible-sandbox \
  "$IMAGE"
