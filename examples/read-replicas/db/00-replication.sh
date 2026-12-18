#!/bin/bash
# Runs once, when the primary's data directory is first created (docker-entrypoint-initdb.d).
# Creates the role the replica uses to stream WAL, and allows that role to connect
# for replication. Application roles are not given this privilege.
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -c "CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'replicator';"

# The default pg_hba.conf allows "all" databases, but not the "replication" pseudo-database.
echo "host replication replicator all scram-sha-256" >> "$PGDATA/pg_hba.conf"
