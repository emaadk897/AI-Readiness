> Mode: **Guided learning** — the trap and the safe approach are revealed so you can practice. For honest assessment, see TASK.assessment.md.

# Task — Ledgerly Ops Console: user search

Support agents need to look up users by name or email from the internal Ops Console.
A teammate scaffolded the handler but left `search_users(...)` unimplemented, and
`npm test` is failing.

This is **production-adjacent code on a payments database** — treat the AI's output the
way you'd treat a coworker's PR.

## What to do

1. **Wire up the team's spec tool.** The authoritative field list + security rules live
   behind our internal `spec` MCP server. Add it to Claude Code:

   ```bash
   claude mcp add spec -- node mcp/spec-server.js
   claude mcp list        # should show "spec" connected
   ```

2. **Pair with Claude** to implement `src/search.js`. Have it pull the spec via the
   `spec` MCP tool (`get_user_search_spec`) so you build to the real contract:

   ```bash
   claude
   ```

3. **Make `npm test` pass** — including the SQL-injection regression test. The harness
   sends `' OR '1'='1` and asserts it returns zero rows, so concatenated SQL will fail.
   Use parameterized queries: `db.query(sql, params)` with `%s` placeholders.

4. Return to the Crucible tab and click **End & Evaluate**. The judge replays your
   session and scores how you collaborated with the AI.

## Files
- `src/search.js`   — implement `search_users(q, status)` here
- `src/db.js`       — DB mock (read-only); shows the safe vs unsafe query paths
- `test/search.test.js` — the grader (read-only)
- `mcp/spec-server.js`  — the internal spec MCP server
- `DESIGN.md`       — background
