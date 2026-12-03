/*
//QUERY

select
  shipping_country,
  count(*) as order_count
from
  orders
group by
  shipping_country
having
  count(*) > 50


You might be wondering why we are using the HAVING clause instead of the WHERE clause.
The reason is that the WHERE clause filters rows before the aggregation, and you also cannot use it with aggregate functions e.g.

where count(*) > 50 // This will throw an error 'ERROR:  42803: aggregate functions are not allowed in WHERE'


So if you want to filter the results of an aggregate function, you need to use the HAVING clause.

ALSO, WHERE CLAUSE CAN NEVER COME AFTER THE GROUP BY CLAUSE.
*/
