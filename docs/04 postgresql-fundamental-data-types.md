# 🐘 PostgreSQL — Fundamental Data Types

> **Lesson:** Creating tables and choosing the right data types  
> **Duration:** 10 minutes, 46 seconds  
> **Topics:** Strings, integers, decimals, precision and constraints

## 🎯 01. The three rules of choosing a data type

| Rule | Meaning |
|---|---|
| 📦 Small | Choose a type that fits your data without unnecessary storage. |
| 🧩 Simple | Avoid unnecessary complexity. |
| 🎯 Honest | Accurately represent the real-world data and business requirements. |

A good schema does not merely store data. It also prevents invalid data from entering the database.

## 📝 02. String data types (0:00–4:39)

PostgreSQL provides two common variable-length string types:

| Data type | Description | Example use |
|---|---|---|
| `TEXT` | Variable-length string without a declared character limit | Name, description |
| `VARCHAR(n)` | Variable-length string limited to `n` characters | SKU, state abbreviation |
| `VARCHAR` | Variable-length string without a declared character limit | Similar to `TEXT` |

### Understanding TEXT vs VARCHAR(255)

```sql
CREATE TABLE customers (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT
);
```

```sql
INSERT INTO customers (name)
VALUES ('Michael'), ('Ada'), ('Christopher');
```

| id | name |
|---:|---|
| 1 | Michael |
| 2 | Ada |
| 3 | Christopher |

Why not use `VARCHAR(255)` for every name? Because 255 is often an arbitrary limit inherited from older database conventions. In PostgreSQL, `TEXT` and `VARCHAR(n)` use the same underlying variable-length storage approach. Neither reserves its declared maximum length for each value.

```sql
SELECT
    octet_length('Michael'::TEXT) AS text_bytes,
    octet_length('Michael'::VARCHAR(255)) AS varchar_bytes;
```

| text_bytes | varchar_bytes |
|---:|---:|
| 7 | 7 |

This measures the string payload, not the full physical storage overhead of a table row.

### When should you use VARCHAR(n)?

Use it when a genuine business requirement limits the number of characters.

Imagine an inventory system where every SKU (Stock Keeping Unit) must contain at most 20 characters.

```sql
CREATE TABLE products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    sku VARCHAR(20) NOT NULL
);
```

**✅ Valid insertion**

```sql
INSERT INTO products (name, sku)
VALUES ('Wireless Headphones', 'WH-2026-001');
```

| id | name | sku |
|---:|---|---|
| 1 | Wireless Headphones | WH-2026-001 |

**❌ Invalid insertion — accidentally pasted SKU twice**

```sql
INSERT INTO products (name, sku)
VALUES ('Wireless Headphones', 'WH-2026-001WH-2026-001');
```

```text
ERROR: value too long for type character varying(20)
SQLSTATE: 22001
```

The SKU contains 22 characters. PostgreSQL rejects the insertion before invalid data is stored.

### Example: US state abbreviations

```sql
CREATE TABLE addresses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(2) NOT NULL
);
```

| Input | Result | Reason |
|---|---|---|
| `TX` | ✅ Accepted | Two characters |
| `NY` | ✅ Accepted | Two characters |
| `OK` | ✅ Accepted | Two characters |
| `Texas` | ❌ Rejected | More than two characters |
| `T` | ⚠️ Accepted | VARCHAR(2) specifies a maximum, not an exact length |
| `ZZ` | ⚠️ Accepted | Length is valid, but the abbreviation is not |

To require exactly two uppercase letters, add a constraint:

```sql
CREATE TABLE validated_addresses (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    state VARCHAR(2) NOT NULL
        CHECK (state ~ '^[A-Z]{2}$')
);
```

To guarantee a real US state abbreviation, use an allowed-value constraint or a foreign key to a states reference table.

> 💡 **Takeaway:** Use `TEXT` by default for unrestricted strings. Use `VARCHAR(n)` when the length limit represents an actual requirement, not as a storage optimization.

---

## 🔢 03. Integer data types (4:40–7:36)

Integers are whole numbers without a fractional part. PostgreSQL offers three main integer types.

| Type | Storage | Minimum | Maximum |
|---|---:|---:|---:|
| `SMALLINT` | 2 bytes | -32,768 | 32,767 |
| `INTEGER` / `INT` | 4 bytes | -2,147,483,648 | 2,147,483,647 |
| `BIGINT` | 8 bytes | -9,223,372,036,854,775,808 | 9,223,372,036,854,775,807 |

### Choosing the appropriate integer

| Column | Suggested type | Reason |
|---|---|---|
| Age | `SMALLINT` | Human ages fit easily within its range |
| Star rating | `SMALLINT` | Ratings usually range from 1 to 5 |
| Login count | `INTEGER` | Allows billions of logins |
| User ID | `BIGINT` | Provides ample room for future growth |

```sql
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    age SMALLINT NOT NULL,
    login_count INTEGER NOT NULL DEFAULT 0
);
```

```sql
INSERT INTO users (name, age, login_count)
VALUES
    ('Michael', 35, 120),
    ('Ada', 28, 45),
    ('David', 42, 310);
```

| id | name | age | login_count |
|---:|---|---:|---:|
| 1 | Michael | 35 | 120 |
| 2 | Ada | 28 | 45 |
| 3 | David | 42 | 310 |

### Integer overflow

```sql
SELECT 32767::SMALLINT; -- ✅ Valid
SELECT 32768::SMALLINT; -- ❌ Out of range
```

```text
ERROR: smallint out of range
SQLSTATE: 22003
```

### ⚠️ PostgreSQL does not have unsigned integer types

Unlike MySQL, PostgreSQL's built-in integer types are signed. They accept both negative and positive numbers.

```sql
INSERT INTO users (name, age, login_count)
VALUES ('Invalid User', -10, -5);
```

This succeeds with the current schema! The values fit the data types, even though they violate our business rules.

### Fixing the problem with CHECK constraints

```sql
CREATE TABLE validated_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    age SMALLINT NOT NULL CHECK (age BETWEEN 0 AND 150),
    login_count INTEGER NOT NULL DEFAULT 0
        CHECK (login_count >= 0),
    rating SMALLINT CHECK (rating BETWEEN 1 AND 5)
);
```

```sql
-- ✅ Valid
INSERT INTO validated_users (name, age, login_count, rating)
VALUES ('Ada', 28, 45, 5);

-- ❌ Invalid age
INSERT INTO validated_users (name, age, login_count, rating)
VALUES ('David', -10, 45, 5);
```

Expected error for the second statement:

```text
ERROR: new row for relation "validated_users" violates check constraint "validated_users_age_check"
SQLSTATE: 23514
```

| Input | Data type accepts it? | CHECK accepts it? |
|---|---|---|
| age = 35 | Yes | Yes |
| age = -10 | Yes | No |
| age = 200 | Yes | No |
| rating = 6 | Yes | No |
| login_count = -5 | Yes | No |

The age limit of 150 is an illustrative business rule. For a real user profile, storing `date_of_birth DATE` is often better than storing age, because age changes over time.

> 💡 **Takeaway:** A data type controls the representable range. A constraint controls the acceptable business range.

---

## 💰 04. Fractional numbers (7:37–9:46)

When numbers have a fractional part, PostgreSQL provides exact decimal and approximate floating-point types.

| Type | Representation | Storage | Typical use |
|---|---|---|---|
| `NUMERIC` / `DECIMAL` | Exact decimal | Variable | Money, financial calculations |
| `REAL` | Approximate floating point | 4 bytes | Sensor readings, approximate measurements |
| `DOUBLE PRECISION` | Approximate floating point | 8 bytes | Scientific calculations requiring greater precision |

### Why floating-point arithmetic can be problematic

As a JavaScript developer, you may recognize this example:

```js
0.1 + 0.2;
// 0.30000000000000004

0.1 + 0.2 === 0.3;
// false
```

The issue is that some decimal fractions cannot be represented exactly in binary floating-point format.

The same principle applies to PostgreSQL:

```sql
SELECT
    0.1::NUMERIC + 0.2::NUMERIC AS exact_result,
    0.1::DOUBLE PRECISION + 0.2::DOUBLE PRECISION AS approximate_result;
```

Typical output:

| exact_result | approximate_result |
|---:|---:|
| 0.3 | 0.30000000000000004 |

```sql
SELECT
    (0.1::NUMERIC + 0.2::NUMERIC) = 0.3::NUMERIC AS exact_match,
    (0.1::DOUBLE PRECISION + 0.2::DOUBLE PRECISION)
        = 0.3::DOUBLE PRECISION AS approximate_match;
```

| exact_match | approximate_match |
|---|---|
| true | false |

`REAL` is also approximate, but uses single precision. Its displayed result may hide the underlying approximation. The example uses `DOUBLE PRECISION` to make the familiar floating-point discrepancy visible.

### 🚨 Never use floating-point types for exact monetary amounts

Imagine a wallet system that credits ₦0.10 and ₦0.20. The expected balance is exactly ₦0.30.

```sql
-- ❌ Poor choice for exact monetary balances
CREATE TABLE unsafe_wallets (
    balance REAL
);

-- ✅ Exact decimal representation
CREATE TABLE wallets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    balance NUMERIC(15, 2) NOT NULL DEFAULT 0
);
```

`NUMERIC` supports exact decimal arithmetic where the result is representable, but division and rounding can still require an explicit financial rounding policy. Another valid monetary design is storing integer minor units (e.g. kobo) using `BIGINT`.

---

## 📐 05. Understanding precision and scale (9:47–10:31)

```sql
NUMERIC(10, 2)
```

```text
       NUMERIC(10, 2)
                │  │
                │  └── Scale: 2 fractional digits
                └───── Precision: 10 total digits

          99,999,999.99
          └───────┘ └┘
           8 digits  2 digits
```

| Property | Value |
|---|---|
| Precision | 10 total digits |
| Scale | 2 digits after the decimal point |
| Maximum integer digits | 8 |
| Maximum value | 99,999,999.99 |
| Minimum value | -99,999,999.99 |

The sign and decimal point do not count toward precision.

### Practical example: Orders table

```sql
CREATE TABLE orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    tax_amount NUMERIC(10, 2) NOT NULL CHECK (tax_amount >= 0)
);
```

```sql
INSERT INTO orders (total_amount, tax_amount)
VALUES
    (25000.00, 1875.00),
    (150000.50, 11250.04),
    (99999999.99, 0.00);
```

| id | total_amount | tax_amount |
|---:|---:|---:|
| 1 | 25000.00 | 1875.00 |
| 2 | 150000.50 | 11250.04 |
| 3 | 99999999.99 | 0.00 |

### What happens when the input exceeds precision or scale?

```sql
SELECT 123.456::NUMERIC(10, 2);      -- 123.46
SELECT 123.454::NUMERIC(10, 2);      -- 123.45
SELECT 99999999.99::NUMERIC(10, 2);  -- 99999999.99
SELECT 100000000::NUMERIC(10, 2);    -- ERROR
```

| Input | Result | Explanation |
|---|---|---|
| `123.456` | `123.46` | Rounded to two decimal places |
| `123.454` | `123.45` | Rounded to two decimal places |
| `99999999.99` | Accepted | Fits eight integer digits and two fractional digits |
| `100000000` | Rejected | Nine integer digits exceed the permitted range |

```text
ERROR: numeric field overflow
SQLSTATE: 22003
```

> ⚠️ PostgreSQL rounds excess fractional digits for `NUMERIC(p,s)`; it does not automatically reject them. If rounding pushes the integer part beyond its permitted size, the value is rejected.

### Selecting the right precision for money

| Declaration | Maximum positive value |
|---|---:|
| `NUMERIC(5,2)` | ₦999.99 |
| `NUMERIC(8,2)` | ₦999,999.99 |
| `NUMERIC(10,2)` | ₦99,999,999.99 |
| `NUMERIC(15,2)` | ₦9,999,999,999,999.99 |

Unlike `NUMERIC(p,s)`, `REAL` does not accept a precision-and-scale declaration. PostgreSQL supports `FLOAT(p)` to select a floating-point precision category, not a fixed number of decimal places.

---

## 🏗️ 06. Putting everything together

```sql
CREATE TABLE inventory_products (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    sku VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    weight_kg REAL CHECK (weight_kg >= 0)
);
```

```sql
INSERT INTO inventory_products
    (name, sku, stock, rating, price, weight_kg)
VALUES
    ('Wireless Mouse', 'WM-001', 50, 4, 12500.00, 0.12),
    ('Mechanical Keyboard', 'MK-002', 25, 5, 45000.00, 0.85),
    ('4K Monitor', 'MN-003', 10, 5, 350000.00, 5.6);
```

```sql
SELECT id, name, sku, stock, rating, price, weight_kg
FROM inventory_products
ORDER BY id;
```

| id | name | sku | stock | rating | price | weight_kg |
|---:|---|---|---:|---:|---:|---:|
| 1 | Wireless Mouse | WM-001 | 50 | 4 | 12500.00 | 0.12 |
| 2 | Mechanical Keyboard | MK-002 | 25 | 5 | 45000.00 | 0.85 |
| 3 | 4K Monitor | MN-003 | 10 | 5 | 350000.00 | 5.6 |

### Why each type was chosen

| Column | Why? |
|---|---|
| `id` | Large integer range for growing records |
| `name`, `description` | No arbitrary string limit |
| `sku` | Genuine maximum length; unique identifier |
| `stock` | Whole numbers; negative inventory prohibited by this business rule |
| `rating` | Small integer with a 1–5 business range |
| `price` | Exact monetary representation |
| `weight_kg` | Approximate measurement, where small errors are acceptable |

`NOT NULL` prevents missing values, `DEFAULT` supplies a value when omitted, `UNIQUE` prevents duplicate SKUs, and `CHECK` enforces business rules. The identity syntax automatically generates IDs; primary keys are covered in a later lesson.

---

## 🧠 07. Quick revision cheat sheet

| What am I storing? | Choose |
|---|---|
| Unrestricted string | `TEXT` |
| String with a real maximum length | `VARCHAR(n)` |
| Small whole number | `SMALLINT` |
| General whole number | `INTEGER` |
| Very large whole number | `BIGINT` |
| Exact decimal or money | `NUMERIC(p,s)` |
| Approximate measurement | `REAL` or `DOUBLE PRECISION` |
| Positive-only number | Integer or numeric type + `CHECK` |

### Final takeaway

**Small. Simple. Honest.** Choose a data type that fits the expected values and future growth. Use constraints to enforce business rules at the database layer rather than relying exclusively on frontend or backend validation.

### 📚 Next lesson

Dates, times and timestamps in PostgreSQL.

### Study notes

- Based on the supplied lecture transcript; examples and additional constraints are illustrative additions.
- Run intentional error examples individually in your SQL editor. An error inside a transaction can cause subsequent statements to fail until rollback.
- Expected outputs are illustrative and were not executed against a live PostgreSQL instance.
- Technical clarifications: `BIGINT` is finite; `VARCHAR(n)` enforces maximum rather than exact length; PostgreSQL string types do not preallocate their declared length. MySQL string storage also depends on the type and storage engine, so the lecture's broad MySQL comparison should not be taken literally.
- Official reference: [PostgreSQL data types](https://www.postgresql.org/docs/current/datatype.html) · [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
