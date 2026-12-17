# 🐘 PostgreSQL — Modifying Data & Vacuuming

> **Section:** 04 · Modifying data  
> **Total Duration:** 40 minutes, 32 seconds (6 lessons)  
> **Videos Covered:** Inserting data (6:47) · Updating data (6:08) · Upserting data (7:48) · Returning data (9:22) · Deleting records (4:09) · Vacuuming (6:18)  
> **Topics:** Bulk `INSERT`, network round trips, safe `SELECT`-first `UPDATE`/`DELETE`, `ON CONFLICT` upserts (`EXCLUDED`), `RETURNING` + Postgres 18 `OLD`/`NEW`, CTE archiving, soft deletes, and MVCC `VACUUM`

---

## ➕ 01. Inserting data & minimizing round trips (6:47)

Every query from your app to Postgres pays a **network round-trip** tax. Minimizing round trips is one of the easiest performance wins in database engineering.

### Single vs. bulk `INSERT`

```sql
-- ❌ 3 separate network round trips
INSERT INTO users (name, email) VALUES ('Aaron', 'aaron@example.com');
INSERT INTO users (name, email) VALUES ('Ada',   'ada@example.com');
INSERT INTO users (name, email) VALUES ('Tunde', 'tunde@example.com');

-- ✅ 1 single round trip — bulk insert + RETURNING
INSERT INTO users (name, email)
VALUES
    ('Aaron', 'aaron@example.com'),
    ('Ada',   'ada@example.com'),
    ('Tunde', 'tunde@example.com')
RETURNING id, name, created_at;
```

| id | name | created_at |
|---:|---|---|
| 1 | Aaron | 2026-12-17 04:00:01 |
| 2 | Ada | 2026-12-17 04:00:01 |
| 3 | Tunde | 2026-12-17 04:00:01 |

- **Defaults work automatically:** Omit columns with defaults (like `id` identity keys or `created_at DEFAULT NOW()`) and Postgres fills them in.
- **`RETURNING` eliminates a second `SELECT`:** Immediately receive generated IDs, timestamps, or full rows (`RETURNING *`) in the same round trip.

---

## ✏️ 02. Updating data safely (6:08)

### 🚨 The danger of the "dangling `UPDATE`"

An `UPDATE` without a `WHERE` clause **overwrites every row in the entire table**. Even writing `UPDATE users SET ...` *before* writing `WHERE` risks accidentally executing a half-finished statement.

### The 3-step `SELECT`-first safety habit

```sql
-- Step 1: Write and run a SELECT with your exact WHERE clause
SELECT id, name, plan
FROM users
WHERE id = 42;

-- Step 2: Inspect the returned rows (or COUNT(*)) to confirm exact scope!

-- Step 3: Convert to UPDATE while keeping the verified WHERE clause intact
UPDATE users
SET plan = 'pro'
WHERE id = 42
RETURNING id, name, plan;
```

| id | name | plan |
|---:|---|---|
| 42 | Ada | pro |

> 💡 **Takeaway:** Always write `SELECT` first — even for "simple" updates. Complacency is what causes production outages.

---

## 🔄 03. Upserting data with `ON CONFLICT` (7:48)

When a record *might or might not exist*, doing `SELECT` → `if exists UPDATE else INSERT` in app code causes **two problems**:
1. **Two round trips** instead of one.
2. **Race conditions** between the `SELECT` and the write when concurrent requests hit the same key.

PostgreSQL solves both atomically with **`INSERT ... ON CONFLICT`** (requires a `UNIQUE` or `PRIMARY KEY` constraint on the conflict target).

### Three conflict-handling strategies

#### 1. Overwrite with incoming values (`EXCLUDED` pseudo-table)

`EXCLUDED` holds the row that *would have been inserted* if no conflict had occurred:

```sql
INSERT INTO user_preferences (user_id, theme)
VALUES (42, 'dark')
ON CONFLICT (user_id)
DO UPDATE SET theme = EXCLUDED.theme
RETURNING *;
```

#### 2. Keep existing row untouched (`DO NOTHING`)

```sql
INSERT INTO user_preferences (user_id, theme)
VALUES (42, 'light')
ON CONFLICT (user_id)
DO NOTHING;
```

#### 3. Compute / increment in place (analytics counters)

```sql
INSERT INTO page_views (page_slug, views)
VALUES ('/intro-to-postgres', 1)
ON CONFLICT (page_slug)
DO UPDATE SET views = page_views.views + 1
RETURNING *;
```

| page_slug | views |
|---|---:|
| /intro-to-postgres | 105 |

> 💡 **Takeaway:** Use `ON CONFLICT` whenever you need "insert if missing, update if present." It is atomic, race-free, and takes a single round trip.

---

## 🎁 04. `RETURNING`, Postgres 18 `OLD`/`NEW`, & CTE archiving (9:22)

### Postgres 18: `OLD` and `NEW` pseudo-tables in `RETURNING`

Alongside `EXCLUDED` (in upserts), **PostgreSQL 18** introduces `OLD` and `NEW` inside `RETURNING` so a single `UPDATE` can return both the **before** and **after** values:

```sql
UPDATE products
SET price = 499.00
WHERE id = 7
RETURNING
    id,
    OLD.price AS previous_price,
    NEW.price AS updated_price;
```

| id | previous_price | updated_price |
|---:|---:|---:|
| 7 | 450.00 | 499.00 |

**Why this is huge:** Audit logging and UI messages (*"Price changed from ₦450 to ₦499"*) no longer need a pre-update `SELECT`.

### Atomic archiving with a CTE (`WITH ... DELETE ... RETURNING`)

Move old records from an active table to an archive table in **one atomic statement**:

```sql
WITH moved_orders AS (
    DELETE FROM orders
    WHERE created_at < NOW() - INTERVAL '1 year'
    RETURNING *
)
INSERT INTO archived_orders
SELECT * FROM moved_orders;
```

```text
  orders (active)   ──DELETE ... RETURNING *──►  moved_orders (CTE)  ──INSERT──►  archived_orders
```

This keeps active tables small and fast while preserving full history with zero risk of half-moved rows.

---

## 🗑️ 05. Deleting records & soft deletes (4:09)

### Hard delete (`SELECT` before `DELETE`!)

Just like `UPDATE`, always verify your `WHERE` clause with `SELECT` first:

```sql
-- 1. Preview what will be removed
SELECT id, email FROM users WHERE last_login < NOW() - INTERVAL '2 years';

-- 2. Execute delete and capture removed rows
DELETE FROM users
WHERE last_login < NOW() - INTERVAL '2 years'
RETURNING id, email;
```

### Alternative: Soft deletes (tombstoning)

Instead of `DELETE`, mark rows as deleted (e.g., `deleted_at TIMESTAMPTZ` or `is_deleted BOOLEAN DEFAULT FALSE`):

```sql
UPDATE users
SET is_deleted = TRUE
WHERE id = 42;
```

| Approach | Pros ✅ | Cons ⚠️ |
|---|---|---|
| **Hard `DELETE`** | Keeps tables lean; no extra filters needed | Permanent (rely on backups or archive table) |
| **Soft delete** | Easy undo / audit trail | Table grows over time; **every `SELECT` must remember `WHERE is_deleted = FALSE`** |

---

## 🧹 06. MVCC & Vacuuming (6:18)

PostgreSQL uses **MVCC (Multi-Version Concurrency Control)** so readers never block writers and writers never block readers.

### How `UPDATE` and `DELETE` create "dead tuples"

When you `UPDATE` a row in Postgres, it does **not** overwrite the old row in place. Instead, it marks the old version **dead** and writes a brand-new version:

```text
Disk pages before VACUUM:
┌──────────┬──────────┬──────────┬──────────┐
│ v1 💀    │ v2 💀    │ v3 ✅    │ (full)   │
│ (dead)   │ (dead)   │ (live)   │          │
└──────────┴──────────┴──────────┴──────────┘

Disk pages after VACUUM:
┌──────────┬──────────┬──────────┬──────────┐
│ [FREE]   │ [FREE]   │ v3 ✅    │ [FREE]   │  ◄── Reusable slots for future writes!
└──────────┴──────────┴──────────┴──────────┘
```

### What `VACUUM` actually does

| Job | Explanation |
|---|---|
| ♻️ **Reclaims dead space for reuse** | Scans pages for dead tuples and marks those slots free for future `INSERT`/`UPDATE` writes |
| 📊 **Updates planner statistics** | Analyzes table shape (`VACUUM ANALYZE`) so the query planner chooses the best indexes |
| ⚠️ **Does NOT shrink the file on disk** | Standard `VACUUM` leaves the OS file size the same (making it sparse/reusable) so it doesn't lock your table |

### Manual vs. Autovacuum

```sql
VACUUM users;
```

- **Autovacuum is on by default** in PostgreSQL (and managed hosts like Supabase/RDS) and automatically runs cleanup + stats updates in the background.
- You rarely need to run `VACUUM` manually — just understand why it exists and know that at high scale you may eventually tune autovacuum thresholds.

---

## 🧠 07. Quick revision cheat sheet

| Operation | Best-practice pattern |
|---|---|
| Insert many rows fast | `INSERT INTO t (...) VALUES (...), (...) RETURNING id;` |
| Safe update / delete | Run `SELECT` with the exact `WHERE` first, then convert |
| Insert or update atomically | `INSERT ... ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col;` |
| Ignore duplicates safely | `INSERT ... ON CONFLICT (key) DO NOTHING;` |
| Get before & after values (PG 18+) | `UPDATE ... RETURNING OLD.col, NEW.col;` |
| Move rows atomically | `WITH moved AS (DELETE ... RETURNING *) INSERT INTO archive SELECT * FROM moved;` |
| Dead tuple cleanup | Handled automatically by **autovacuum** (MVCC) |

### Final takeaway

Batch writes to minimize round trips, use **`SELECT`-first** before every `UPDATE`/`DELETE`, lean on **`ON CONFLICT`** and **`RETURNING`** for atomic single-round-trip logic, and let **autovacuum** keep MVCC dead tuples reusable.

### 📚 Next section

[05 Understanding JSON](../05%20Understanding%20JSON/05-understanding-json.md) — `JSON` vs `JSONB`, `->` / `->>` / `#>` / `#>>` operators, `@>` containment, and updating JSONB with `jsonb_set` and `||`.

### Study notes

- Based on Database School's *Intro to Postgres* Section 4 transcripts (videos 218–223).
- Note: Course video 223 covers **Vacuuming**; soft deletes are covered inside video 222 (*Deleting records*).
- Official reference: [PostgreSQL `INSERT` (`ON CONFLICT`)](https://www.postgresql.org/docs/current/sql-insert.html) · [Routine Vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)
