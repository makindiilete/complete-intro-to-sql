# 🐘 PostgreSQL — Introduction & Core Vocabulary

> **Section:** 01 · Introduction  
> **Total Duration:** 17 minutes, 27 seconds (4 lessons)  
> **Videos Covered:** Introduction to the course (1:33) · Why choose Postgres (5:37) · Overview of course structure (2:18) · Understanding the vocabulary (7:59)  
> **Topics:** Why Postgres, course philosophy, local & cloud setup, instances, databases, schemas, `search_path`, and tables

---

## 👋 01. Introduction to the course (1:33)

This course — taught by **Aaron Francis** (Database School) and sponsored 100% free by Supabase — teaches **core, honest-to-goodness PostgreSQL** rather than vendor-specific tooling.

| Goal | What you'll build confidence in |
|---|---|
| 🏗️ Table design | Creating clean, honest tables with the right data types and constraints |
| 🔍 Querying | Writing readable, accurate, production-ready SQL |
| ⚡ Performance | Understanding and adding indexes (and reading `EXPLAIN`) |
| 📦 Semi-structured data | Working cleanly with `JSON` / `JSONB` and generated columns |

> 💡 **Takeaway:** Databases are not a necessary evil — once you understand their mental models, PostgreSQL becomes one of the highest-leverage tools in your entire stack.

---

## 🚀 02. Why choose Postgres? (5:37)

Choosing a database is both a **social decision** and a **technical decision**. PostgreSQL shines on both fronts.

### Social & ecosystem advantages

| Factor | Why it matters in practice |
|---|---|
| 📈 Momentum & popularity | Massive influx of developers, tutorials, tooling, and managed hosting |
| 🤝 Community alignment | First-class support across Rails, Node/TypeScript, Python, Go, and increasingly PHP — easier to hire and find help |
| ☁️ Managed hosting | Widely available across Supabase, Neon, RDS, Cloud SQL, Render, Crunchy Data, and more |
| 🌍 Truly open source | Community-driven (PostgreSQL Global Development Group), not controlled by a single corporate vendor like Oracle/MySQL |

### Technical advantages

| Strength | What PostgreSQL gives you |
|---|---|
| 🛡️ Battle-tested reliability | Active development since **1986** — decades of edge cases solved, strong ACID guarantees, and high confidence against data corruption |
| 🧩 Extensibility (Postgres as a platform) | Thousands of extensions without leaving your database: **PostGIS** (geo), **pgvector** (AI embeddings), **TimescaleDB** (time-series), full-text search, and more |
| 🎯 Rich native data types | ~40 built-in data types (native `UUID`, `JSONB`, ranges, arrays, network addresses, geometric types) so your schema can accurately model reality |

```text
                ┌──────────────────────────────────────────┐
                │            PostgreSQL Platform           │
                ├────────────┬────────────┬────────────────┤
                │ Relational │   JSONB    │   Extensions   │
                │  SQL/ACID  │ Documents  │ PostGIS/Vector │
                └────────────┴────────────┴────────────────┘
```

> 💡 **Takeaway:** You rarely outgrow PostgreSQL. Starting with Postgres means you can handle relational data, JSON documents, full-text search, and vector/geo workloads in one reliable system.

---

## 🧭 03. Overview of course structure & tooling (2:18)

### Teaching philosophy: mental models over memorization

| Focus on ✅ | Don't waste energy on ❌ |
|---|---|
| How Postgres structures data and evaluates queries | Memorizing every flag and syntax edge case |
| Knowing *what* is possible and *why* it works | Reciting syntax from memory (docs & AI handle lookups) |
| Hands-on practice with real queries | Passive watching without running SQL |

### Ways to run PostgreSQL & inspect tables

| Option | Type | Best for |
|---|---|---|
| 🌐 Course browser SQL editor | Hosted sandbox | Instant zero-setup practice |
| ☁️ Supabase | Managed cloud Postgres | Free hosted Postgres + web SQL editor |
| 🐳 Docker (`postgres` image) | Local container | Reproducible local dev across OSes |
| 🍎 Postgres.app | Native macOS app | One-click local Postgres on Mac |

**Recommended visual SQL clients:** TablePlus (instructor's favorite), DBeaver, Postico, or DataGrip.

---

## 🏛️ 04. Understanding PostgreSQL vocabulary (7:59)

PostgreSQL has **four nested layers of organization**. Many developers coming from MySQL or SQLite get tripped up by the **Schema** layer in the middle.

### The 4-layer hierarchy

```text
┌─────────────────────────────────────────────────────────────┐
│  1. INSTANCE (Server / Cluster)                             │
│     The running PostgreSQL process on a machine or VM       │
│                                                             │
│   ┌──────────────────────────────────────────────────────┐  │
│   │  2. DATABASE (e.g. postgres, app_prod, analytics)    │  │
│   │     Isolated boundary — databases don't talk directly│  │
│   │                                                      │  │
│   │   ┌──────────────────────────┐  ┌─────────────────┐  │  │
│   │   │ 3. SCHEMA: public (def.) │  │ 3. SCHEMA: auth │  │  │
│   │   │  ┌────────────────────┐  │  │  ┌───────────┐  │  │  │
│   │   │  │ 4. TABLE: users    │  │  │  │ identities│  │  │  │
│   │   │  │ 4. TABLE: orders   │  │  │  └───────────┘  │  │  │
│   │   │  └────────────────────┘  │  └─────────────────┘  │  │
│   │   └──────────────────────────┘                       │  │
│   └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Decoding a PostgreSQL connection string

```text
postgres://user:password@db.example.com:5432/postgres
                         └────────┬────────┘ └───┬──┘
                             1. Instance      2. Database
                          (server + port)      (selected)
```

| Layer | What it is | Key rule to remember |
|---|---|---|
| **Instance (Cluster)** | The running PostgreSQL server process | Can host multiple databases |
| **Database** | An isolated collection of schemas and tables | You connect to **one** database at a time; databases do not query across each other by default |
| **Schema** | A namespace / folder *inside* a database | Default is `public`; separates app tables, extensions, internal `pg_catalog`, or tenants |
| **Table** | Where your actual rows and columns live | Always belongs to a specific schema (e.g. `public.users`) |

### ⚠️ "Schema" is an overloaded word

| When someone asks… | They mean… |
|---|---|
| *"What's the schema of the `users` table?"* | The **table structure** — columns, data types, and constraints |
| *"What schema is the `users` table in?"* | The **namespace folder** — e.g. `public`, `auth`, `reporting` |

### How `search_path` resolves unqualified table names

When you run `SELECT * FROM users;` without a schema prefix, PostgreSQL walks your `search_path` from left to right and uses the first matching table it finds:

```sql
SHOW search_path;
```

| search_path |
|---|
| `"$user", public, extensions` |

```text
Query: SELECT * FROM users;
   │
   ├─ 1. Check schema "$user" (e.g. aaron.users)   ──► not found
   ├─ 2. Check schema "public" (public.users)      ──► ✅ FOUND!
   └─ 3. Check schema "extensions"                 ──► skipped
```

### Inspecting schemas and tables

```sql
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT
);

SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_schema = 'public';
```

| table_schema | table_name |
|---|---|
| public | users |

### Explicit schema qualification (valid vs. missing)

```sql
-- ✅ Explicit schema prefix works
SELECT * FROM public.users;

-- ✅ Unqualified works because "public" is in search_path
SELECT * FROM users;

-- ❌ Wrong schema raises an error
SELECT * FROM extensions.users;
```

```text
ERROR: relation "extensions.users" does not exist
SQLSTATE: 42P01
```

### Common uses for multiple schemas

| Use case | Example schemas |
|---|---|
| Organizational separation | `app`, `admin`, `reporting` |
| Isolating extensions | `extensions` (keeps `public` clean) |
| Multi-tenancy | `tenant_acme`, `tenant_globex` |

> 💡 **Takeaway:** Stick with the default `public` schema unless you have a concrete reason to separate tables — just know what a schema and `search_path` are so you never get confused by `relation "..." does not exist` or `public.users`.

---

## 🧠 05. Quick revision cheat sheet

| Concept | Short definition |
|---|---|
| **Instance / Cluster** | The running PostgreSQL server process |
| **Database** | Isolated container of schemas selected in your connection string |
| **Schema (namespace)** | Folder inside a database that groups tables (default: `public`) |
| **Schema (structure)** | A table's column definitions, types, and constraints |
| **`search_path`** | Ordered list of schemas Postgres searches when a table name has no prefix |
| **`public.users`** | Fully qualified `schema.table` reference |

### Final takeaway

PostgreSQL gives you **40+ native data types, decades of reliability, and platform-grade extensibility**. Keep the 4-layer hierarchy (`Instance → Database → Schema → Table`) in your head, leave `public` as your default schema, and focus on mental models rather than memorizing syntax.

### 📚 Next section

[02 Querying data](../02%20Querying%20data/02-querying-data.md) — `SELECT`, `WHERE`, `IN`, `LIKE`/`ILIKE`, three-valued `NULL` logic, `GROUP BY`, and `HAVING`.

### Study notes

- Based on Database School's *Intro to Postgres* Section 1 transcripts (videos 203–206).
- Official reference: [PostgreSQL Schemas](https://www.postgresql.org/docs/current/ddl-schemas.html) · [Client Connection Defaults (`search_path`)](https://www.postgresql.org/docs/current/runtime-config-client.html)
