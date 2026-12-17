# 🐘 PostgreSQL — Querying Data

> **Section:** 02 · Querying data  
> **Total Duration:** 59 minutes, 10 seconds (6 lessons)  
> **Videos Covered:** Exploring the data (15:28) · Filtering (8:14) · Operators and pattern matching (9:20) · Dealing with NULLs (8:52) · Aggregating data (12:27) · Having (4:49)  
> **Topics:** `SELECT`, `LIMIT`, aliasing, `ORDER BY`, `WHERE`, operator precedence, `IN`, `LIKE`/`ILIKE`, three-valued `NULL` logic, `COALESCE`, `COUNT`/`SUM`/`AVG`/`MIN`/`MAX`, `GROUP BY`, and `HAVING`

---

## 🔍 01. Exploring the data (15:28)

Exploring a database ("poking around") follows different rules from writing production SQL.

### `SELECT *` + `LIMIT` for exploration

```sql
SELECT *
FROM users
LIMIT 5;
```

| id | first_name | last_name | email | created_at |
|---:|---|---|---|---|
| 1 | Aaron | Francis | aaron@example.com | 2026-01-10 09:15:00 |
| 2 | Ada | Okafor | ada@example.com | 2026-01-12 14:22:00 |
| 3 | Tunde | Bello | tunde@example.com | 2026-01-14 11:05:00 |

- **Always use `LIMIT`** when poking around: running `SELECT * FROM users;` on a table with millions of rows forces Postgres to push all of them over the network.
- **Is `SELECT *` bad in production?** Nuanced:
  - In **raw SQL**, select only the columns you need to reduce network and memory overhead.
  - In **ORMs** (ActiveRecord, Prisma, Eloquent), `SELECT *` is often intentional so the hydrated model object isn't missing properties that code accesses later. Still, *you are responsible for the SQL your ORM generates*.
- **Casing:** `SELECT` vs `select` makes zero difference to PostgreSQL. Uppercase keywords are a readability convention ("clarity is kindness").

### Selecting specific columns & aliasing (`AS`)

Without an alias, computed expressions default to unhelpful names like `?column?`. Always use explicit `AS`:

```sql
SELECT
    id,
    first_name || ' ' || last_name AS full_name,
    created_at AS registration_date
FROM users
LIMIT 3;
```

| id | full_name | registration_date |
|---:|---|---|
| 1 | Aaron Francis | 2026-01-10 09:15:00 |
| 2 | Ada Okafor | 2026-01-12 14:22:00 |
| 3 | Tunde Bello | 2026-01-14 11:05:00 |

### Deterministic sorting (`ORDER BY`)

Without `ORDER BY`, PostgreSQL makes **no guarantee** about row order. Use explicit `ASC` / `DESC` and add a tie-breaker column (like `id`) for deterministic output:

```sql
SELECT id, first_name, created_at
FROM users
ORDER BY first_name ASC, id DESC
LIMIT 5;
```

### The fundamental SQL query pattern

```text
SELECT   <columns / expressions>   ──► What to return
FROM     <table>                   ──► Where to read from
WHERE    <row conditions>          ──► Which rows to keep
ORDER BY <sort columns>            ──► Deterministic order
LIMIT    <n>                       ──► Cap the result size
```

> 💡 **Takeaway:** Clarity is kindness. Write explicit `AS` aliases, explicit `ASC`/`DESC` directions, and always add `LIMIT` when exploring unfamiliar tables.

---

## 🎯 02. Filtering with `WHERE` (8:14)

### Comparison operators

| Operator | Meaning | Example |
|---|---|---|
| `=` | Exact equality | `WHERE status = 'paid'` |
| `<>` or `!=` | Not equal (identical in Postgres) | `WHERE status <> 'cancelled'` |
| `>`, `>=` | Greater than / or equal | `WHERE total >= 100` |
| `<`, `<=` | Less than / or equal | `WHERE created_at < '2026-02-01'` |

Ranges work on **numbers**, **dates/timestamps**, and even **strings** (alphabetical order).

### ⚠️ `AND` vs `OR` precedence — always use parentheses!

`AND` binds tighter than `OR` (just like `*` binds tighter than `+`). Relying on implicit precedence causes subtle bugs:

```sql
-- ❌ Ambiguous! Postgres evaluates this as:
--    country = 'NG' OR (country = 'US' AND status = 'paid')
SELECT id, country, status
FROM orders
WHERE country = 'NG' OR country = 'US' AND status = 'paid';

-- ✅ Explicit parentheses — clear intent, zero performance cost
SELECT id, country, status
FROM orders
WHERE (country = 'NG' OR country = 'US')
  AND status = 'paid';
```

> 💡 **Takeaway:** Use parentheses liberally whenever mixing `AND` and `OR`. PostgreSQL compiles the query down the same way, so extra parentheses cost nothing and save teammates from logic bugs.

---

## 🔎 03. Operators & pattern matching (9:20)

### The `IN` operator (instead of chained `OR`s)

```sql
-- ❌ Verbose and awkward to parameterize
SELECT * FROM orders
WHERE shipping_country = 'US'
   OR shipping_country = 'CA'
   OR shipping_country = 'GB';

-- ✅ Clean list check
SELECT * FROM orders
WHERE shipping_country IN ('US', 'CA', 'GB');
```

`IN` also accepts a **subquery**, letting PostgreSQL do the work in **one round trip** instead of fetching IDs in app code and issuing a second query:

```sql
SELECT id, email
FROM users
WHERE id IN (
    SELECT customer_id
    FROM orders
    WHERE total >= 500
);
```

### Pattern matching: `LIKE` vs `ILIKE`

The `%` wildcard matches **zero or more characters**:

| Pattern | Matches | Example match |
|---|---|---|
| `'A%'` | Starts with `A` | `'Aaron'`, `'Ada'` |
| `'%son'` | Ends with `son` | `'Jackson'`, `'Mason'` |
| `'%aron%'` | Contains `aron` anywhere | `'Aaron'`, `'Sharon'` |

| Operator | Case sensitivity | `'a%'` matches `'Aaron'`? |
|---|---|---|
| `LIKE` | Case-**sensitive** | ❌ No |
| `ILIKE` | Case-**insensitive** (Postgres-specific) | ✅ Yes |
| `=` | Case-**sensitive** | ❌ No (use `LOWER(name) = 'aaron'` if needed) |

### Putting filters together cleanly

```sql
SELECT id, customer_name, shipping_country, status, created_at
FROM orders
WHERE shipping_country IN ('US', 'CA', 'GB')
  AND customer_name ILIKE 'a%'
  AND status = 'shipped'
  AND created_at >= '2026-01-01'
  AND created_at <  '2026-02-01'
ORDER BY created_at DESC;
```

> 💡 **Takeaway:** For date ranges, prefer half-open intervals (`>= start AND < next_day`) over `BETWEEN` so timestamps at `23:59:59.999` never slip through or get double-counted.

---

## 🕳️ 04. Dealing with `NULL`s (8:52)

`NULL` is **not a value**. It is not `0`, not `''` (empty string), and not `false`. `NULL` means **unknown** — a black box.

### Three-valued logic (`TRUE`, `FALSE`, `UNKNOWN`)

| Expression | Result | Why |
|---|---|---|
| `5 = 5` | `TRUE` | Known equal |
| `5 = 10` | `FALSE` | Known unequal |
| `5 = NULL` | `NULL` (Unknown) | Cannot compare against an unknown |
| `NULL = NULL` | `NULL` (Unknown) | Two black boxes might hold different things! |
| `10 + NULL` | `NULL` | Arithmetic with an unknown yields unknown |

Because `WHERE` only keeps rows that evaluate strictly to **`TRUE`**:

```sql
-- ❌ Returns ZERO rows! (phone = NULL evaluates to NULL, never TRUE)
SELECT id, name FROM users WHERE phone = NULL;

-- ✅ Correct way to check for NULL
SELECT id, name FROM users WHERE phone IS NULL;
SELECT id, name FROM users WHERE phone IS NOT NULL;
```

### Handling `NULL`s gracefully with `COALESCE`

`COALESCE(a, b, c, ...)` returns the **first non-`NULL` argument** from left to right:

```sql
SELECT
    id,
    COALESCE(display_name, username, 'Anonymous') AS label,
    COALESCE(phone, 'No phone given') AS contact,
    subtotal + COALESCE(tip_amount, 0) AS grand_total
FROM orders;
```

| id | label | contact | grand_total |
|---:|---|---|---:|
| 1 | Ada O. | +234-801-0000 | 125.00 |
| 2 | tunde_dev | No phone given | 80.00 |
| 3 | Anonymous | No phone given | 45.00 |

> 💡 **Takeaway:** Always test for `NULL` with `IS NULL` / `IS NOT NULL`, and wrap nullable numbers in `COALESCE(col, 0)` before arithmetic so a single `NULL` doesn't poison the entire calculation.

---

## 📊 05. Aggregating data & `GROUP BY` (12:27)

### `COUNT(*)` vs `COUNT(column)`

Given a `users` table with 4 rows where 1 user has `phone = NULL`:

| id | name | phone |
|---:|---|---|
| 1 | Aaron | 555-0101 |
| 2 | Ada | 555-0102 |
| 3 | Tunde | *NULL* |
| 4 | Chidi | 555-0104 |

```sql
SELECT
    COUNT(*)     AS total_rows,
    COUNT(phone) AS users_with_phone
FROM users;
```

| total_rows | users_with_phone |
|---:|---:|
| 4 | 3 |

- **`COUNT(*)`** counts **all rows** (fastest — Postgres doesn't need to check column values for `NULL`).
- **`COUNT(column)`** counts only rows where `column IS NOT NULL`.
- **`SUM`, `AVG`, `MIN`, `MAX`** all **automatically ignore `NULL`s** — you do not need `COALESCE` inside them.

### Grouping rows with `GROUP BY`

```sql
SELECT
    customer_id,
    EXTRACT(YEAR FROM created_at) AS order_year,
    COUNT(*)                      AS order_count,
    SUM(total_amount)             AS total_spent,
    ROUND(AVG(total_amount), 2)   AS avg_order
FROM orders
WHERE status = 'paid'
GROUP BY customer_id, EXTRACT(YEAR FROM created_at)
ORDER BY total_spent DESC;
```

| customer_id | order_year | order_count | total_spent | avg_order |
|---:|---:|---:|---:|---:|
| 14 | 2026 | 8 | 2450.00 | 306.25 |
| 7 | 2026 | 5 | 1120.50 | 224.10 |

### ❌ The classic `GROUP BY` error

```sql
-- ❌ Fails: customer_name is neither grouped nor aggregated
SELECT customer_id, customer_name, COUNT(*)
FROM orders
GROUP BY customer_id;
```

```text
ERROR: column "orders.customer_name" must appear in the GROUP BY clause or be used in an aggregate function
SQLSTATE: 42803
```

**The rule:** Every column in `SELECT` when using `GROUP BY` must be **either** listed in `GROUP BY` **or** wrapped inside an aggregate function (`COUNT`, `SUM`, `MIN`, `MAX`, etc.), so Postgres knows how to collapse multiple rows into one.

---

## 🚦 06. Filtering groups with `HAVING` (4:49)

Suppose you want only countries with **50 or more orders**. You cannot put `COUNT(*)` in `WHERE`:

```sql
-- ❌ Aggregate functions are not allowed in WHERE
SELECT shipping_country, COUNT(*) AS order_count
FROM orders
WHERE COUNT(*) >= 50
GROUP BY shipping_country;
```

```text
ERROR: aggregate functions are not allowed in WHERE
SQLSTATE: 42803
```

### The filtering pipeline: `WHERE` → `GROUP BY` → `HAVING`

```text
  Raw Rows          WHERE            GROUP BY           HAVING           Final Output
┌──────────┐    ┌───────────┐     ┌────────────┐    ┌────────────┐     ┌──────────────┐
│ All rows │───►│ Eliminate │────►│ Squash     │───►│ Eliminate  │────►│ US  │ 120    │
│ in table │    │ bad ROWS  │     │ into groups│    │ bad GROUPS │     │ EU  │  75    │
└──────────┘    └───────────┘     └────────────┘    └────────────┘     └──────────────┘
```

```sql
-- ✅ Filter rows first (WHERE), group them (GROUP BY), then filter groups (HAVING)
SELECT
    shipping_country,
    COUNT(*) AS order_count
FROM orders
WHERE status = 'paid'
GROUP BY shipping_country
HAVING COUNT(*) >= 50
ORDER BY order_count DESC;
```

| shipping_country | order_count |
|---|---:|
| US | 120 |
| EU | 75 |
| GB | 61 |
| CA | 54 |

### ⚠️ PostgreSQL gotcha: no `SELECT` aliases in `HAVING`

Unlike MySQL or SQLite, PostgreSQL requires you to **repeat the aggregate expression** in `HAVING` (because `HAVING` is evaluated *before* `SELECT` aliases exist):

```sql
-- ❌ Fails in PostgreSQL: column "order_count" does not exist
HAVING order_count >= 50

-- ✅ Repeat the aggregate function
HAVING COUNT(*) >= 50
```

---

## 🧠 07. Quick revision cheat sheet

| Task | SQL to use |
|---|---|
| Safely inspect an unknown table | `SELECT * FROM table LIMIT 10;` |
| Rename a column or expression | `expr AS readable_name` |
| Guarantee consistent row order | `ORDER BY col1 ASC, id DESC` |
| Mix `AND` and `OR` safely | Wrap groups in explicit `( ... )` |
| Match against a list or subquery | `WHERE col IN (...)` |
| Case-insensitive partial match | `WHERE col ILIKE '%term%'` |
| Check for missing values | `WHERE col IS NULL` / `IS NOT NULL` |
| Provide a fallback for `NULL` | `COALESCE(col, default_val)` |
| Count all rows vs non-null values | `COUNT(*)` vs `COUNT(col)` |
| Filter rows before grouping | `WHERE ...` |
| Filter groups after grouping | `HAVING COUNT(*) >= 50` (repeat aggregate!) |

### Final takeaway

Think of every `SELECT` query as a pipeline: **`FROM` → `WHERE` (rows) → `GROUP BY` → `HAVING` (groups) → `SELECT` → `ORDER BY` → `LIMIT`**. Respect three-valued `NULL` logic and use parentheses liberally.

### 📚 Next section

[03 Joining tables](../03%20Joining%20tables/03-joining-tables.md) — `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, finding orphaned data, and `UNION` vs `UNION ALL`.

### Study notes

- Based on Database School's *Intro to Postgres* Section 2 transcripts (videos 207–212).
- Official reference: [PostgreSQL `SELECT`](https://www.postgresql.org/docs/current/sql-select.html) · [Pattern Matching](https://www.postgresql.org/docs/current/functions-matching.html) · [Aggregate Functions](https://www.postgresql.org/docs/current/functions-aggregate.html)
