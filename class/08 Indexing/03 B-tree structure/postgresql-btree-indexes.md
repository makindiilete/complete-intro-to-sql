# 🌳 Understanding PostgreSQL B-Tree Indexes

## How root nodes, sorting and page splitting work

The first value inserted does not permanently become the root, and inserting a smaller value does not automatically change the root either.

The important distinction is between **sorting** and **tree balancing**.

Let's simulate a hotel booking index. For simplicity, assume each leaf page can hold a maximum of three values. Real PostgreSQL pages can hold many more, depending on entry sizes and available space.

## 1. Insert room 897

![B-tree illustration](diagrams/01.png)

At this point, there is only one page. That page is both the root and the leaf.

## 2. Insert room 500

![B-tree illustration](diagrams/02.png)

PostgreSQL places `500` before `897` because the keys are sorted. **The root page hasn't changed.** Only its contents have changed.

## 3. Insert room 1000

![B-tree illustration](diagrams/03.png)

The root page is now full in our example. Still no need to create another page.

## 4. Insert room 1312 --- page split! 💥

Now we have four values, but our imaginary page can only accommodate three.

PostgreSQL needs to split the page. In this illustrative split, it creates two leaf pages and a new root containing a separator key.

![B-tree illustration](diagrams/04.png)

Notice that `1000` exists in both the root and the leaf. The root directs the search, while the leaf contains the actual index entry and row pointer (TID).

The separator is not necessarily the mathematical median. PostgreSQL chooses split points based on page contents and implementation rules.

## 5. Insert an even smaller room number: 200

Does 200 become the root? **No!**

![B-tree illustration](diagrams/05.png)

PostgreSQL simply follows the existing tree, finds the appropriate leaf page, and inserts 200 in its correct sorted position.

## 🔍 What if we search for room 1000?

``` sql
SELECT * FROM hotel_bookings WHERE room_number = 1000;
```

Assuming PostgreSQL chooses an index scan, it follows the root separator to the matching leaf, obtains the row pointer and retrieves the booking from the table.

![B-tree illustration](diagrams/06.png)

Even if the search value matches the root separator, PostgreSQL must continue to the leaf. The exception is when the root itself is a leaf.

## 🧠 Key takeaways

| Event | Effect |
|---|---|
| Insert a smaller value | Insert into the appropriate leaf page |
| Insert a larger value | Insert into the appropriate leaf page |
| Leaf page becomes full | May split the page and update its parent |
| Root page needs to split | Create a new root |
| Search value matches a root separator | Continue to the appropriate leaf |

Insertion order can influence **when and where pages split**, which can influence the eventual tree structure. But it does not directly determine which value becomes the root.

> **Sorting determines where a value belongs. Page splitting determines how the tree grows.**

Once you separate those two concepts, the entire B-tree mechanism becomes much easier to understand.

------------------------------------------------------------------------

*Study note: These diagrams use a deliberately tiny page capacity and simplified separator routing to explain the concept, not an exact representation of PostgreSQL's on-disk pages. The diagrams are ordinary PNG images and do not require Mermaid support.*
