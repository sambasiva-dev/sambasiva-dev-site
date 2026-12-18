# Read replicas: three runnable examples

The same small orders API, written three times: Spring Boot WebFlux (Java 21), ASP.NET Core (.NET 10) and Express (Node.js 22). Each one sends writes to a PostgreSQL primary and reads to a streaming replica. The article is `src/content/blog/read-replicas.mdx`.

## Layout

```
docker-compose.yml        primary and replica, PostgreSQL 17
db/00-replication.sh      creates the replication role (runs on the primary)
db/01-schema.sql          the orders table (runs on the primary, then streams to the replica)
springboot-webflux/       Spring Boot 3.5, WebFlux, R2DBC
dotnet/                   ASP.NET Core minimal API, Npgsql
nodejs/                   Express 5, node-postgres
```

## 1. Start the databases

```bash
docker compose up -d --wait
```

The primary listens on `localhost:15432` and the replica on `localhost:15433`. The host ports are not the default 5432 and 5433, so the examples do not clash with a Postgres already running on your machine.

Check that replication is streaming:

```bash
docker exec read-replicas-primary-1 psql -U postgres -d orders -c "select application_name, state from pg_stat_replication;"
docker exec read-replicas-replica-1 psql -U postgres -d orders -tAc "select pg_is_in_recovery();"   # expect: t
```

## 2. Run one of the APIs

Run one API at a time. Each listens on its own port.

| Stack | Command | Port |
| --- | --- | --- |
| Spring Boot | `cd springboot-webflux && mvn spring-boot:run` | 8080 |
| .NET | `cd dotnet && dotnet run` | 5000 |
| Node.js | `cd nodejs && npm install && npm start` | 3000 |

The connection strings in each project point at the two ports above. Override them with `PRIMARY_DATABASE_URL` and `REPLICA_DATABASE_URL` (Spring Boot and Node.js) or with `ConnectionStrings__Primary` and `ConnectionStrings__Replica` (.NET).

## 3. Try the API

These examples use port 3000. Change the port to match the stack you started.

```bash
# Create an order. The write goes to the primary.
curl -s -X POST localhost:3000/orders -H 'content-type: application/json' \
  -d '{"customerId":"c-1","totalCents":4200}'

# Read it back. The default read goes to the replica (X-Served-By: replica).
curl -s -i localhost:3000/orders/<id>

# Read it from the primary (X-Served-By: primary).
curl -s -i -H 'X-Consistency: strong' localhost:3000/orders/<id>

# List a customer's orders from the replica, newest first.
curl -s "localhost:3000/orders?customerId=c-1&limit=20"

# How far the replica is behind, in seconds (-1 means it has not replayed a commit yet).
curl -s localhost:3000/replication/lag
```

## 4. Watch a stale read

Pause replay on the replica, write, and read the same order from both places:

```bash
docker exec read-replicas-replica-1 psql -U postgres -d orders -c "select pg_wal_replay_pause();"

ID=$(curl -s -X POST localhost:3000/orders -H 'content-type: application/json' \
  -d '{"customerId":"c-2","totalCents":2500}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).id')

curl -s -o /dev/null -w '%{http_code}\n' localhost:3000/orders/$ID                          # 404: the replica does not have it yet
curl -s -o /dev/null -w '%{http_code}\n' -H 'X-Consistency: strong' localhost:3000/orders/$ID  # 200: the primary does

curl -s localhost:3000/replication/lag                                                       # the lag keeps growing while paused

docker exec read-replicas-replica-1 psql -U postgres -d orders -c "select pg_wal_replay_resume();"
```

Replay resumes and the replica catches up within a moment.

## Stop

```bash
docker compose down        # keeps the data volumes
docker compose down -v     # also deletes the data, so the replica takes a new base backup next time
```
