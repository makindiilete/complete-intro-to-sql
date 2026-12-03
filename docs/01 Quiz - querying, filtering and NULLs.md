# 01 Quiz: querying, filtering and NULLs

**Course:** Intro to Postgres (Aaron Francis, Database School)
**Lessons:** Introduction, Why choose Postgres, Course structure, Vocabulary, Exploring the data, Filtering, Operators and pattern matching, Dealing with NULLs
**Date:** 30 Nov 2026 · **Score:** about 5 out of 8

The table for questions 2 to 6, `shipments`:

```
 id | city    | courier  | weight_kg | delivered_at
----+---------+----------+-----------+---------------------
  1 | Lagos   | GIG      |       2.5 | 2026-11-02 10:00
  2 | Abuja   | NULL     |       8.0 | NULL
  3 | lagos   | DHL      |      12.0 | 2026-11-03 14:30
  4 | Ibadan  | GIG      |      NULL | 2026-11-04 09:15
  5 | Lagos   | Kwik     |       5.0 | NULL
```

| # | Topic | Result |
|---|-------|--------|
| 1 | Vocabulary | 🟡 Half |
| 2 | AND / OR order | ❌ |
| 3 | `= NULL` bug | ✅ |
| 4 | LIKE / ILIKE / `_` | 🟡 Half |
| 5 | COALESCE | ✅ |
| 6 | NULL inside NOT IN | ❌ |
| 7 | Why Postgres | 🟡 Half |
| 8 | Prisma → SQL | ✅ |

---

## 1. Vocabulary

**Question:** Put these from biggest to smallest: `row`, `database`, `table`, `schema`, `column`. What is `public` in `public.shipments`?

**My answer:** database, schema, table, row, column

**Correct answer:** database → schema → table. A row and a column are both parts of a table, and neither one is inside the other. A row has one value for each column. The smallest piece is one **value** (a cell).

`public` is the **default schema**. When you write `shipments`, Postgres reads `public.shipments`.

> 📘 **Learn this:** a schema is a folder inside a database that holds tables. One database can have many schemas, for example `public`, `billing`, `audit`. Two schemas can each have a table called `users`, and they do not clash, because their full names are `billing.users` and `audit.users`.

---

## 2. AND / OR order

**Question:** Which ids does this return?
```sql
SELECT id FROM shipments
WHERE city = 'Lagos' OR city = 'Abuja' AND weight_kg > 5;
```

**My answer:** 2, 3

**Correct answer:** **1, 2, 5**

Postgres runs **AND before OR** (like × before + in maths), so it reads:
```sql
WHERE city = 'Lagos' OR (city = 'Abuja' AND weight_kg > 5)
```
- `city = 'Lagos'` → ids 1 and 5. Id 3 is `lagos` with a small "l", and `=` checks the letters exactly.
- `city = 'Abuja' AND weight_kg > 5` → id 2.

> 📘 **Learn this:** when you write your own query, **always use brackets** when you mix AND and OR. The same words can mean two different things:
> ```sql
> -- Lagos (any weight), plus Abuja over 5 kg → 1, 2, 5
> WHERE city = 'Lagos' OR (city = 'Abuja' AND weight_kg > 5)
>
> -- Over 5 kg, in Lagos or Abuja → 2
> WHERE (city = 'Lagos' OR city = 'Abuja') AND weight_kg > 5
> -- shorter, same result:
> WHERE city IN ('Lagos', 'Abuja') AND weight_kg > 5
> ```
> Interviews show code with no brackets and ask "what does this return?", so you still need to know the rule.

---

## 3. The `= NULL` bug

**Question:** This should return shipments with no courier, but it returns 0 rows. Why, and what is the fix?
```sql
SELECT * FROM shipments WHERE courier = NULL;
```

**My answer:** `SELECT * FROM shipments WHERE courier IS NULL`

**Correct answer:** ✅ Right. Why: NULL means "unknown". `courier = NULL` is also unknown, not true. WHERE keeps only rows where the test is **true**, so no rows come back.

---

## 4. LIKE, ILIKE and `_`

**Question:** Which ids does each line match?
```sql
a) WHERE city LIKE 'Lag%'
b) WHERE city ILIKE 'lag%'
c) WHERE courier LIKE '_I_'
```

**My answer:** a) 1, 5 · b) 3 · c) no result

**Correct answer:**
- a) **1, 5** ✅
- b) **1, 3, 5**. ILIKE ignores big and small letters, so `Lagos` and `lagos` both match.
- c) **1, 4** (`GIG`). `_` means **exactly one** character. `'_I_'` means 3 letters with a capital I in the middle. A NULL courier never matches.

> 📘 **Learn this:**
>
> | Pattern | Meaning | Matches | Doesn't match |
> |---|---|---|---|
> | `%` | any number of characters (also zero) | `'Lag%'` → Lagos, Lag | lagos |
> | `_` | exactly one character | `'_I_'` → GIG | GIGS, DHL |
> | `LIKE` | big and small letters must match | `'Lag%'` → Lagos | lagos |
> | `ILIKE` | ignores big and small letters | `'lag%'` → Lagos, lagos, LAGOS | Abuja |
>
> Real use: a search box ("find users whose email contains *gmail*") is usually `ILIKE '%gmail%'`. ILIKE exists only in Postgres. In MySQL you get the same effect with `LOWER(email) LIKE '%gmail%'`.

---

## 5. COALESCE

**Question:** What is the output?
```sql
SELECT id, COALESCE(weight_kg, 0) * 2 AS double_weight
FROM shipments WHERE id IN (2, 4);
```

**My answer:** Two columns, `id` and `double_weight`. Row 1: 2 and 16. Row 2: 4 and 0.

**Correct answer:** ✅ Right.
```
 id | double_weight
----+--------------
  2 |         16.0
  4 |            0
```
Without COALESCE, id 4 gives **NULL**, not 0, because any maths with NULL gives NULL (`NULL * 2 = NULL`).

---

## 6. NULL inside NOT IN

**Question:** How many rows does this return, and why?
```sql
SELECT * FROM shipments WHERE courier NOT IN ('GIG', NULL);
```

**My answer:** 4 rows, because NULL is unknown, so it does not filter anything out.

**Correct answer:** **0 rows.** Postgres turns it into:
```sql
courier <> 'GIG' AND courier <> NULL
```
`courier <> NULL` is always **unknown**. "anything AND unknown" is never **true**, so WHERE throws away every row, even DHL and Kwik.

> 📘 **Learn this:** never let a NULL into a `NOT IN` list. It usually happens with a subquery:
> ```sql
> -- "users who never placed an order"
> SELECT * FROM users
> WHERE id NOT IN (SELECT user_id FROM orders);  -- one NULL user_id → 0 rows!
> ```
> Safe ways to write it:
> ```sql
> WHERE id NOT IN (SELECT user_id FROM orders WHERE user_id IS NOT NULL)
> -- or, the usual way at work:
> WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = users.id)
> ```
> Note: `IN` with a NULL is safe for the values that match. `courier IN ('GIG', NULL)` still returns ids 1 and 4. Only `NOT IN` breaks.

---

## 7. Why Postgres

**Question:** Give 2 reasons to choose Postgres, then one thing Postgres can do that SQLite cannot.

**My answer:** It is open source, it has a strong community, and it has many extensions.

**Correct answer:** 🟡 The reasons are right. The SQLite part was missing.

> 📘 **Learn this:**
> - **Postgres** is a **separate server**. Many apps and users connect to it over the network and write at the same time. It has rich types (JSONB, arrays, UUID), extensions (pgvector, PostGIS) and user roles and permissions.
> - **SQLite** is **just a file** inside one app. There is no server, and only one write can happen at a time. It is great for mobile apps, desktop apps, tests and small sites.
>
> A backend API with many users usually uses Postgres.

---

## 8. Prisma → SQL

**Question:** Which SQL operator does Prisma use for this? Write the WHERE line.
```ts
prisma.habit.findMany({ where: { name: { contains: "run", mode: "insensitive" } } })
```

**My answer:** `SELECT * FROM habit WHERE name ILIKE '%run%'`

**Correct answer:** ✅ Right. Prisma uses the model's table name, often in quotes:
```sql
SELECT * FROM "Habit" WHERE name ILIKE '%run%';
```
Without `mode: "insensitive"`, Prisma uses `LIKE` instead, so big and small letters must match.

---

## Remember these 3

1. **AND runs before OR.** Always use brackets when you mix them.
2. **ILIKE ignores big and small letters. LIKE does not.** `_` is exactly one character, and `%` is any number of characters.
3. **NULL is "unknown".** Use `IS NULL` instead of `= NULL`, and never put a NULL inside `NOT IN`.
