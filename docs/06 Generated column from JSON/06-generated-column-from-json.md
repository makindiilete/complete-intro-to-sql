# 🐘 PostgreSQL — Generated Columns from JSON

> **Section:** 06 · Generated column from JSON  
> **Duration:** 6 minutes, 50 seconds (1 lesson — Module 5, Video 228)  
> **Topics:** Promoting buried `JSONB` fields to real columns, `GENERATED ALWAYS AS (...) STORED`, automatic sync, indexing benefits, and immutability/determinism rules

---

## 🧩 01. The problem: important data trapped in JSON

Early in a project, it is common to drop flexible fields into a `metadata JSONB` column. Later, business requirements evolve and one of those buried fields — say `price` — becomes critical for filtering, sorting, constraints, or indexing:

```sql
-- Repetitive, noisy, and hard to index cleanly
SELECT id, name, (metadata->>'price')::INTEGER AS price
FROM products
WHERE (metadata->>'price')::INTEGER >= 500
ORDER BY (metadata->>'price')::INTEGER DESC;
```

Moving `price` out of JSON into a normal column would normally require rewriting every part of your application that writes to `metadata`. **Generated columns** let you promote it at the database layer with **zero app-code changes**.

---

## ⚡ 02. How generated columns work

A generated column works like a **spreadsheet formula** (`=A1 + B1`). You declare the formula once, and PostgreSQL takes full responsibility for computing and keeping it in sync on every `INSERT` and `UPDATE`.

```text
  products row
┌────┬────────────┬───────────────────────────────────────┬────────────────────────┐
│ id │ name       │ metadata (JSONB — source of truth)    │ price (GENERATED)      │
├────┼────────────┼───────────────────────────────────────┼────────────────────────┤
│  1 │ Pro Laptop │ {"price": 1299, "brand": "Acme"}      │ 1299  ◄── auto-synced! │
│  2 │ USB-C Hub  │ {"price": 49,   "brand": "Acme"}      │   49  ◄── auto-synced! │
└────┴────────────┴───────────────────────────────────────┴────────────────────────┘
```

### Adding a `STORED` generated column from `JSONB`

```sql
ALTER TABLE products
ADD COLUMN price INTEGER
GENERATED ALWAYS AS ((metadata->>'price')::INTEGER) STORED;
```

| Keyword | What it tells PostgreSQL |
|---|---|
| `price INTEGER` | The promoted column's name and real native SQL data type |
| `GENERATED ALWAYS AS (...)` | Postgres computes this column automatically from the expression |
| `STORED` | The computed value is **written to disk** on insert/update (so it can be **indexed** and read with zero recalculation overhead) |

---

## 🔄 03. Automatic synchronization & read-only protection

### ✅ Updating `metadata` automatically updates `price`

```sql
UPDATE products
SET metadata = metadata || '{"price": 1099}'::JSONB
WHERE id = 1
RETURNING id, name, metadata->>'price' AS json_price, price;
```

| id | name | json_price | price |
|---:|---|---|---:|
| 1 | Pro Laptop | 1099 | 1099 |

Your application keeps writing to `metadata` exactly as before, while queries can now read, filter, sort, and index `price` directly:

```sql
CREATE INDEX idx_products_price ON products (price);

SELECT id, name, price
FROM products
WHERE price >= 500
ORDER BY price DESC;
```

### ❌ Generated columns are strictly read-only

You cannot manually `INSERT` into or `UPDATE` a generated column — it would violate the single source of truth:

```sql
UPDATE products SET price = 999 WHERE id = 1;
```

```text
ERROR: column "price" can only be updated to DEFAULT
SQLSTATE: 428C9
```

---

## ⚠️ 04. Rules & limitations

| Rule | Meaning | Example |
|---|---|---|
| 🔒 **Must be deterministic (immutable)** | The expression must always return the same output for the same inputs | ❌ `NOW()`, `RANDOM()` are forbidden |
| 📏 **Same-row only** | Can only reference columns in the **same row** of the same table | ❌ No subqueries or joins to other tables |
| 🚫 **No manual writes** | Cannot pass a value in `INSERT` or `UPDATE` | Update the source column (`metadata`) instead |
| 💾 **`STORED` takes disk space** | Persisted like a normal column, which is what allows standard B-tree indexes | Worth it for frequently queried/filtered fields |

> 💡 **Takeaway:** Generated columns are a clean escape hatch for evolving schemas — they let you promote a critical `JSONB` field into a strongly typed, indexable top-level column without breaking existing application writes.

---

## 🧠 05. Quick revision cheat sheet

| Need | Pattern |
|---|---|
| Promote a JSONB field to a typed column | `ADD COLUMN price INT GENERATED ALWAYS AS ((metadata->>'price')::INT) STORED;` |
| Update the generated value | Update the underlying `metadata` JSONB column |
| Speed up queries on a JSONB field | Add a `STORED` generated column + standard `CREATE INDEX` on it |

### 📚 Next section

[07 Creating Tables](../07%20Creating%20Tables/07-creating-tables.md) — table design principles, data types, dates & times, primary keys, `CHECK` constraints, foreign keys, and more generated column patterns.

### Study notes

- Based on Database School's *Intro to Postgres* Module 5, Video 228 (*Generated columns from JSON*).
- Official reference: [PostgreSQL Generated Columns](https://www.postgresql.org/docs/current/ddl-generated-columns.html)
