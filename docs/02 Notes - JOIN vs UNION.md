# JOIN vs UNION

## The big idea

- **JOIN** adds **columns**: tables are combined side by side (horizontal).
- **UNION** adds **rows**: results are stacked one under the other (vertical).

---

## JOIN: adds columns, matched by a key

A join needs a **matching rule** (`ON ...`) to know which row goes next to which.

`customers`
| id | name  |
|----|-------|
| 1  | Tunde |
| 2  | Amaka |

`accounts`
| customer_id | bank   |
|-------------|--------|
| 1           | GTBank |

```sql
SELECT c.id, c.name, a.bank
FROM customers c
LEFT JOIN accounts a ON a.customer_id = c.id;
```

Result:
| id | name  | bank   |
|----|-------|--------|
| 1  | Tunde | GTBank |
| 2  | Amaka | NULL   |

The `bank` column came from the other table. Amaka has no account, so LEFT JOIN keeps her and puts `NULL`.

### Catch: a join can also change the number of rows
If Tunde has 3 accounts, he appears in **3 rows** after the join.
A join "matches rows and puts their columns together", and that can multiply rows.

---

## UNION: adds rows, stacked

No matching rule. The second result is just placed under the first.

```sql
SELECT date, amount FROM gtbank_txns
UNION ALL
SELECT date, amount FROM opay_txns;
```

| date       | amount |
|------------|--------|
| 2026-12-01 | 5000   |
| 2026-12-02 | 3000   |

### Rules for UNION
1. Both SELECTs must return the **same number of columns**.
2. Columns line up **by position, not by name**, and their **types must be compatible**.
3. `UNION` **removes duplicate rows**; `UNION ALL` **keeps them**.
   - For transactions, use `UNION ALL`: two real ₦5,000 payments on the same day are not duplicates.
   - `UNION ALL` is also faster (no duplicate check).

### The database checks types, not meaning
- `SELECT id, name ... UNION SELECT email, password ...`
  - Count matches (2 and 2), but `id` (number) vs `email` (text) → **PostgreSQL errors**. MySQL is more relaxed and may quietly convert instead.
- `SELECT name ... UNION SELECT email ...`
  - Both text → **no error**, but names and emails get mixed in one column. Legal SQL, nonsense data.
- Making sure columns *mean* the same thing is **my job**, not the database's.

---

## UNION with SELECT *

With `SELECT *`, both tables must have:
- the same number of columns
- compatible types
- **in the same order** (the order the columns were created in the table)

Example of the order trap:
- `gtbank_txns` created as `(id, date, amount)`
- `opay_txns` created as `(id, amount, date)`

`SELECT * ... UNION ALL SELECT * ...` lines up `date` with `amount`, so you get an error or garbage.

### Why SELECT * with UNION is fragile
If someone later adds a `narration` column to only one table, the counts no longer match (4 vs 3) and the query breaks.

**Better: list the columns explicitly**

```sql
SELECT id, date, amount FROM gtbank_txns
UNION ALL
SELECT id, date, amount FROM opay_txns;
```

Order and count stay under my control, and new columns added later won't break it.

---

## Quick summary

| | JOIN | UNION |
|---|---|---|
| Direction | Horizontal (adds columns) | Vertical (adds rows) |
| Needs a matching rule? | Yes (`ON ...`) | No |
| Column requirements | None between tables | Same count, compatible types, same order |
| Duplicates | Can multiply rows (one-to-many) | `UNION` removes, `UNION ALL` keeps |
