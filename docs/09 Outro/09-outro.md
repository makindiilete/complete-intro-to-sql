# 🐘 PostgreSQL — Course Wrap-Up & Next Steps

> **Section:** 09 · Outro (Course Module 8)  
> **Duration:** 1 minute, 31 seconds (1 lesson — Video 242: *Thank you*)  
> **Topics:** Full-course recap, continuing your PostgreSQL journey, and recommended resources

---

## 🎓 01. What you've mastered in *Intro to Postgres*

Across **8 modules and 39 lessons**, you built a complete mental model of PostgreSQL from first principles:

| Section | Core Mental Model Unlocked | Study Guide |
|---|---|---|
| **01 · Intro** | `Instance → Database → Schema → Table` & `search_path` | [01-intro.md](../01%20Intro/01-intro.md) |
| **02 · Querying data** | `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT` & three-valued `NULL` logic | [02-querying-data.md](../02%20Querying%20data/02-querying-data.md) |
| **03 · Joining tables** | `INNER` vs `LEFT JOIN` + `COALESCE` for orphaned records, `UNION ALL` vs `UNION` | [03-joining-tables.md](../03%20Joining%20tables/03-joining-tables.md) |
| **04 · Modifying data** | Bulk `INSERT`, `SELECT`-first `UPDATE`/`DELETE`, atomic `ON CONFLICT`, `RETURNING` (`OLD`/`NEW`), MVCC `VACUUM` | [04-modifying-data.md](../04%20Modifying%20data/04-modifying-data.md) |
| **05 · Understanding JSON** | `JSONB` binary storage, `->`/`->>`/`#>`/`#>>`, `||`, `-`, and atomic `jsonb_set` | [05-understanding-json.md](../05%20Understanding%20JSON/05-understanding-json.md) |
| **06 · Generated column from JSON** | Promoting buried `JSONB` keys into typed, indexable `STORED` columns | [06-generated-column-from-json.md](../06%20Generated%20column%20from%20JSON/06-generated-column-from-json.md) |
| **07 · Creating Tables** | Small/Simple/Honest types, `TIMESTAMPTZ`, `BIGINT` identity PKs, named `CHECK`s, `FK` + `ON DELETE`, `VIRTUAL`/`STORED` generated columns | [07-creating-tables.md](../07%20Creating%20Tables/07-creating-tables.md) |
| **08 · Indexing** | B-tree internals, `text_pattern_ops`, composite leftmost-prefix + equality-before-range, PG 18 skip scans, `EXPLAIN ANALYZE` | [08-indexing.md](../08%20Indexing/08-indexing.md) |

---

## 🚀 02. Where to go next

Aaron Francis closes the course by emphasizing that you now have a rock-solid foundation — and there is still a rich world of PostgreSQL ahead:

- **Go deeper:** Explore advanced PostgreSQL topics such as transactions & isolation levels, window functions, CTEs, partial & expression indexes, GIN/GiST indexes, full-text search, partitioning, and `pgvector`.
- **Keep reading & practicing:**
  - [Official PostgreSQL Documentation](https://www.postgresql.org/docs/current/) — one of the best technical manuals in software engineering.
  - **Mastering Postgres** (Aaron Francis's deep-dive follow-up course on Database School).
  - Run `EXPLAIN ANALYZE` on real queries in your own projects to build indexing intuition.
- **Community note:** This course was made 100% free through Supabase's sponsorship — share it with teammates learning SQL!

### Study notes

- Based on Database School's *Intro to Postgres* Module 8, Video 242 (*Thank you*).
