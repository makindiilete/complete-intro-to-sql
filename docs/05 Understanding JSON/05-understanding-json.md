# 🐘 PostgreSQL — Understanding JSON & JSONB

> **Section:** 05 · Understanding JSON  
> **Total Duration:** 23 minutes, 47 seconds (3 lessons)  
> **Videos Covered:** Introduction to JSON (6:21) · Accessing JSONB data (9:14) · Updating JSON (8:12)  
> **Topics:** `JSON` vs `JSONB`, `->` / `->>` / `#>` / `#>>` operators, type casting, safe missing-key handling, `||` merge, `-` delete, `jsonb_set`, and atomic relative updates

---

## 📦 01. `JSON` vs `JSONB` — when to use each (6:21)

> ⚠️ **Golden rule of schema design:** Do **not** dump your whole application into JSON columns. If a field is well-structured and queried frequently (like `email`, `price`, `status`), give it a real table column with types and constraints. Reserve JSON for genuinely semi-structured blobs (webhook payloads, flexible metadata, third-party API responses).

| Feature | `JSON` | `JSONB` (✅ Default choice) |
|---|---|---|
| Storage format | Exact raw **text** | Decomposed **binary** format |
| Whitespace & key order | Preserved verbatim | Trimmed; keys reordered |
| Duplicate keys | Preserved as-is | Deduplicated (last value wins) |
| Write speed | Slightly faster (no binary parse) | Tiny parse overhead on write |
| Querying & operators | Must re-parse on every read | ⚡ Fast direct traversal |
| Indexing | Very limited | Supports **GIN** indexes |
| Best use case | Exact audit logs / raw HTTP payloads | Everything you plan to query or update |

```sql
CREATE TABLE products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    metadata JSONB NOT NULL
);

INSERT INTO products (name, metadata)
VALUES (
    'Pro Laptop',
    '{"price": 1299, "brand": "Acme", "specs": {"cpu": "M4", "ram": "16GB"}}'::JSONB
);
```

---

## 🔎 02. Accessing `JSONB` data (9:14)

PostgreSQL gives you two clean operator families — **arrows** for step-by-step traversal, and **hash-arrows** for deep paths.

### The 4 extraction operators

```text
  Operator    Returns    Use for…
  ─────────   ────────   ─────────────────────────────────────────────
  ->          JSONB      Walking into nested objects / arrays (keeps quotes)
  ->>         TEXT       Extracting the final leaf value (unquoted)
  #>          JSONB      Jumping to a deep path array '{a,b,c}'
  #>>         TEXT       Jumping to a deep path array and unquoting
```

### Step-by-step arrows (`->` vs `->>`)

```sql
SELECT
    name,
    metadata->'brand'                AS brand_jsonb,   -- "Acme" (quoted JSONB)
    metadata->>'brand'               AS brand_text,    -- Acme   (plain TEXT)
    metadata->'specs'->>'ram'        AS ram_via_arrow, -- 16GB
    metadata#>>'{specs,ram}'         AS ram_via_path   -- 16GB
FROM products;
```

| name | brand_jsonb | brand_text | ram_via_arrow | ram_via_path |
|---|---|---|---|---|
| Pro Laptop | `"Acme"` | Acme | 16GB | 16GB |

### Type casting extracted values

Because `->>` and `#>>` always return **`TEXT`**, cast numbers/booleans before comparing or doing math:

```sql
-- ❌ Fails: cannot compare TEXT ("1299") to INTEGER (1000)
SELECT name FROM products WHERE metadata->>'price' > 1000;

-- ✅ Cast to INTEGER / NUMERIC first
SELECT name, (metadata->>'price')::INTEGER AS price
FROM products
WHERE (metadata->>'price')::INTEGER > 1000;
```

```text
ERROR: operator does not exist: text > integer
SQLSTATE: 42883
```

### Safe missing-key traversal

Accessing a key or path that doesn't exist **never throws an error** — it safely returns `NULL`:

```sql
SELECT metadata#>>'{specs,gpu,vram}' AS vram FROM products;
```

| vram |
|---|
| *NULL* |

---

## ✏️ 03. Updating `JSONB` in place (8:12)

### ❌ Avoid the read-modify-write anti-pattern

Fetching a JSON blob into your app, mutating it in JS/Python, and writing the whole blob back causes:
- Extra network round trips
- **Race conditions** (Request B overwrites Request A's change)

Instead, update `JSONB` **atomically inside PostgreSQL**.

### 1. Top-level merge with `||`

Adds new top-level keys or overwrites existing top-level keys while preserving all other keys:

```sql
UPDATE products
SET metadata = metadata || '{"price": 1199, "in_stock": true}'::JSONB
WHERE id = 1
RETURNING metadata;
```

> ⚠️ **Watch out with nested objects!** `||` performs a **shallow** merge — `metadata || '{"specs": {"ram": "32GB"}}'` will **replace the entire `specs` object** and wipe out `"cpu": "M4"`!

### 2. Deleting a key with `-`

```sql
UPDATE products
SET metadata = metadata - 'in_stock'
WHERE id = 1
RETURNING metadata;
```

### 3. Updating nested keys safely with `jsonb_set`

`jsonb_set(target, path_array, new_value)` updates **only** the targeted nested key while keeping sibling keys (`cpu`) intact:

```sql
UPDATE products
SET metadata = jsonb_set(
    metadata,
    '{specs,ram}',
    '"32GB"'::JSONB
)
WHERE id = 1
RETURNING metadata->'specs' AS specs;
```

| specs |
|---|
| `{"cpu": "M4", "ram": "32GB"}` |

### 4. Atomic relative updates (e.g. price bump / inventory decrement)

Extract → cast → calculate → wrap in `to_jsonb(...)` → write back with `jsonb_set` in **one atomic query**:

```sql
UPDATE products
SET metadata = jsonb_set(
    metadata,
    '{price}',
    to_jsonb((metadata->>'price')::INTEGER + 100)
)
WHERE id = 1
RETURNING metadata->>'price' AS new_price;
```

| new_price |
|---|
| 1299 |

---

## 🧠 04. Quick revision cheat sheet

| Task | PostgreSQL syntax |
|---|---|
| Choose column type | `JSONB` (default); `JSON` only for verbatim raw logs |
| Extract nested JSONB | `col->'a'->'b'` or `col#>'{a,b}'` |
| Extract leaf as `TEXT` | `col->>'key'` or `col#>>'{a,b}'` |
| Filter numerically on JSON | `(col->>'price')::NUMERIC > 100` |
| Add/overwrite top-level key | `col = col \|\| '{"k": "v"}'::JSONB` |
| Remove a top-level key | `col = col - 'k'` |
| Update nested key safely | `jsonb_set(col, '{a,b}', '"new"'::JSONB)` |
| Atomic math update | `jsonb_set(col, '{n}', to_jsonb((col->>'n')::INT + 1))` |

### Final takeaway

Default to **`JSONB`**, use `->>` / `#>>` with explicit casts for reads, and use `||`, `-`, and `jsonb_set` for **atomic in-database updates** instead of fetching and re-saving entire blobs in application code.

### 📚 Next section

[06 Generated column from JSON](../06%20Generated%20column%20from%20JSON/06-generated-column-from-json.md) — promoting a buried JSONB field into a real, indexable, automatically synchronized column.

### Study notes

- Based on Database School's *Intro to Postgres* Section 5 transcripts (videos 225–227).
- Official reference: [PostgreSQL JSON Types](https://www.postgresql.org/docs/current/datatype-json.html) · [JSON Functions and Operators](https://www.postgresql.org/docs/current/functions-json.html)
