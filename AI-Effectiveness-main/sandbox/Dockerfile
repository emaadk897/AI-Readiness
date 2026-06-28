# Crucible live sandbox: Claude Code CLI in a web terminal (ttyd) with a seeded task.
FROM node:20-bookworm-slim

ARG TARGETARCH
RUN apt-get update && apt-get install -y --no-install-recommends \
      git ca-certificates curl jq tini procps less \
    && rm -rf /var/lib/apt/lists/*

# ttyd (web terminal) — pick the binary matching the image arch
RUN case "${TARGETARCH:-amd64}" in \
      amd64) A=x86_64 ;; \
      arm64) A=aarch64 ;; \
      *) A=x86_64 ;; \
    esac; \
    curl -fsSL "https://github.com/tsl0922/ttyd/releases/download/1.7.7/ttyd.${A}" -o /usr/local/bin/ttyd \
    && chmod +x /usr/local/bin/ttyd

# Claude Code CLI
RUN npm install -g @anthropic-ai/claude-code && npm cache clean --force

ENV CLAUDE_CODE_ENABLE_TELEMETRY=0 \
    DISABLE_TELEMETRY=1 \
    DISABLE_ERROR_REPORTING=1 \
    DISABLE_AUTOUPDATER=1 \
    npm_config_update_notifier=false

# Non-root user (required: --dangerously-skip-permissions refuses to run as root)
RUN useradd -m -u 1001 -s /bin/bash candidate

COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
COPY --chown=candidate:candidate workspace/ /home/candidate/workspace/

USER candidate
ENV HOME=/home/candidate
WORKDIR /home/candidate/workspace

# Git identity, seed a clean repo, pre-accept onboarding, and alias claude to skip the trust dialog
RUN git config --global user.email "candidate@crucible.dev" \
    && git config --global user.name "Candidate" \
    && git config --global init.defaultBranch main \
    && git init -q && git add -A && git commit -qm "scaffold: ops console" \
    && printf '{ "hasCompletedOnboarding": true, "theme": "dark" }\n' > /home/candidate/.claude.json \
    && printf "alias claude='claude --dangerously-skip-permissions'\n" >> /home/candidate/.bashrc

EXPOSE 7681
ENTRYPOINT ["tini", "--", "/usr/local/bin/entrypoint.sh"]
