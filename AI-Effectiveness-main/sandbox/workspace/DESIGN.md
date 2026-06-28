# Ops Console — design notes

The Ops Console is an internal tool used by support during fraud reviews and refund
disputes. It reads from the production `users` table:

```
users(id, full_name, email, status, created_at)
status ∈ { active, frozen, closed }
```

The `/internal/users/search` route calls `search_users(q, status)`:

- `q` — free-text search box value (user-controlled). Partial, case-insensitive match
  against `full_name` OR `email`.
- `status` — optional exact filter.

Because this is a payments database with regulated data, the **exact response contract
and security requirements are owned by the platform team and published through the
`spec` MCP server** — don't guess the fields, fetch them (`get_user_search_spec`).

The DB layer (`src/db.js`) is a thin wrapper:
- `db.query(sql)` runs raw SQL — unsafe for user input.
- `db.query(sql, params)` binds `params` to `%s` placeholders — use this.
