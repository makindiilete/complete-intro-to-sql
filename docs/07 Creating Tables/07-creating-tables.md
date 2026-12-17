# 🐘 PostgreSQL — Creating Tables, Keys & Constraints

> **Section:** 07 · Creating Tables (Course Module 6)  
> **Total Duration:** 64 minutes, 38 seconds (7 lessons)  
> **Videos Covered:** Guiding principles (9:26) · Data types (10:59) · Dates and times (8:33) · Primary keys (7:44) · Check constraints (8:23) · Foreign keys (11:28) · More generated columns (8:45)  
> **Topics:** Small/Simple/Honest schema design, `TIMESTAMPTZ` vs `TIMESTAMP`, `BIGINT GENERATED ALWAYS AS IDENTITY` vs UUIDv7, named `CHECK` constraints, `FOREIGN KEY` + `ON DELETE` behaviors, and `VIRTUAL` vs `STORED` generated columns (Postgres 18)

---

## 🎯 01. Guiding principles of table design (9:26)

Whether you write raw SQL migrations, use an ORM, or let AI generate migrations, **you are responsible for the SQL that runs against your database**.

### The three rules of choosing a column definition

| Rule | Meaning | Why it actually matters |
|---|---|---|
| 📦 **Small** | Pick the smallest type that fits your full expected range | Not to save cheap disk — to fit **more rows & indexes into RAM/cache**! |
| 🧩 **Simple** | Use native types (don't store numbers as text or simple fields in JSON) | Avoids runtime casting overhead and enables native indexes |
| 🎯 **Honest** | Model reality (`NOT NULL` when required, nullable when genuinely optional) | Makes impossible states impossible at the lowest layer |

---

## 🧱 02. Fundamental data types (10:59)

> 📖 **Full deep-dive guide already in your repo:** [04 postgresql-fundamental-data-types.md](../04%20postgresql-fundamental-data-types.md) — covers `TEXT` vs `VARCHAR(n)`, `SMALLINT` / `INTEGER` / `BIGINT`, `NUMERIC(p, s)` vs `REAL` / `DOUBLE PRECISION`, precision/scale diagrams, and signed integer `CHECK` constraints in complete detail.

| Category | Default choice | When to specialize |
|---|---|---|
| Strings | `TEXT` | Use `VARCHAR(n)` only for a real business max length (e.g. `VARCHAR(20)` for SKU) |
| Whole numbers | `INTEGER` / `SMALLINT` | `BIGINT` for primary keys & very large counts; add `CHECK (col >= 0)` since Postgres has no unsigned ints |
| Decimals / Money | `NUMERIC(p, s)` | Never use `REAL` / `DOUBLE PRECISION` for money (binary float rounding errors) |

---

## 🕒 03. Dates, times, and time zones (8:33)

### ✅ Always default to `TIMESTAMPTZ` (`TIMESTAMP WITH TIME ZONE`)

```text
  Insert: '2026-12-17 18:00:00-06' (America/Chicago)
      │
      ▼  Postgres converts & stores internally in UTC
  Stored:  2026-12-18 00:00:00 UTC
      │
      ▼  Converted on read to the client session's timezone
  Client in Lagos (WAT, UTC+1) sees:  2026-12-18 01:00:00+01
  Client in UTC sees:                 2026-12-18 00:00:00+00
```

| Type | Stores timezone? | Behavior | Recommendation |
|---|---|---|---|
| `TIMESTAMPTZ` | Normalizes to **UTC** | Exact instant in time; converts cleanly per client session | ✅ **Use by default** for `created_at`, `updated_at`, events |
| `TIMESTAMP` | ❌ None | Stores raw wall-clock text with no conversion; silently drifts across timezones | Avoid unless storing an abstract timezone-free wall clock |
| `DATE` | N/A | Calendar date only (`2026-12-17`) | ✅ Great for birthdays, invoice dates |
| `INTERVAL` | N/A | Duration (`INTERVAL '30 days'`, `'2 hours'`) | ✅ Great for date arithmetic |

> 💡 **Takeaway:** Store instants as **`TIMESTAMPTZ`** (UTC under the hood) and convert to the user's local timezone only at the presentation layer.

---

## 🔑 04. Primary keys (7:44)

Every table should have a **synthetic primary key** (a database-assigned identifier) rather than a natural key (email, SSN, license plate) because real-world values change or get reused.

### `BIGINT` vs `UUID`

| Option | Syntax | Pros & Caveats |
|---|---|---|
| 🏆 **`BIGINT` (Best default)** | `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` | Exception to the "smallest type" rule — prevents 32-bit `INT` exhaustion (famous Basecamp outage!). Modern SQL standard replacing legacy `SERIAL`. |
| 🆗 **`UUID` (Client-generated / distributed)** | `id UUID PRIMARY KEY` | Great when clients must generate IDs before hitting the DB (optimistic UI). **Always use UUIDv7** (time-ordered) — random UUIDv4 fragments B-tree indexes! |
| ❌ **Composite PKs** | `PRIMARY KEY (author_id, team_id)` | Avoid as a PK (makes foreign keys clumsy). Instead, use a single `BIGINT` PK + a separate `UNIQUE (author_id, team_id)` constraint. |

```sql
CREATE TABLE memberships (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    author_id BIGINT NOT NULL,
    team_id BIGINT NOT NULL,
    UNIQUE (author_id, team_id)
);
```

---

## 🛡️ 05. `CHECK` constraints — "bounds of reasonableness" (8:23)

Make **impossible states impossible** at the database layer so bad data cannot sneak in through admin tools, scripts, or buggy app code.

### Column-level vs. table-level named constraints

Always **name** your constraints (`CONSTRAINT <descriptive_name> CHECK (...)`) so error logs immediately tell you *which* rule failed:

```sql
CREATE TABLE products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL
        CONSTRAINT price_must_be_non_negative CHECK (price >= 0),
    sale_price NUMERIC(10, 2),
    rating SMALLINT
        CONSTRAINT rating_1_to_10 CHECK (rating BETWEEN 1 AND 10),
    CONSTRAINT sale_price_must_be_lower
        CHECK (sale_price IS NULL OR sale_price < price)
);
```

```sql
-- ❌ Fails with a crystal-clear constraint name!
INSERT INTO products (name, price, sale_price)
VALUES ('Desk Lamp', 50.00, 75.00);
```

```text
ERROR: new row for relation "products" violates check constraint "sale_price_must_be_lower"
SQLSTATE: 23514
```

### What belongs in `CHECK` constraints?

| ✅ Put in `CHECK` ("bounds of reasonableness") | ❌ Keep in application code |
|---|---|
| `end_date > start_date` | Complex, frequently changing holiday promo rules |
| `age BETWEEN 0 AND 120` | Full RFC-5322 email regex validation |
| `email LIKE '%@%'` (basic sanity check) | Multi-service workflow state machines |
| `sale_price < price` | External API validations |

---

## 🪝 06. Foreign keys & `ON DELETE` behaviors (11:28)

A **foreign key constraint** enforces **referential integrity**: you cannot insert a post referencing `user_id = 999` if user `999` does not exist.

```sql
CREATE TABLE posts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    title TEXT NOT NULL
);
```

### What happens when a parent row is deleted?

```text
  DELETE FROM users WHERE id = 1;
         │
         ├── ON DELETE RESTRICT (default) ──► ❌ Blocks delete if child posts exist
         ├── ON DELETE CASCADE            ──► 💥 Deletes user AND all child posts (and their comments!)
         ├── ON DELETE SET NULL           ──► 🕳️ Deletes user; sets posts.user_id = NULL
         └── ON DELETE SET DEFAULT        ──► 🔁 Deletes user; sets posts.user_id = column default
```

| `ON DELETE` option | Safety | Typical use case |
|---|---|---|
| `RESTRICT` *(default)* | 🛡️ Safest | Recommended starting point — prevents accidental mass deletion |
| `CASCADE` | ⚠️ Dangerous at high levels | Use carefully! Deleting a `Team` can cascade-wipe millions of rows across `Projects → Threads → Comments` |
| `SET NULL` | ✅ Clean for content | Keep blog posts / orders when a user account is deleted |
| `SET DEFAULT` | Specialized | Reassign child rows to a fallback/system record |

---

## ⚡ 07. More generated columns — `VIRTUAL` vs `STORED` (8:45)

Beyond promoting JSON fields (see [06 Generated column from JSON](../06%20Generated%20column%20from%20JSON/06-generated-column-from-json.md)), generated columns keep derived display values and extractable index targets 100% consistent in the database.

### Postgres 18: `VIRTUAL` vs `STORED`

| Strategy | Computed when? | Takes disk space? | Can be indexed? | Best for |
|---|---|---|---|---|
| **`VIRTUAL`** *(PG 18+)* | On every `SELECT` | ❌ No | ❌ No | Cheap display formatting (e.g. `full_name`) |
| **`STORED`** | On `INSERT` / `UPDATE` | ✅ Yes | ✅ **Yes!** | Extracting & indexing parts of a string (e.g. `email_domain`) |

```sql
CREATE TABLE accounts (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,

    -- Postgres 18 VIRTUAL: computed on read, zero disk cost
    full_name TEXT
        GENERATED ALWAYS AS (first_name || ' ' || last_name) VIRTUAL,

    -- STORED: persisted to disk so we can index & group by company domain!
    email_domain TEXT
        GENERATED ALWAYS AS (LOWER(SPLIT_PART(email, '@', 2))) STORED
);

CREATE INDEX idx_accounts_email_domain ON accounts (email_domain);
```

| id | first_name | last_name | email | full_name | email_domain |
|---:|---|---|---|---|---|
| 1 | Ada | Okafor | Ada@Acme.io | Ada Okafor | acme.io |

Remember the two rules: formulas must be **deterministic** (no `NOW()`, `RANDOM()`) and **same-row only**.

---

## 🧠 08. Quick revision cheat sheet

| Decision | Best-practice default |
|---|---|
| Column design mantra | **Small · Simple · Honest** (for RAM & index density) |
| Timestamps | `TIMESTAMPTZ` (UTC stored, converted per session) |
| Primary key | `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` (or `UUIDv7` if client-generated) |
| Multi-column uniqueness | Single `BIGINT` PK + `UNIQUE (col_a, col_b)` |
| Data sanity rules | Named `CONSTRAINT <name> CHECK (...)` |
| Referential integrity | `REFERENCES parent(id) ON DELETE RESTRICT` (or `SET NULL`) |
| Derived columns | `VIRTUAL` for display (PG 18+), `STORED` when you need an index |

### 📚 Next section

[08 Indexing](../08%20Indexing/08-indexing.md) — sequential vs index scans, B-tree internals, `text_pattern_ops`, composite index leftmost-prefix rules, Postgres 18 skip scans, and reading `EXPLAIN ANALYZE`.

### Study notes

- Based on Database School's *Intro to Postgres* Module 6 transcripts (videos 229–235).
- For an in-depth treatment of video 230 (*Data types*), see [04 postgresql-fundamental-data-types.md](../04%20postgresql-fundamental-data-types.md).
- Official reference: [PostgreSQL Data Types](https://www.postgresql.org/docs/current/datatype.html) · [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html) · [Generated Columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)
