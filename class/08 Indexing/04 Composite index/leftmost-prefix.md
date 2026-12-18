# PostgreSQL Composite Indexes — Leftmost Prefix Rule

![Lecture Lens infographic](assets/lecture-lens.png)

> **Important:** The infographic simplifies the B-tree into column groups. Actual B-tree pages contain composite keys. Its red crosses mean less direct support, not that index use is impossible. The displayed plans are illustrative, not guaranteed.

## 1. Create the composite index

```sql
CREATE INDEX users_country_status_email
ON users(country, status, email);
```

The index is sorted by country first, then status within each country, then email within each country/status combination.

## 2. Sample index entries

Illustrative sorted keys and heap tuple pointers (not foreign keys):

| country | status | email | Pointer |
|---|---|---|---|
| UK | active | alice@example.com | (0,3) |
| UK | pending | bob@example.com | (0,1) |
| US | active | mike@example.com | (0,4) |
| US | active | roslyn@example.com | (0,2) |
| US | pending | carol@example.com | (0,5) |

```text
 country  →  status  →  email
 ├─────────┤                 Prefix 1
 ├───────────────────┤       Prefix 2
 ├─────────────────────────┤ Prefix 3
```

## 3. Three efficiently supported query patterns

### Country only

```sql
SELECT * FROM users WHERE country = 'US';
```

### Country and status

```sql
SELECT * FROM users
WHERE country = 'US' AND status = 'active';
```

### All three columns

```sql
SELECT * FROM users
WHERE country = 'US' AND status = 'active'
AND email = 'mike@example.com';
```

## 4. What if you skip a column?

| Filters | Direct leftmost prefix |
|---|---|
| country | Full match for first key |
| country, status | First two keys |
| country, status, email | All three keys |
| country, email | Country only; email can still help filter |
| status | No leading key |
| email | No leading key |
| status, email | No leading key |

PostgreSQL 18 can also use B-tree skip scans when the planner estimates they are beneficial, especially when omitted leading columns have few distinct values. A sequential scan may still be cheaper.

## 5. Index order vs WHERE order

These two queries have equivalent filters:

```sql
SELECT * FROM users WHERE country = 'US' AND status = 'active';
SELECT * FROM users WHERE status = 'active' AND country = 'US';
```

The order in CREATE INDEX matters; the textual order of AND conditions does not.

## 6. Verify with EXPLAIN

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM users
WHERE country = 'US' AND status = 'active';
```

The planner chooses between sequential, index and bitmap scans based on estimated cost. EXPLAIN ANALYZE actually runs the query and reports measured execution statistics.

## 🧠 Key takeaway

One composite index may replace several overlapping indexes. Choose column order based on recurring query patterns, and verify performance before dropping existing indexes.

## Original lecture screenshot

![Original lecture](assets/original-lecture.webp)
