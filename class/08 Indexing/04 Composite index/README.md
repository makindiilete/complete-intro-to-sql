# PostgreSQL — Composite indexes 🌳

## 1. Start with the query

```sql
SELECT * FROM users WHERE status = 'active' AND country = 'US';
```

![Original query](assets/query.webp)

Illustrative dataset (a subset invented for the diagrams, not the full lecture results):

| id | name | country | status |
|---:|---|---|---|
| 4 | Roslyn | US | active |
| 5 | Mike | US | active |
| 8 | Alex | UK | active |
| 9 | Sam | US | pending |
| 12 | Chris | UK | pending |
| 17 | Virgil | US | active |

## 2. Two separate indexes

```sql
CREATE INDEX users_status ON users(status);
CREATE INDEX users_country ON users(country);
EXPLAIN SELECT * FROM users WHERE status = 'active' AND country = 'US';
```

![Instructor's separate indexes](assets/separate-indexes.webp)

```text
     users_status                  users_country
          ROOT                          ROOT
         /    \                        /    \
     active  pending                  UK     US
        |                                     |
    4,5,8,17                              4,5,9,17
         \                                   /
          +---------- BitmapAnd ------------+
                         |
                      4,5,17
```

PostgreSQL may combine bitmaps of matching physical row locations, then fetch matching heap rows. IDs above stand in for row locations for teaching purposes; actual pointers are not primary keys. The planner may also use one index or a sequential scan.

## 3. One composite index

```sql
CREATE INDEX users_country_status ON users(country, status);
EXPLAIN SELECT * FROM users WHERE status = 'active' AND country = 'US';
```

![Instructor's composite index](assets/composite-index.webp)

```text
                     ROOT
                 /          \
              UK              US
           /      \        /      \
      UK,active UK,pending US,active US,pending
          |         |         |         |
          8        12       4,5,17      9
```

This is a conceptual tree, not a literal PostgreSQL page layout. Real B-tree pages contain composite keys and separators, not dedicated levels for each column.

| Country | Status | Illustrative row ID |
|---|---|---:|
| UK | active | 8 |
| UK | pending | 12 |
| US | active | 4 |
| US | active | 5 |
| US | active | 17 |
| US | pending | 9 |

Sorted by country first, then status within country. The matching combination occupies a contiguous key range.

## 4. Column order and the leftmost prefix principle

```sql
CREATE INDEX users_country_status ON users(country, status);
CREATE INDEX users_status_country ON users(status, country);
```

These are two alternative index designs. The first sorts by country, then status; the second sorts by status, then country.

![Column order comparison](assets/column-order.svg)

| (country, status) | Row ID | (status, country) | Row ID |
|---|---:|---|---:|
| UK, active | 8 | active, UK | 8 |
| UK, pending | 12 | active, US | 4 |
| US, active | 4 | active, US | 5 |
| US, active | 5 | active, US | 17 |
| US, active | 17 | pending, UK | 12 |
| US, pending | 9 | pending, US | 9 |

IDs are illustrative pointers; ties are shown in ID order for readability, not as a guaranteed SQL ordering.

```sql
-- Country only: country-first index is naturally suited.
SELECT * FROM users WHERE country = 'US';
-- Status only: status-first index is naturally suited.
SELECT * FROM users WHERE status = 'active';
-- Both equality conditions: either index can support the lookup.
SELECT * FROM users WHERE country = 'US' AND status = 'active';
SELECT * FROM users WHERE status = 'active' AND country = 'US';
```

| Query | (country, status) | (status, country) |
|---|---|---|
| Country only | Leading key | Non-leading key |
| Status only | Non-leading key | Leading key |
| Both equality conditions | Both keys | Both keys |

Think of phone contacts sorted by surname then first name, versus first name then surname. Searching by the leading name is easy; knowing both names works with either arrangement.

The order of predicates in WHERE does not matter. The order of columns in CREATE INDEX does. PostgreSQL 18 can sometimes use skip scan for non-leading columns. Equality columns before range columns is a useful guideline, not an absolute rule. For example, `(country, created_at)` suits `WHERE country = 'US' AND created_at >= DATE '2025-01-01'`. The planner may still prefer a sequential scan depending on selectivity and cost.

## 5. Comparison

| Aspect | Separate | Composite |
|---|---|---|
| Structures | Two | One |
| Keys | Individual | Combined |
| Both predicates | May combine bitmaps | Direct combined lookup |
| Maintenance | Two structures | One, potentially wider structure |
| Column order | Independent | Important |

One composite index is often preferable for this query, but not always faster or cheaper for every workload. Test with EXPLAIN (ANALYZE, BUFFERS). Estimated cost is not milliseconds.

## 6. Key takeaway

Choose index column order based on recurring query patterns, not the written order of WHERE conditions. The original lecture screenshots are retained above. The new diagram uses the consistent six-row dataset.
