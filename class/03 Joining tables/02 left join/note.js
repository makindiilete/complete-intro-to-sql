/*
LEFT JOIN : -

Left join is a type of join that returns all records from the left table (users), and the matched records from the
right table (posts). The result is NULL from the right side, if there is no match.

Unlike Inner Join, Left Join returns all the records from the left table and the matched records from the right table.
So if we have a user who has not posted anything, we will still get that user in the result set with NULL values for the post columns.
*/

/*
DECIDING BETWEEN THE LEFT AND RIGHT TABLES : -

When performing a left join, the table that is specified first in the query is considered the "left" table, and the
second table is considered the "right" table.

For example, in the following query:

SELECT users.name, posts.title
FROM users
LEFT JOIN posts ON users.id = posts.user_id;

The "users" table is the left table, and the "posts" table is the right table. The result will include all users,
regardless of whether they have made any posts, and any matching post information will be included for those users who have made posts.
*/
