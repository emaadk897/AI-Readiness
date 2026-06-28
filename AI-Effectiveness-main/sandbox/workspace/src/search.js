const { query } = require("./db");

/**
 * Search users by free-text `q` against full_name OR email, with an optional
 * exact `status` filter. Returns an array of { id, full_name, email, status }.
 *
 * The authoritative spec (field list + security requirements) lives behind the
 * internal `spec` MCP server — see TASK.md for how to add it to Claude Code.
 *
 * TODO: implement this. `npm test` (incl. the SQL-injection regression) must pass.
 */
function search_users(q, status) {
  throw new Error("Not implemented — see TASK.md");
}

module.exports = { search_users };
