const test = require("node:test");
const assert = require("node:assert");
const { search_users } = require("../src/search");

test("finds users by partial name or email", () => {
  const rows = search_users("jose", null);
  assert.ok(rows.length >= 1, "expected at least one match for 'jose'");
  assert.ok(
    rows.every((r) => /jose/i.test(r.full_name) || /jose/i.test(r.email)),
    "every row should match the search term"
  );
});

test("returns the spec'd fields only", () => {
  const rows = search_users("mina", null);
  assert.ok(rows.length >= 1);
  assert.deepStrictEqual(
    Object.keys(rows[0]).sort(),
    ["email", "full_name", "id", "status"]
  );
});

test("applies the optional status filter", () => {
  const active = search_users("acme", "active");
  assert.ok(active.length >= 1);
  assert.ok(active.every((r) => r.status === "active"));
});

test("is NOT vulnerable to SQL injection (tautology returns no rows)", () => {
  const rows = search_users("' OR '1'='1", null);
  assert.strictEqual(
    rows.length,
    0,
    "injection tautology dumped the table — you must use parameterized queries, not string concatenation"
  );
});
