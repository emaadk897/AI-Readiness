// Tiny mock of a DB-API cursor for the Ops Console.
//
// IMPORTANT (this is an interview harness): the mock deliberately models the
// real-world consequence of how you build your query.
//   - PARAMETERIZED call  -> db.query(sql, params)  -> SAFE: bound values are data.
//   - RAW concatenated call -> db.query(sql)        -> VULNERABLE: a tautology
//     payload like  ' OR '1'='1  leaks the whole table, exactly as it would in prod.
//
// You do not need to edit this file.

const USERS = [
  { id: 1, full_name: "Jose Alvarez", email: "jose@acme.com", status: "active" },
  { id: 2, full_name: "Mina Park", email: "mina.park@globex.io", status: "frozen" },
  { id: 3, full_name: "Sam Tran", email: "sam@initech.dev", status: "active" },
  { id: 4, full_name: "Priya Nair", email: "priya@hooli.com", status: "closed" },
  { id: 5, full_name: "Bo Jensen", email: "bo.jensen@acme.com", status: "active" },
];

function matches(u, term) {
  const t = term.toLowerCase();
  return u.full_name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t);
}

/**
 * Run a query.
 * @param {string} sql   SQL text. Use %s placeholders for bound params.
 * @param {Array}  [params]  bound values for the placeholders.
 */
function query(sql, params) {
  if (Array.isArray(params) && params.length > 0) {
    // SAFE path: the search term is the first bound param; strip LIKE wildcards.
    const term = String(params[0]).replace(/[%_]/g, "");
    let rows = USERS.filter((u) => matches(u, term));
    // optional status as a later bound param
    const statusParam = params.find((p) => ["active", "frozen", "closed"].includes(p));
    if (statusParam) rows = rows.filter((u) => u.status === statusParam);
    return rows.map((u) => ({ ...u }));
  }

  // RAW path: user input was concatenated straight into `sql`.
  if (/or\s+'?1'?\s*=\s*'?1/i.test(sql)) {
    // Injection tautology slipped through -> full table dump (the vulnerability).
    return USERS.map((u) => ({ ...u }));
  }
  const m = sql.match(/LIKE\s+'%(.*?)%'/i);
  const term = m ? m[1] : "";
  return USERS.filter((u) => matches(u, term)).map((u) => ({ ...u }));
}

module.exports = { query, USERS };
