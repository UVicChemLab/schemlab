#!/usr/bin/env bash
# Use this script to start a docker container for a local development database
#
# Reads DATABASE_URL from the environment — mise provides it from
# mise.local.toml when run as `mise run db-up`.

DB_CONTAINER_NAME="schemlab-postgres"

if ! [ -x "$(command -v docker)" ]; then
  echo -e "Docker is not installed. Please install docker and try again.\nDocker install guide: https://docs.docker.com/engine/install/"
  exit 1
fi

if [ -z "$DATABASE_URL" ]; then
  echo "DATABASE_URL is not set."
  echo "Copy mise.local.toml.example to mise.local.toml and fill it in, then run this script via 'mise run db-up'."
  exit 1
fi

if [ "$(docker ps -q -f name=$DB_CONTAINER_NAME)" ]; then
  echo "Database container '$DB_CONTAINER_NAME' already running"
  exit 0
fi

if [ "$(docker ps -q -a -f name=$DB_CONTAINER_NAME)" ]; then
  docker start "$DB_CONTAINER_NAME"
  echo "Existing database container '$DB_CONTAINER_NAME' started"
  exit 0
fi

# Parse connection details from DATABASE_URL (postgresql://user:password@host:port/db)
DB_PASSWORD=$(echo "$DATABASE_URL" | awk -F':' '{print $3}' | awk -F'@' '{print $1}')
DB_PORT=$(echo "$DATABASE_URL" | awk -F':' '{print $4}' | awk -F'\/' '{print $1}')

if [ -z "$DB_PORT" ]; then
  DB_PORT=5432
fi

if [ "$DB_PASSWORD" = "password" ]; then
  echo "NOTE: You are using the default database password from mise.local.toml."
  echo "This is fine for local development only — do not reuse it elsewhere."
fi

docker run -d \
  --name $DB_CONTAINER_NAME \
  -e POSTGRES_USER="postgres" \
  -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -e POSTGRES_DB=schemlab \
  -p "$DB_PORT":5432 \
  docker.io/postgres && echo "Database container '$DB_CONTAINER_NAME' was successfully created"
