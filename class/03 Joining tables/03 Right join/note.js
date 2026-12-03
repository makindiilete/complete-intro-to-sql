/*
RIGHT JOIN : -

Right join is a type of join that returns all records from the right table (posts), and the matched records from the
left table (users). The result is NULL from the left side, if there is no match.

Unlike Inner Join, Right Join returns all the records from the right table and the matched records from the left table.
So if we have a post that does not have a corresponding user, we will still get that post in the result set with NULL values for the user columns.

This is not a commonly used join type, but it can be useful in certain scenarios where you want to ensure that all
records from the right table are included in the result set, regardless of whether there is a match in the left table but
instead of using a right join, you can use a left join and switch the order of the tables in the query.

SAMPLE QUERY : -
SELECT users.id, users.name, posts.title
FROM users
RIGHT JOIN posts ON users.id = posts.user_id;

EXPECTED OUTPUT : -
id | name  | title
-------------------------
1  | John  | Post 1
2  | Jane  | Post 2
NULL | NULL | Post 3

In this output, we can see that the first two rows have matching records in both tables, while the third row has no
matching record in the users table, resulting in NULL values for the id and name columns.
*/

/*
OUTER JOIN : -

Outer join is a type of join that returns all records from both tables, regardless of whether there is a match between them.
If there is no match, the result will contain NULL values for the columns of the table that does not have a match.

This is also not a commonly used join type, but it can be useful in certain scenarios where you want to ensure that all
 records from both tables are included in the result set, regardless of whether there is a match between them.

SAMPLE QUERY : -
SELECT users.id, users.name, posts.title
FROM users
RIGHT JOIN posts ON users.id = posts.user_id;

In this query, we are selecting the id and name columns from the users table and the title column from the posts table.

EXPECTED OUTPUT : -
id | name  | title
-------------------------
1  | John  | Post 1
2  | Jane  | Post 2
NULL | NULL | Post 3

In this output, we can see that the first two rows have matching records in both tables, while the third row has no
matching record in the users table, resulting in NULL values for the id and name columns.
*/
