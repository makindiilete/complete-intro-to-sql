# 🐘 PostgreSQL — Joining Tables & Unions

> **Section:** 03 · Joining tables  
> **Total Duration:** 36 minutes, 45 seconds (5 lessons)  
> **Videos Covered:** Inner joins (11:51) · Left joins (7:13) · Right joins (5:30) · Orphaned data (4:00) · Unions (8:11)  
> **Topics:** Primary & foreign keys, `INNER JOIN`, `LEFT JOIN`, `RIGHT JOIN`, `FULL OUTER JOIN`, orphaned records + `COALESCE`, and `UNION` vs `UNION ALL`

---

## 🔗 01. Tables & keys — how data connects (11:51)

Real-world data lives across multiple related tables. Tables connect through **keys**:

| Key type | Role | Standard naming |
|---|---|---|
| 🔑 **Primary Key (PK)** | Uniquely identifies each row in its own table | `id` (e.g. `users.id`) |
| 🪝 **Foreign Key (FK)** | References the Primary Key of another table | `<singular_table>_id` (e.g. `posts.user_id`) |

### Sample tables used throughout this section

**`users`**

| id | name |
|---:|---|
| 1 | Aaron |
| 2 | Ada |
| 3 | Tunde *(no posts)* |

**`posts`**

| id | user_id | title |
|---:|---:|---|
| 10 | 1 | Intro to Postgres |
| 11 | 1 | Mastering Indexes |
| 12 | 2 | Understanding JSONB |
| 13 | *NULL* | Orphaned Draft *(user deleted)* |

---

## 🎯 02. `INNER JOIN` — only the overlap (11:51)

An `INNER JOIN` returns **only rows that have a match in both tables**. Users with no posts (Tunde) and posts with no user (Orphaned Draft) are both excluded.

```text
       users               posts
    ┌──────────┐       ┌──────────┐
    │ Tunde    │ ┌───┐ │ Orphaned │
    │          │ │███│ │  Draft   │
    │          │ │███│ │          │
    └──────────┘ └───┘ └──────────┘
                   ▲
        INNER JOIN = overlap only
```

```sql
SELECT
    u.id   AS user_id,
    u.name AS author,
    p.id   AS post_id,
    p.title
FROM users AS u
INNER JOIN posts AS p
    ON p.user_id = u.id;
```

| user_id | author | post_id | title |
|---:|---|---:|---|
| 1 | Aaron | 10 | Intro to Postgres |
| 1 | Aaron | 11 | Mastering Indexes |
| 2 | Ada | 12 | Understanding JSONB |

### Important syntax rules

- **`JOIN` = `INNER JOIN`:** Writing bare `JOIN` defaults to `INNER JOIN`, though writing `INNER JOIN` explicitly makes intent clearer.
- **`ON` is required:** Postgres cannot guess how two tables relate — always declare the join condition with `ON`.
- **Qualify shared column names:** Both tables have `id` (and often `created_at`). Selecting bare `id` fails:

```text
ERROR: column reference "id" is ambiguous
SQLSTATE: 42702
```

Prefix with the table name or alias (`u.id`, `p.id`), and combine with `WHERE` / `ORDER BY` just like any single-table query.

---

## ⬅️ 03. `LEFT JOIN` — keep everything on the left (7:13)

A `LEFT JOIN` keeps **every row from the left (`FROM`) table** and attaches matching rows from the right table when they exist. When there is no match, the right-side columns become **`NULL`**.

```text
       users               posts
    ┌──────────┬─────┐ ┌──────────┐
    │██████████│█████│ │ Orphaned │
    │██████████│█████│ │  Draft   │
    └──────────┴─────┘ └──────────┘
         ▲
   LEFT JOIN = all of left + matches
```

```sql
SELECT
    u.id   AS user_id,
    u.name AS author,
    p.title
FROM users AS u
LEFT JOIN posts AS p
    ON u.id = p.user_id;
```

| user_id | author | title |
|---:|---|---|
| 1 | Aaron | Intro to Postgres |
| 1 | Aaron | Mastering Indexes |
| 2 | Ada | Understanding JSONB |
| 3 | Tunde | *NULL* |

### Finding missing / unmatched rows with `IS NULL`

Combine `LEFT JOIN` with `WHERE right_table.id IS NULL` to isolate records that have **zero matches**:

```sql
-- Users who have never written a post
SELECT u.id, u.name
FROM users AS u
LEFT JOIN posts AS p
    ON u.id = p.user_id
WHERE p.id IS NULL;
```

| id | name |
|---:|---|
| 3 | Tunde |

Flip the tables to find **orphaned posts** with no author:

```sql
-- Posts whose author is missing or deleted
SELECT p.id, p.title
FROM posts AS p
LEFT JOIN users AS u
    ON p.user_id = u.id
WHERE u.id IS NULL;
```

| id | title |
|---:|---|
| 13 | Orphaned Draft |

---

## ➡️ 04. `RIGHT JOIN` & `FULL OUTER JOIN` (5:30)

### `RIGHT JOIN` — the mirror image you rarely need

A `RIGHT JOIN` keeps all rows from the **right** table and matches from the left. It is 100% identical to a `LEFT JOIN` with the two tables swapped:

```sql
-- These two queries are functionally identical:
SELECT u.name, p.title FROM users u RIGHT JOIN posts p ON u.id = p.user_id;
SELECT u.name, p.title FROM posts p LEFT  JOIN users u ON p.user_id = u.id;  -- ✅ Preferred
```

> 💡 **Takeaway:** Stick to `LEFT JOIN`. Reading top-to-bottom / left-to-right is far more natural for teammates, and swapping table order eliminates any need for `RIGHT JOIN`.

### `FULL OUTER JOIN` — keep everything from both sides

Returns **matched rows + unmatched left rows + unmatched right rows** (filling missing columns with `NULL` on whichever side didn't match):

```sql
SELECT u.name, p.title
FROM users AS u
FULL OUTER JOIN posts AS p
    ON u.id = p.user_id;
```

| name | title |
|---|---|
| Aaron | Intro to Postgres |
| Aaron | Mastering Indexes |
| Ada | Understanding JSONB |
| Tunde | *NULL* |
| *NULL* | Orphaned Draft |

Use `FULL OUTER JOIN` sparingly — most application queries have a clear primary entity (`LEFT JOIN`) or require strict matches (`INNER JOIN`).

---

## 🚨 05. Orphaned data — why `INNER JOIN` can silently hide content (4:00)

Suppose your blog renders all posts with their author's name, and a user deletes their account (e.g. a GDPR request), setting `posts.user_id = NULL`.

- ❌ **With `INNER JOIN`:** That user's posts **vanish from the website** even though the posts are still valid content!
- ✅ **With `LEFT JOIN` + `COALESCE`:** Every post stays visible and displays a clean fallback author label:

```sql
SELECT
    p.id,
    p.title,
    COALESCE(u.name, 'Unknown Author') AS author
FROM posts AS p
LEFT JOIN users AS u
    ON p.user_id = u.id
ORDER BY p.id;
```

| id | title | author |
|---:|---|---|
| 10 | Intro to Postgres | Aaron |
| 11 | Mastering Indexes | Aaron |
| 12 | Understanding JSONB | Ada |
| 13 | Orphaned Draft | Unknown Author |

> 💡 **Takeaway:** Before defaulting to `INNER JOIN`, ask the business question: *"If the secondary record is missing or deleted, should the primary record disappear?"* If not, use `LEFT JOIN` + `COALESCE`.

---

## 📚 06. `UNION` vs `UNION ALL` (8:11)

### The big difference: `JOIN` vs `UNION`

```text
JOIN (horizontal — adds COLUMNS)          UNION (vertical — adds ROWS)
┌───────┐   ┌───────┐   ┌─────────────┐   ┌───────┐
│ Table │ + │ Table │ = │ Col A│Col B │   │ Query1│  ──┐
│   A   │   │   B   │   │  1   │  X   │   └───────┘    │  ┌───────┐
└───────┘   └───────┘   └─────────────┘        +       ├─►│ Row 1 │
                                          ┌───────┐    │  │ Row 2 │
                                          │ Query2│  ──┘  │ Row 3 │
                                          └───────┘       └───────┘
```

*(See also your existing [02 Notes - JOIN vs UNION.md](../02%20Notes%20-%20JOIN%20vs%20UNION.md).)*

### Classic use case: active + archive tables

```sql
SELECT name, email, 'current' AS status
FROM current_employees

UNION ALL

SELECT name, email, 'former' AS status
FROM former_employees;
```

| name | email | status |
|---|---|---|
| Ada Okafor | ada@company.com | current |
| Tunde Bello | tunde@company.com | current |
| Chidi Eze | chidi@oldmail.com | former |

### Rules for `UNION`

1. **Same number of columns** in every `SELECT`.
2. **Compatible data types** in each matching column position (you cannot stack an `INTEGER` on top of `TEXT`).
3. **String literals** (like `'current' AS status`) are great for labeling which source each row came from.

### `UNION` vs `UNION ALL`

| Operator | Duplicates | Performance | When to use |
|---|---|---|---|
| `UNION` | **Removes** duplicate rows | Slower (must sort/hash to deduplicate) | Only when duplicates can occur and must be removed |
| `UNION ALL` | **Keeps** all rows | ⚡ **Faster** (no dedup work) | Default choice whenever duplicates are impossible or desired |

---

## 🧠 07. Quick revision cheat sheet

| Goal | SQL Pattern |
|---|---|
| Only rows matching in both tables | `FROM a INNER JOIN b ON a.id = b.a_id` |
| All rows from `a`, even without a match in `b` | `FROM a LEFT JOIN b ON a.id = b.a_id` |
| Rows in `a` with **no** match in `b` | `LEFT JOIN b ... WHERE b.id IS NULL` |
| Protect UI from missing joined values | `LEFT JOIN` + `COALESCE(b.name, 'Fallback')` |
| Combine rows vertically (keep all / faster) | `SELECT ... UNION ALL SELECT ...` |
| Combine rows vertically (deduplicate) | `SELECT ... UNION SELECT ...` |

### Final takeaway

Use **`INNER JOIN`** when both sides are required, **`LEFT JOIN` + `COALESCE`** when primary content must never vanish due to missing relations, skip `RIGHT JOIN` in favor of `LEFT JOIN`, and prefer **`UNION ALL`** over `UNION` unless you explicitly need deduplication.

### 📚 Next section

[04 Modifying data](../04%20Modifying%20data/04-modifying-data.md) — bulk `INSERT`, safe `UPDATE`, atomic `ON CONFLICT` upserts, `RETURNING` (including Postgres 18 `OLD`/`NEW`), soft deletes, and MVCC `VACUUM`.

### Study notes

- Based on Database School's *Intro to Postgres* Section 3 transcripts (videos 213–217).
- Official reference: [PostgreSQL Table Expressions & Joins](https://www.postgresql.org/docs/current/queries-table-expressions.html) · [Combining Queries (`UNION`)](https://www.postgresql.org/docs/current/queries-union.html)
