# 🐘 PostgreSQL — Quoted Identifiers

## 📌 Overview

Double quotes explicitly identify SQL identifiers, such as column names and table names. They are optional for ordinary lowercase identifiers.

```sql
SELECT id, "name", metadata->'price' AS price
FROM products;
```

This is equivalent to:

```sql
SELECT id, name, metadata->'price' AS price
FROM products;
```

### 📊 Result

| id | name | price |
|---:|---|---:|
| 1 | Laptop | 999 |
| 2 | Mouse | 29 |
| 3 | Keyboard | 79 |

Both queries return the same result.

---

## 🔐 When are double quotes necessary?

### 1. Column names containing uppercase letters

PostgreSQL automatically converts unquoted identifiers to lowercase.

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    "firstName" VARCHAR(100)
);
```

❌ Incorrect:

```sql
SELECT firstName FROM users;
-- ERROR: column "firstname" does not exist
```

✅ Correct:

```sql
SELECT "firstName" FROM users;
-- PostgreSQL preserves the original case
```

💡 Double quotes preserve the exact case of an identifier.

### 2. Reserved SQL keywords

```sql
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    "order" INTEGER
);
```

❌ Incorrect:

```sql
SELECT order FROM products;
-- ERROR: syntax error
```

✅ Correct:

```sql
SELECT "order" FROM products;
```

💡 Double quotes tell PostgreSQL to treat `order` as a column name rather than an SQL keyword.

### 3. Column names containing spaces

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    "first name" VARCHAR(100)
);
```

❌ Incorrect:

```sql
SELECT first name FROM users;
-- Does not reference the "first name" column
-- May interpret name as an alias for first
```

✅ Correct:

```sql
SELECT "first name" FROM users;
```

💡 Double quotes allow multiple words to form a single identifier.

---

## ⚔️ Double quotes vs. single quotes

| | Double quotes | Single quotes |
|---|---|---|
| Purpose | SQL identifiers | String literals |
| Example | `"firstName"` | `'Michael'` |
| Represents | Column or table name | String value |
| Case preservation | Yes | Yes |

```sql
SELECT "firstName"
FROM users
WHERE "firstName" = 'Michael';
```

- `"firstName"` represents a column name.
- `'Michael'` represents a string value.

### 📦 When working with JSON

```sql
SELECT metadata->'price' AS price
FROM products;
```

- `metadata` is the actual database column.
- `'price'` is a string representing a key inside the JSON object.
- `AS price` assigns an alias to the extracted value.

```json
{
    "price": 999,
    "stock": 50
}
```

---

## 🧠 Recommended naming convention

Use lowercase `snake_case` when creating PostgreSQL tables and columns.

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email_address VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW()
);
```

This avoids unnecessary double quotes.

```sql
SELECT first_name, last_name, email_address
FROM users;
```

## 🎯 Key takeaways

| Identifier | Quotes required? |
|---|---|
| `name` | ❌ No |
| `first_name` | ❌ No |
| `email_address` | ❌ No |
| `"firstName"` | ✅ Yes |
| `"FirstName"` | ✅ Yes |
| `"first name"` | ✅ Yes |
| `"order"` | ✅ Yes |

**Why did the instructor use `"name"`?**

It could be personal preference or automatic SQL editor formatting. The exact reason is unknown. Since `name` is lowercase, contains no spaces and is not a reserved SQL keyword, double quotes are entirely optional.
