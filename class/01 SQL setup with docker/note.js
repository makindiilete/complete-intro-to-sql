/*
Install the docker containers for the course : -

docker pull postgres:14
docker pull btholt/complete-intro-to-sql


Start the container using the command below : -

docker run -e POSTGRES_PASSWORD=lol --name=pg --rm -d -p 5432:5432 postgres:14

Where : -
-e : - Environment variable with the key POSTGRES_PASSWORD and value lol
--name : - Name of the container as pg
--rm : - Remove the container after it exits
-d : - Run the container in detached/background mode
-p : - Publish a container's port(s) to the host with port 5432
postgres:14 : - Version of the postgres image to use

docker kill pg

To stop the container and because we add --rm, the container will be removed after it exits.

docker ps

To list all running containers.

docker exec -u postgres -it pg psql

To get a session of being connected to postgress where : -

exec : - This means to execute a command in a running container
-u : - User to run the command as
-it : - Interactive mode
pg : - Name of the container
psql : - PostgreSQL interactive terminal


In the interactive postgress terminal, run \l

To list all databases.

In the interactive postgress terminal, run 'exit'

To exit the postgress terminal

 */
