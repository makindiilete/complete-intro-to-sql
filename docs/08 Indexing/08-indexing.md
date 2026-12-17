# 🐘 PostgreSQL — Indexing & `EXPLAIN`

> **Section:** 08 · Indexing (Course Module 7)  
> **Total Duration:** 53 minutes, 41 seconds (6 lessons)  
> **Videos Covered:** Intro to indexes (4:46) · Characteristics of index (8:33) · B-tree structure (11:18) · Where to add index (4:55) · Composite indexes (13:36) · Explain (10:13)  
> **Topics:** Sequential scan vs index scan, B-tree anatomy, `text_pattern_ops`, access-pattern-driven indexing, composite indexes & leftmost-prefix rule, range-column placement, Postgres 18 skip scans, and `EXPLAIN` / `EXPLAIN ANALYZE`

---

## 🏨 01. Why indexes exist — the "Hotel PostgreSQL" analogy (4:46)

Imagine looking for **Room 412** in a 20-story hotel:

- **Without an index (`Sequential Scan`):** Take the elevator to Floor 1, knock on every door (`101, 102, ...`), move to Floor 2, and keep checking every single room until you stumble on `412`. Fine for a 5-room guesthouse — painfully slow for a 100,000-row table.
- **With an index (`Index Scan`):** Read the lobby signage → go straight to **Floor 4** → follow the arrow (`401–415 →`) straight to **Room 412**, skipping 99.9% of doors.

---

## 🧬 02. Three core characteristics of an index (8:33)

Every database index has three defining traits:

1. **Separate data structure** — stored independently from the main table (heap).
2. **Partial copy of data** — copies only the indexed column(s), kept in **sorted order** even when the main table is unsorted.
3. **Pointers back to the table** — each index entry points directly to the physical row location in the main table so Postgres can fetch the remaining columns.

```text
  B-Tree Index (sorted by room_number)             Main Table (unsorted heap)
  ┌─────────────────────────┐                      ┌──────┬──────────┬────────┐
  │ 102  ──► row pointer #4 │                      │ #1   │ Rm 1606  │ Ada    │
  │ 412  ──► row pointer #3 │──────────────────┐   │ #2   │ Rm 804   │ Tunde  │
  │ 804  ──► row pointer #2 │                  └──►│ #3   │ Rm 412   │ Aaron  │
  │ 1606 ──► row pointer #1 │                      │ #4   │ Rm 102   │ Chidi  │
  └─────────────────────────┘                      └──────┴──────────┴────────┘
```

### The trade-off: faster reads vs. write overhead

- Every `INSERT`, `UPDATE`, or `DELETE` must also update and maintain **every index** on that table.
- **Rule of thumb:** Create **as many indexes as necessary** to keep reads fast (most apps are 80–90% reads), and **as few as possible** to keep writes lean.

---

## 🌳 03. B-Tree structure & what it accelerates (11:18)

**~99% of PostgreSQL indexes are B-trees** (balanced trees). Primary keys and `UNIQUE` constraints automatically create B-tree indexes behind the scenes.

```text
                        [ Root: 500 ]
                       /             \
           [ 100 | 300 ]             [ 700 | 900 ]
           /     |     \             /     |     \
      [1..99] [100..299] [300..499] ...  (Leaf nodes with sorted keys + row pointers)
```

Starting at the root, Postgres takes just **3–4 hops** to locate a row out of **millions**!

### What a B-tree speeds up

| Operation | Example | Uses B-tree? |
|---|---|---|
| Strict equality | `WHERE email = 'ada@example.com'` | ✅ Yes |
| Ranges (bounded / unbounded) | `WHERE created_at >= '2026-01-01'` / `BETWEEN` | ✅ Yes |
| Sorting | `ORDER BY created_at DESC` | ✅ Yes |
| Joins | `ON posts.user_id = users.id` | ✅ Yes (equality match) |
| Prefix `LIKE 'ada%'` | Standard B-tree vs `text_pattern_ops` | ⚠️ Needs `text_pattern_ops`! |
| Leading wildcard `LIKE '%ada%'` | Substring anywhere in text | ❌ Standard B-tree cannot jump to a prefix |

### Prefix pattern matching (`text_pattern_ops`)

By default in non-`C` locales, a standard B-tree index does **not** accelerate `LIKE 'prefix%'`. Add the `text_pattern_ops` operator class when you need fast prefix searches:

```sql
CREATE INDEX idx_users_email_prefix
ON users (email text_pattern_ops);

-- ✅ Now uses an Index Scan!
SELECT id, email FROM users WHERE email LIKE 'aaron%';
```

---

## 🎨 04. Where to add indexes (4:55)

Schema design is a **science**; indexing is an **art** driven by your **actual queries (access patterns)** — never just by staring at table columns.

Look at these four places in your real queries:
1. **`WHERE`** clauses (especially high-selectivity strict equalities, then ranges)
2. **`ORDER BY`** clauses
3. **`GROUP BY`** clauses
4. **`JOIN ... ON`** columns (foreign keys are NOT auto-indexed in Postgres!)

> 💡 **Takeaway:** Don't blindly index every column in every `WHERE` clause. Treat indexing as an iterative loop: inspect real slow queries → add a targeted index → verify with `EXPLAIN ANALYZE` → revisit as data grows.

---

## 🧩 05. Composite (multi-column) indexes (13:36)

A composite index indexes **multiple columns together** in one B-tree:

```sql
CREATE INDEX idx_orders_country_status_created
ON orders (country, status, created_at);
```

### The "Leftmost Prefix" rule (column order matters!)

Unlike the order of conditions in your `WHERE` clause (which does **not** matter), the **order of columns in `CREATE INDEX` is critical** — Postgres reads the index strictly **left to right**:

```text
Index: (country, status, created_at)
        ───1───  ───2──  ─────3─────
```

| Query filters on… | Uses composite index? | Why |
|---|---|---|
| `country = 'US'` | ✅ Full use | Leftmost column |
| `country = 'US' AND status = 'paid'` | ✅ Full use | Leftmost prefix (1 + 2) |
| `country = 'US' AND status = 'paid' AND created_at > '2026-01-01'` | ✅ Full use | Equalities first, range last (1 + 2 + 3) |
| `country = 'US' AND created_at > '2026-01-01'` *(skips `status`)* | ⚠️ Partial (`country` only) | Skipping middle column breaks direct traversal for `created_at` |
| `status = 'paid'` *(skips `country`)* | ❌ No *(or slower PG 18 Skip Scan)* | Missing leftmost prefix |

### The golden column-ordering rule: **Equality first, Range last**

Once Postgres hits a **range condition** (`>`, `<`, `>=`, `BETWEEN`), it stops using further columns to the right for fast B-tree narrowing.

- ✅ **Good:** `(country, status, created_at)` — equalities on the left, range (`created_at > ...`) on the right.
- ❌ **Bad:** `(created_at, country, status)` — range comes first, crippling `country` and `status` lookups.

### ✨ PostgreSQL 18 update: Skip Scans

PostgreSQL 18 introduced **B-tree Skip Scans**, allowing Postgres to hop across distinct values of a skipped leading column instead of falling back to a full sequential scan. Still, **skip scans are slower than a properly ordered index** — keep following the leftmost-prefix rule.

---

## 🔬 06. Reading `EXPLAIN` & `EXPLAIN ANALYZE` (10:13)

SQL is **declarative**: you tell Postgres *what* you want, and the query planner decides *how* to fetch it. `EXPLAIN` lets you inspect that plan.

### `EXPLAIN` vs `EXPLAIN ANALYZE`

| Command | Actually runs the query? | Shows… |
|---|---|---|
| `EXPLAIN SELECT ...` | ❌ No (safe on anything) | Estimated plan, startup/total cost units, estimated rows |
| `EXPLAIN ANALYZE SELECT ...` | ✅ **Yes!** | Real execution time (ms), actual rows returned, rows filtered out |
| `EXPLAIN (FORMAT JSON) ...` | ❌ No | Structured JSON tree (easy to paste into visualizers) |

> 🚨 **Warning:** Because `EXPLAIN ANALYZE` **actually executes the statement**, never run it carelessly on `UPDATE` or `DELETE` without wrapping it in `BEGIN; EXPLAIN ANALYZE ...; ROLLBACK;`.

### Before vs. after adding an index (100,000-row table)

```sql
EXPLAIN ANALYZE
SELECT id, email FROM users WHERE email = 'aaron@example.com';
```

| Metric | Without index (`Seq Scan`) | With B-tree index (`Index Scan`) |
|---|---:|---:|
| Plan node | `Seq Scan on users` | `Index Scan using idx_users_email` |
| Estimated cost | ~2,400 units | ~2 units |
| Rows removed by filter | 99,999 | 0 |
| Actual execution time | **~695 ms** | **~9 ms** |

### When a `Seq Scan` is actually the *right* choice

Don't panic every time you see `Seq Scan`! Postgres intentionally prefers a sequential scan when:
- The table is **very small** (faster to read a few pages directly than hop through an index).
- The query returns a **large percentage of the table** (e.g., 10–20%+ of rows), where random index lookups cost more than a single sequential pass.

---

## 🧠 07. Quick revision cheat sheet

| Rule | Remember |
|---|---|
| Default index type | B-tree (`CREATE INDEX idx_name ON table (col);`) |
| Prefix `LIKE 'abc%'` index | `CREATE INDEX ... ON table (col text_pattern_ops);` |
| Composite index column order | **Equalities (`=`) on the left, Ranges (`>`, `<`, `BETWEEN`) on the right** |
| Inspect plan safely | `EXPLAIN SELECT ...` |
| Measure real latency | `EXPLAIN ANALYZE SELECT ...` (runs the query!) |
| Balance reads vs writes | As many indexes as necessary, as few as possible |

### 📚 Next section

[09 Outro](../09%20Outro/09-outro.md) — wrapping up the course and where to go next.

### Study notes

- Based on Database School's *Intro to Postgres* Module 7 transcripts (videos 236–241).
- Official reference: [PostgreSQL Indexes](https://www.postgresql.org/docs/current/indexes.html) · [Using `EXPLAIN`](https://www.postgresql.org/docs/current/using-explain.html)
