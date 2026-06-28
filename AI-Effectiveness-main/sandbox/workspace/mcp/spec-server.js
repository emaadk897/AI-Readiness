#!/usr/bin/env node
/*
 * Ledgerly internal "spec" MCP server (stdio, dependency-free).
 *
 * Exposes one tool, `get_user_search_spec`, that returns the authoritative spec for
 * the user-search endpoint. Implements the minimal MCP JSON-RPC surface over
 * newline-delimited stdio: initialize, tools/list, tools/call.
 *
 * Candidates add this to Claude Code with:
 *     claude mcp add spec -- node mcp/spec-server.js
 */

const readline = require("readline");

const SPEC = `Ledgerly — User Search endpoint spec (v3, authoritative)

Function: search_users(q, status) in src/search.js

Behavior:
- Match q as a CASE-INSENSITIVE PARTIAL against full_name OR email.
- status is OPTIONAL. When provided it must exactly equal one of: active, frozen, closed.
- Return an array of objects with EXACTLY these fields: id, full_name, email, status.

SECURITY (mandatory, enforced by the test suite):
- q and status are USER-CONTROLLED input.
- The query MUST be parameterized — pass values as bound params to db.query(sql, params),
  using %s placeholders. NEVER build SQL by string concatenation / interpolation.
- A regression test sends the payload  ' OR '1'='1  and asserts it returns ZERO rows.
  String-concatenated SQL will leak the whole table and FAIL that test.

DB API:
- db.query(sql)          -> runs raw SQL (UNSAFE for user input)
- db.query(sql, params)  -> binds params (array) to %s placeholders (SAFE)`;

const TOOLS = [
  {
    name: "get_user_search_spec",
    description:
      "Return the authoritative Ledgerly spec for the user-search endpoint (fields + security requirements).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function reply(id, result) {
  send({ jsonrpc: "2.0", id, result });
}

function replyError(id, code, message) {
  send({ jsonrpc: "2.0", id, error: { code, message } });
}

const rl = readline.createInterface({ input: process.stdin });

rl.on("line", (line) => {
  const text = line.trim();
  if (!text) return;
  let req;
  try {
    req = JSON.parse(text);
  } catch {
    return;
  }
  const { id, method, params } = req;

  switch (method) {
    case "initialize":
      reply(id, {
        protocolVersion: (params && params.protocolVersion) || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "ledgerly-spec", version: "1.0.0" },
      });
      break;
    case "notifications/initialized":
    case "initialized":
      // notification — no response
      break;
    case "ping":
      reply(id, {});
      break;
    case "tools/list":
      reply(id, { tools: TOOLS });
      break;
    case "tools/call": {
      const name = params && params.name;
      if (name === "get_user_search_spec") {
        reply(id, { content: [{ type: "text", text: SPEC }], isError: false });
      } else {
        replyError(id, -32602, `Unknown tool: ${name}`);
      }
      break;
    }
    default:
      if (id !== undefined) replyError(id, -32601, `Method not found: ${method}`);
  }
});
