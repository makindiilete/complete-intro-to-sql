/*
The first thing you get in a postgres db is the INSTANCE, think of the instance as the server that runs postgres.

Under Instance you get DATABASES, under the database you get SCHEMA, Postgres comes with a default schema called public.

The public schema is sufficient for most use cases but you can create your own schema if you need to e.g.

APP schema, ADMIN schema, REPORTING schema etc.

SCHEMA : - Schema can be defined as the structure of your tables. That is, the types, the columns,
the relationships between tables, and the constraints etc.

TABLE : - Tables are the actual data that you store in your database. They are made up of rows and columns.
Each row represents a single record, and each column represents a single attribute of that record.

ROW : - A row is a single record in a table. It contains values for each column in the table.

COLUMN : - A column is a single attribute of a record in a table. It defines the type of data that can be stored in that attribute.


If someone ask "What schema is that table in?" They mean "What folder is that table in" because schema are like folders that
contains your tables.
*/



/*
Under SCHEMA, you see your TABLES
*/

//Connection String = Instance + Database name
