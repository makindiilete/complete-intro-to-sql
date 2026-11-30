/*
One of the popular things you will get people argue about is using * when querying data.
It is generally considered a bad practice but it is actually not bad if you use it together with the LIMIT clause, this
way instead of returning all the columns in your table which can be millions, you only return a limited number of columns.

Despite the fact that using * can be argued not to be a bad practice, it is generally recommended to specify the columns
 you need in your query to improve performance and readability i.e. If you only need firstName and lastName,
 it is better to specify them explicitly instead of using *

*/

/*
SPECIFYING COLUMNS YOU NEED WHEN USING ORMs

Prisma - You use 'select', 'where' etc. // 01-4.png

One thing to note which can cause issue later down the flow in your code is when you select specific column and then later
you forgot you only selected username and phone number, then you start doing stuff like trying to return user.email,
which will cause an error and i.e. you will get an error saying user.email is not defined and you will then take a
user that has an email to an email confirmation flow maybe the second time. You would have avoid this issue if you
stick with your select * when using ORMs
*/


// So when writing SQL queries, limit results to what you need but when working with ORMs, it is better to allow the ORM
// to populate the entire object (You might want to use your WHERE, so you're also not returning data U do not need)
