#!/bin/sh
set -eu

export PGPASSWORD="$POSTGRES_PASSWORD"
psql --no-psqlrc --set=ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<'SQL'
\getenv app_password SOCIALONE_LOCAL_APP_PASSWORD
\getenv migrator_password SOCIALONE_LOCAL_MIGRATOR_PASSWORD

CREATE ROLE socialone_app
  LOGIN PASSWORD :'app_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE socialone_migrator
  LOGIN PASSWORD :'migrator_password'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE DATABASE socialone_dev
  WITH OWNER socialone_local_bootstrap
  ENCODING 'UTF8'
  TEMPLATE template0;
GRANT CONNECT ON DATABASE socialone_dev TO socialone_app, socialone_migrator;
GRANT CREATE ON DATABASE socialone_dev TO socialone_migrator;
ALTER DATABASE socialone_dev SET timezone TO 'UTC';
ALTER ROLE socialone_app SET statement_timeout TO '10s';
ALTER ROLE socialone_migrator SET statement_timeout TO '30s';

\connect socialone_dev
CREATE SCHEMA system AUTHORIZATION socialone_migrator;
GRANT USAGE, CREATE ON SCHEMA system TO socialone_migrator;
SQL
