-- Run in a scratch database/session. Temporary table avoids changing existing data.
CREATE TEMP TABLE users (id integer PRIMARY KEY, name text, country text, status text);
INSERT INTO users VALUES (4,'Roslyn','US','active'),(5,'Mike','US','active'),(8,'Alex','UK','active'),(9,'Sam','US','pending'),(12,'Chris','UK','pending'),(17,'Virgil','US','active');
ANALYZE users;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE status='active' AND country='US';
CREATE INDEX users_status ON users(status);
CREATE INDEX users_country ON users(country);
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE status='active' AND country='US';
DROP INDEX pg_temp.users_status, pg_temp.users_country;
CREATE INDEX users_country_status ON users(country,status);
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE status='active' AND country='US';
SELECT * FROM users WHERE country='US' AND status='active';
SELECT * FROM users WHERE country='US';
SELECT * FROM users WHERE status='active';
-- Small dataset may favor sequential scans even with indexes.

-- Compare the reverse column order in isolation.
DROP INDEX pg_temp.users_country_status;
CREATE INDEX users_status_country ON users(status,country);
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE country='US';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE status='active';
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM users WHERE country='US' AND status='active';
