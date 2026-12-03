/*
When you use aggregate functions, sometimes you get the error message "Failed to run sql query: ERROR:  42803: column
"orders.customer_id" must appear in the GROUP BY clause or be used in an aggregate function LINE 2:   customer_id,^"

This error occurs when you are using an aggregate function (like SUM, COUNT, AVG, etc.) in your SQL query and you are
trying to select a column that is not part of the GROUP BY clause or is not being aggregated.

SOLUTION: To fix this error, you need to either include the column in the GROUP BY clause or use an aggregate function on it.
*/
