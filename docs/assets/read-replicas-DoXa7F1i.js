import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$ReadReplicasScene } from './ReadReplicasScene-BGEG5_Gx.js';
import { $ as $$CodeTabs } from './CodeTabs-B3-jYTFp.js';
import 'clsx';

const __vite_glob_0_0 = "# Read replicas: three runnable examples\n\nThe same small orders API, written three times: Spring Boot WebFlux (Java 21), ASP.NET Core (.NET 10) and Express (Node.js 22). Each one sends writes to a PostgreSQL primary and reads to a streaming replica. The article is `src/content/blog/read-replicas.mdx`.\n\n## Layout\n\n```\ndocker-compose.yml        primary and replica, PostgreSQL 17\ndb/00-replication.sh      creates the replication role (runs on the primary)\ndb/01-schema.sql          the orders table (runs on the primary, then streams to the replica)\nspringboot-webflux/       Spring Boot 3.5, WebFlux, R2DBC\ndotnet/                   ASP.NET Core minimal API, Npgsql\nnodejs/                   Express 5, node-postgres\n```\n\n## 1. Start the databases\n\n```bash\ndocker compose up -d --wait\n```\n\nThe primary listens on `localhost:15432` and the replica on `localhost:15433`. The host ports are not the default 5432 and 5433, so the examples do not clash with a Postgres already running on your machine.\n\nCheck that replication is streaming:\n\n```bash\ndocker exec read-replicas-primary-1 psql -U postgres -d orders -c \"select application_name, state from pg_stat_replication;\"\ndocker exec read-replicas-replica-1 psql -U postgres -d orders -tAc \"select pg_is_in_recovery();\"   # expect: t\n```\n\n## 2. Run one of the APIs\n\nRun one API at a time. Each listens on its own port.\n\n| Stack | Command | Port |\n| --- | --- | --- |\n| Spring Boot | `cd springboot-webflux && mvn spring-boot:run` | 8080 |\n| .NET | `cd dotnet && dotnet run` | 5000 |\n| Node.js | `cd nodejs && npm install && npm start` | 3000 |\n\nThe connection strings in each project point at the two ports above. Override them with `PRIMARY_DATABASE_URL` and `REPLICA_DATABASE_URL` (Spring Boot and Node.js) or with `ConnectionStrings__Primary` and `ConnectionStrings__Replica` (.NET).\n\n## 3. Try the API\n\nThese examples use port 3000. Change the port to match the stack you started.\n\n```bash\n# Create an order. The write goes to the primary.\ncurl -s -X POST localhost:3000/orders -H 'content-type: application/json' \\\n  -d '{\"customerId\":\"c-1\",\"totalCents\":4200}'\n\n# Read it back. The default read goes to the replica (X-Served-By: replica).\ncurl -s -i localhost:3000/orders/<id>\n\n# Read it from the primary (X-Served-By: primary).\ncurl -s -i -H 'X-Consistency: strong' localhost:3000/orders/<id>\n\n# List a customer's orders from the replica, newest first.\ncurl -s \"localhost:3000/orders?customerId=c-1&limit=20\"\n\n# How far the replica is behind, in seconds (-1 means it has not replayed a commit yet).\ncurl -s localhost:3000/replication/lag\n```\n\n## 4. Watch a stale read\n\nPause replay on the replica, write, and read the same order from both places:\n\n```bash\ndocker exec read-replicas-replica-1 psql -U postgres -d orders -c \"select pg_wal_replay_pause();\"\n\nID=$(curl -s -X POST localhost:3000/orders -H 'content-type: application/json' \\\n  -d '{\"customerId\":\"c-2\",\"totalCents\":2500}' | node -pe 'JSON.parse(require(\"fs\").readFileSync(0)).id')\n\ncurl -s -o /dev/null -w '%{http_code}\\n' localhost:3000/orders/$ID                          # 404: the replica does not have it yet\ncurl -s -o /dev/null -w '%{http_code}\\n' -H 'X-Consistency: strong' localhost:3000/orders/$ID  # 200: the primary does\n\ncurl -s localhost:3000/replication/lag                                                       # the lag keeps growing while paused\n\ndocker exec read-replicas-replica-1 psql -U postgres -d orders -c \"select pg_wal_replay_resume();\"\n```\n\nReplay resumes and the replica catches up within a moment.\n\n## Stop\n\n```bash\ndocker compose down        # keeps the data volumes\ndocker compose down -v     # also deletes the data, so the replica takes a new base backup next time\n```\n";

const __vite_glob_0_1 = "#!/bin/bash\n# Runs once, when the primary's data directory is first created (docker-entrypoint-initdb.d).\n# Creates the role the replica uses to stream WAL, and allows that role to connect\n# for replication. Application roles are not given this privilege.\nset -e\n\npsql -v ON_ERROR_STOP=1 --username \"$POSTGRES_USER\" --dbname \"$POSTGRES_DB\" \\\n  -c \"CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'replicator';\"\n\n# The default pg_hba.conf allows \"all\" databases, but not the \"replication\" pseudo-database.\necho \"host replication replicator all scram-sha-256\" >> \"$PGDATA/pg_hba.conf\"\n";

const __vite_glob_0_2 = "-- Runs on the primary only. Streaming replication copies it to the replica.\n-- The application generates the id, so no database default is needed.\n\nCREATE TABLE orders (\n    id           UUID        PRIMARY KEY,\n    customer_id  TEXT        NOT NULL,\n    status       TEXT        NOT NULL,\n    total_cents  BIGINT      NOT NULL CHECK (total_cents >= 0),\n    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()\n);\n\n-- \"List a customer's orders, newest first\" is served by this index on the replica.\nCREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at DESC);\n";

const __vite_glob_0_3 = "name: read-replicas\n\n# Local infrastructure shared by all three examples.\n#   primary  PostgreSQL 17, accepts reads and writes          (localhost:15432)\n#   replica  PostgreSQL 17, a streaming standby, read-only    (localhost:15433)\n#\n# On first start the replica takes a base backup from the primary and then streams\n# WAL from it. The schema in db/01-schema.sql is created on the primary and copied\n# to the replica by replication, so the replica needs no setup of its own.\n#\n# Start everything and wait for the health checks:  docker compose up -d --wait\n\nservices:\n  primary:\n    image: postgres:17\n    ports:\n      - \"15432:5432\"\n    environment:\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: postgres\n      POSTGRES_DB: orders\n      PGDATA: /var/lib/postgresql/data\n    volumes:\n      # Runs once, when the primary's data directory is first created.\n      - ./db:/docker-entrypoint-initdb.d:ro\n      - primary-data:/var/lib/postgresql/data\n    healthcheck:\n      test: [\"CMD-SHELL\", \"pg_isready -U postgres -d orders\"]\n      interval: 2s\n      timeout: 3s\n      retries: 30\n\n  replica:\n    image: postgres:17\n    depends_on:\n      primary:\n        condition: service_healthy\n    ports:\n      - \"15433:5432\"\n    environment:\n      # The replica connects to the primary as \"replicator\" (created in db/00-replication.sh).\n      # libpq reads PGPASSWORD for both pg_basebackup and the streaming connection.\n      PGPASSWORD: replicator\n      PGDATA: /var/lib/postgresql/data\n    volumes:\n      - replica-data:/var/lib/postgresql/data\n    # If the data directory is empty, copy the primary with pg_basebackup. -R writes\n    # standby.signal and primary_conninfo, so the server starts as a standby.\n    entrypoint: [\"/bin/bash\", \"-c\"]\n    command:\n      - |\n        set -e\n        if [ ! -s \"$$PGDATA/PG_VERSION\" ]; then\n          echo \"replica: taking a base backup from the primary\"\n          mkdir -p \"$$PGDATA\"\n          chown postgres:postgres \"$$PGDATA\"\n          chmod 0700 \"$$PGDATA\"\n          gosu postgres pg_basebackup -h primary -p 5432 -U replicator -D \"$$PGDATA\" -Fp -Xs -R\n        fi\n        exec docker-entrypoint.sh postgres\n    healthcheck:\n      test: [\"CMD-SHELL\", \"pg_isready -U postgres -d orders\"]\n      interval: 2s\n      timeout: 3s\n      retries: 60\n\nvolumes:\n  primary-data:\n  replica-data:\n";

const __vite_glob_0_4 = "using Npgsql;\nusing ReadReplicas.Models;\n\nnamespace ReadReplicas.Data;\n\n// Reads one order from a result set. Every query that uses it selects these five columns, in this order.\ninternal static class OrderRow\n{\n    public static Order Read(NpgsqlDataReader reader) => new(\n        Id: reader.GetGuid(0),\n        CustomerId: reader.GetString(1),\n        Status: reader.GetString(2),\n        TotalCents: reader.GetInt64(3),\n        CreatedAt: reader.GetFieldValue<DateTimeOffset>(4));\n}\n";

const __vite_glob_0_5 = "using Microsoft.Extensions.DependencyInjection;\nusing Npgsql;\nusing ReadReplicas.Models;\n\nnamespace ReadReplicas.Data;\n\n// Every query here runs on the primary. Writes must go here, and so must reads that\n// need the newest data (the X-Consistency: strong path in Program.cs).\npublic sealed class PrimaryOrderStore([FromKeyedServices(\"primary\")] NpgsqlDataSource dataSource)\n{\n    public async Task<Order> CreateAsync(string customerId, long totalCents, CancellationToken ct)\n    {\n        await using var cmd = dataSource.CreateCommand(\"\"\"\n            INSERT INTO orders (id, customer_id, status, total_cents, created_at)\n            VALUES ($1, $2, 'PLACED', $3, now())\n            RETURNING id, customer_id, status, total_cents, created_at\n            \"\"\");\n        cmd.Parameters.AddWithValue(Guid.NewGuid());\n        cmd.Parameters.AddWithValue(customerId);\n        cmd.Parameters.AddWithValue(totalCents);\n\n        await using var reader = await cmd.ExecuteReaderAsync(ct);\n        await reader.ReadAsync(ct);\n        return OrderRow.Read(reader);\n    }\n\n    public async Task<Order?> GetAsync(Guid id, CancellationToken ct)\n    {\n        await using var cmd = dataSource.CreateCommand(\"\"\"\n            SELECT id, customer_id, status, total_cents, created_at\n            FROM orders WHERE id = $1\n            \"\"\");\n        cmd.Parameters.AddWithValue(id);\n\n        await using var reader = await cmd.ExecuteReaderAsync(ct);\n        return await reader.ReadAsync(ct) ? OrderRow.Read(reader) : null;\n    }\n}\n";

const __vite_glob_0_6 = "using Microsoft.Extensions.DependencyInjection;\nusing Npgsql;\nusing ReadReplicas.Models;\n\nnamespace ReadReplicas.Data;\n\n// Every query here runs on the replica. It is a standby, so it cannot accept writes, and it\n// can be a few seconds behind the primary. Use it for reads that can tolerate that.\npublic sealed class ReplicaOrderStore([FromKeyedServices(\"replica\")] NpgsqlDataSource dataSource)\n{\n    public async Task<Order?> GetAsync(Guid id, CancellationToken ct)\n    {\n        await using var cmd = dataSource.CreateCommand(\"\"\"\n            SELECT id, customer_id, status, total_cents, created_at\n            FROM orders WHERE id = $1\n            \"\"\");\n        cmd.Parameters.AddWithValue(id);\n\n        await using var reader = await cmd.ExecuteReaderAsync(ct);\n        return await reader.ReadAsync(ct) ? OrderRow.Read(reader) : null;\n    }\n\n    public async Task<List<Order>> ListByCustomerAsync(string customerId, int limit, CancellationToken ct)\n    {\n        await using var cmd = dataSource.CreateCommand(\"\"\"\n            SELECT id, customer_id, status, total_cents, created_at\n            FROM orders WHERE customer_id = $1\n            ORDER BY created_at DESC LIMIT $2\n            \"\"\");\n        cmd.Parameters.AddWithValue(customerId);\n        cmd.Parameters.AddWithValue(limit);\n\n        var orders = new List<Order>();\n        await using var reader = await cmd.ExecuteReaderAsync(ct);\n        while (await reader.ReadAsync(ct))\n        {\n            orders.Add(OrderRow.Read(reader));\n        }\n        return orders;\n    }\n\n    // Seconds since the replica last replayed a commit, or -1 if it has not replayed one yet.\n    // Caveat: on an idle primary this grows even when the replica is caught up.\n    public async Task<double> ReplicationLagSecondsAsync(CancellationToken ct)\n    {\n        await using var cmd = dataSource.CreateCommand(\"\"\"\n            SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1)\n            \"\"\");\n        var value = await cmd.ExecuteScalarAsync(ct);\n        return Convert.ToDouble(value);\n    }\n}\n";

const __vite_glob_0_7 = "namespace ReadReplicas.Models;\n\npublic sealed record Order(\n    Guid Id,\n    string CustomerId,\n    string Status,\n    long TotalCents,\n    DateTimeOffset CreatedAt);\n\npublic sealed record CreateOrderRequest(string? CustomerId, long TotalCents);\n";

const __vite_glob_0_8 = "using Microsoft.Extensions.DependencyInjection;\nusing Npgsql;\nusing ReadReplicas.Data;\nusing ReadReplicas.Models;\n\nvar builder = WebApplication.CreateBuilder(args);\n\n// Two data sources, one per database. Each is registered under a key, so a class that asks\n// for \"replica\" cannot receive the primary by mistake.\nbuilder.Services.AddKeyedSingleton<NpgsqlDataSource>(\"primary\",\n    (_, _) => NpgsqlDataSource.Create(builder.Configuration.GetConnectionString(\"Primary\")!));\nbuilder.Services.AddKeyedSingleton<NpgsqlDataSource>(\"replica\",\n    (_, _) => NpgsqlDataSource.Create(builder.Configuration.GetConnectionString(\"Replica\")!));\nbuilder.Services.AddSingleton<PrimaryOrderStore>();\nbuilder.Services.AddSingleton<ReplicaOrderStore>();\n\nvar app = builder.Build();\n\n// Writes always go to the primary.\napp.MapPost(\"/orders\", async (CreateOrderRequest body, PrimaryOrderStore primary, CancellationToken ct) =>\n{\n    if (string.IsNullOrWhiteSpace(body.CustomerId) || body.TotalCents < 0)\n    {\n        return Results.BadRequest(new { error = \"customerId is required and totalCents must be >= 0\" });\n    }\n\n    var order = await primary.CreateAsync(body.CustomerId, body.TotalCents, ct);\n    return Results.Created($\"/orders/{order.Id}\", order);\n});\n\n// Reads go to the replica by default. \"X-Consistency: strong\" reads from the primary.\napp.MapGet(\"/orders/{id:guid}\", async (Guid id, HttpContext http, PrimaryOrderStore primary, ReplicaOrderStore replica, CancellationToken ct) =>\n{\n    var strong = string.Equals(http.Request.Headers[\"X-Consistency\"], \"strong\", StringComparison.OrdinalIgnoreCase);\n    http.Response.Headers[\"X-Served-By\"] = strong ? \"primary\" : \"replica\";\n\n    var order = strong ? await primary.GetAsync(id, ct) : await replica.GetAsync(id, ct);\n    return order is null ? Results.NotFound() : Results.Ok(order);\n});\n\napp.MapGet(\"/orders\", async (string? customerId, int? limit, HttpContext http, ReplicaOrderStore replica, CancellationToken ct) =>\n{\n    if (string.IsNullOrEmpty(customerId))\n    {\n        return Results.BadRequest(new { error = \"customerId query parameter is required\" });\n    }\n\n    http.Response.Headers[\"X-Served-By\"] = \"replica\";\n    var orders = await replica.ListByCustomerAsync(customerId, Math.Clamp(limit ?? 20, 1, 100), ct);\n    return Results.Ok(orders);\n});\n\napp.MapGet(\"/replication/lag\", async (ReplicaOrderStore replica, CancellationToken ct) =>\n    Results.Ok(new { replicaLagSeconds = await replica.ReplicationLagSecondsAsync(ct) }));\n\napp.Run();\n";

const __vite_glob_0_9 = "<Project Sdk=\"Microsoft.NET.Sdk.Web\">\n\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <RootNamespace>ReadReplicas</RootNamespace>\n  </PropertyGroup>\n\n  <ItemGroup>\n    <!-- PostgreSQL driver. Each NpgsqlDataSource in Program.cs owns its own connection pool. -->\n    <PackageReference Include=\"Npgsql\" Version=\"10.0.4\" />\n  </ItemGroup>\n\n</Project>\n";

const __vite_glob_0_10 = "{\n  \"Logging\": {\n    \"LogLevel\": {\n      \"Default\": \"Information\",\n      \"Microsoft.AspNetCore\": \"Warning\"\n    }\n  },\n  \"AllowedHosts\": \"*\",\n  \"ConnectionStrings\": {\n    \"Primary\": \"Host=localhost;Port=15432;Username=postgres;Password=postgres;Database=orders;Maximum Pool Size=10\",\n    \"Replica\": \"Host=localhost;Port=15433;Username=postgres;Password=postgres;Database=orders;Maximum Pool Size=10;Options=-c default_transaction_read_only=on\"\n  }\n}\n";

const __vite_glob_0_11 = "{\n  \"name\": \"read-replicas-node\",\n  \"version\": \"1.0.0\",\n  \"lockfileVersion\": 3,\n  \"requires\": true,\n  \"packages\": {\n    \"\": {\n      \"name\": \"read-replicas-node\",\n      \"version\": \"1.0.0\",\n      \"dependencies\": {\n        \"express\": \"^5.1.0\",\n        \"pg\": \"^8.16.0\"\n      },\n      \"engines\": {\n        \"node\": \">=22\"\n      }\n    },\n    \"node_modules/accepts\": {\n      \"version\": \"2.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/accepts/-/accepts-2.0.0.tgz\",\n      \"integrity\": \"sha512-5cvg6CtKwfgdmVqY1WIiXKc3Q1bkRqGLi+2W/6ao+6Y7gu/RCwRuAhGEzh5B4KlszSuTLgZYuqFqo5bImjNKng==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"mime-types\": \"^3.0.0\",\n        \"negotiator\": \"^1.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      }\n    },\n    \"node_modules/body-parser\": {\n      \"version\": \"2.4.0\",\n      \"resolved\": \"https://registry.npmjs.org/body-parser/-/body-parser-2.4.0.tgz\",\n      \"integrity\": \"sha512-Ifk1KcLrxaGt1occQagQNFNNOqRt1LFuehEnHHzB8Z6cRgIxRU1TBaiIsUiCdA+gy5PL7Y1IX31DNKkRmxtXjQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"bytes\": \"^3.1.2\",\n        \"content-type\": \"^2.1.0\",\n        \"debug\": \"^4.4.3\",\n        \"http-errors\": \"^2.0.1\",\n        \"iconv-lite\": \"^0.7.3\",\n        \"on-finished\": \"^2.4.1\",\n        \"qs\": \"^6.16.1\",\n        \"raw-body\": \"^3.0.2\",\n        \"type-is\": \"^2.1.0\"\n      },\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/bytes\": {\n      \"version\": \"3.1.2\",\n      \"resolved\": \"https://registry.npmjs.org/bytes/-/bytes-3.1.2.tgz\",\n      \"integrity\": \"sha512-/Nf7TyzTx6S3yRJObOAV7956r8cr2+Oj8AC5dt8wSP3BQAoeX58NoHyCU8P8zGkNXStjTSi6fzO6F0pBdcYbEg==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/call-bind-apply-helpers\": {\n      \"version\": \"1.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/call-bind-apply-helpers/-/call-bind-apply-helpers-1.0.2.tgz\",\n      \"integrity\": \"sha512-Sp1ablJ0ivDkSzjcaJdxEunN5/XvksFJ2sMBFfq6x0ryhQV/2b/KwFe21cMpmHtPOSij8K99/wSfoEuTObmuMQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"es-errors\": \"^1.3.0\",\n        \"function-bind\": \"^1.1.2\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/call-bound\": {\n      \"version\": \"1.0.4\",\n      \"resolved\": \"https://registry.npmjs.org/call-bound/-/call-bound-1.0.4.tgz\",\n      \"integrity\": \"sha512-+ys997U96po4Kx/ABpBCqhA9EuxJaQWDQg7295H4hBphv3IZg0boBKuwYpt4YXp6MZ5AmZQnU/tyMTlRpaSejg==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"call-bind-apply-helpers\": \"^1.0.2\",\n        \"get-intrinsic\": \"^1.3.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/content-disposition\": {\n      \"version\": \"2.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/content-disposition/-/content-disposition-2.0.1.tgz\",\n      \"integrity\": \"sha512-e+H0ZXHSWYrENhQzw1LPuP4oF5MzVKmDU6d3hxlvaPEYLLg62MxtQNPRx4SYSuYJSBUgnQIG4HIN2tEtNv7Dog==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/content-type\": {\n      \"version\": \"2.1.0\",\n      \"resolved\": \"https://registry.npmjs.org/content-type/-/content-type-2.1.0.tgz\",\n      \"integrity\": \"sha512-mj7UPXE0jaqaOsukNZRUEfEi2AcL7C/vwmwcHV0O97eO1E1pxBZuyjlZrx5seTaNBg1U6+o35wpa35Qfcc+7ag==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/cookie\": {\n      \"version\": \"0.7.2\",\n      \"resolved\": \"https://registry.npmjs.org/cookie/-/cookie-0.7.2.tgz\",\n      \"integrity\": \"sha512-yki5XnKuf750l50uGTllt6kKILY4nQ1eNIQatoXEByZ5dWgnKqbnqmTrBE5B4N7lrMJKQ2ytWMiTO2o0v6Ew/w==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      }\n    },\n    \"node_modules/cookie-signature\": {\n      \"version\": \"1.2.2\",\n      \"resolved\": \"https://registry.npmjs.org/cookie-signature/-/cookie-signature-1.2.2.tgz\",\n      \"integrity\": \"sha512-D76uU73ulSXrD1UXF4KE2TMxVVwhsnCgfAyTg9k8P6KGZjlXKrOLe4dJQKI3Bxi5wjesZoFXJWElNWBjPZMbhg==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=6.6.0\"\n      }\n    },\n    \"node_modules/debug\": {\n      \"version\": \"4.4.3\",\n      \"resolved\": \"https://registry.npmjs.org/debug/-/debug-4.4.3.tgz\",\n      \"integrity\": \"sha512-RGwwWnwQvkVfavKVt22FGLw+xYSdzARwm0ru6DhTVA3umU5hZc28V3kO4stgYryrTlLpuvgI9GiijltAjNbcqA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"ms\": \"^2.1.3\"\n      },\n      \"engines\": {\n        \"node\": \">=6.0\"\n      },\n      \"peerDependenciesMeta\": {\n        \"supports-color\": {\n          \"optional\": true\n        }\n      }\n    },\n    \"node_modules/depd\": {\n      \"version\": \"2.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/depd/-/depd-2.0.0.tgz\",\n      \"integrity\": \"sha512-g7nH6P6dyDioJogAAGprGpCtVImJhpPk/roCzdb3fIh61/s/nPsfR6onyMwkCAR/OlC3yBC0lESvUoQEAssIrw==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/dunder-proto\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/dunder-proto/-/dunder-proto-1.0.1.tgz\",\n      \"integrity\": \"sha512-KIN/nDJBQRcXw0MLVhZE9iQHmG68qAVIBg9CqmUYjmQIhgij9U5MFvrqkUL5FbtyyzZuOeOt0zdeRe4UY7ct+A==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"call-bind-apply-helpers\": \"^1.0.1\",\n        \"es-errors\": \"^1.3.0\",\n        \"gopd\": \"^1.2.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/ee-first\": {\n      \"version\": \"1.1.1\",\n      \"resolved\": \"https://registry.npmjs.org/ee-first/-/ee-first-1.1.1.tgz\",\n      \"integrity\": \"sha512-WMwm9LhRUo+WUaRN+vRuETqG89IgZphVSNkdFgeb6sS/E4OrDIN7t48CAewSHXc6C8lefD8KKfr5vY61brQlow==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/encodeurl\": {\n      \"version\": \"2.0.3\",\n      \"resolved\": \"https://registry.npmjs.org/encodeurl/-/encodeurl-2.0.3.tgz\",\n      \"integrity\": \"sha512-mIteYONiEfc4xWf2F1WXovh1c8npzS00vNeiUPdwFF+QlVJni+gNvpQltLMQhob8rew/bWWc/bGTuUr0EUGt0w==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/es-define-property\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/es-define-property/-/es-define-property-1.0.1.tgz\",\n      \"integrity\": \"sha512-e3nRfgfUZ4rNGL232gUgX06QNyyez04KdjFrF+LTRoOXmrOgFKDg4BCdsjW8EnT69eqdYGmRpJwiPVYNrCaW3g==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/es-errors\": {\n      \"version\": \"1.3.0\",\n      \"resolved\": \"https://registry.npmjs.org/es-errors/-/es-errors-1.3.0.tgz\",\n      \"integrity\": \"sha512-Zf5H2Kxt2xjTvbJvP2ZWLEICxA6j+hAmMzIlypy4xcBg1vKVnx89Wy0GbS+kf5cwCVFFzdCFh2XSCFNULS6csw==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/es-object-atoms\": {\n      \"version\": \"1.1.2\",\n      \"resolved\": \"https://registry.npmjs.org/es-object-atoms/-/es-object-atoms-1.1.2.tgz\",\n      \"integrity\": \"sha512-HWcBoN6NileqtSydK2FqHbS/LoDd2pqrnQHLyJzBj4kOp/ky2MWMN694xOfkK8/SnUsW2DH7EfyVlydKCsm1Zw==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"es-errors\": \"^1.3.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/escape-html\": {\n      \"version\": \"1.0.3\",\n      \"resolved\": \"https://registry.npmjs.org/escape-html/-/escape-html-1.0.3.tgz\",\n      \"integrity\": \"sha512-NiSupZ4OeuGwr68lGIeym/ksIZMJodUGOSCZ/FSnTxcrekbvqrgdUxlJOMpijaKZVjAJrWrGs/6Jy8OMuyj9ow==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/etag\": {\n      \"version\": \"1.8.1\",\n      \"resolved\": \"https://registry.npmjs.org/etag/-/etag-1.8.1.tgz\",\n      \"integrity\": \"sha512-aIL5Fx7mawVa300al2BnEE4iNvo1qETxLrPI/o05L7z6go7fCw1J6EQmbK4FmJ2AS7kgVF/KEZWufBfdClMcPg==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      }\n    },\n    \"node_modules/express\": {\n      \"version\": \"5.3.0\",\n      \"resolved\": \"https://registry.npmjs.org/express/-/express-5.3.0.tgz\",\n      \"integrity\": \"sha512-qCqy1xSoaugxOD4IVHb1ZWdkvCF2W3aE2okKouWj8VwJ+ztskSiXoBnCSJqfKT+cVPJhuJqe9YLbY425+Zh00g==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"accepts\": \"^2.0.0\",\n        \"body-parser\": \"^2.3.0\",\n        \"content-disposition\": \"^2.0.1\",\n        \"content-type\": \"^2.0.0\",\n        \"cookie\": \"^0.7.1\",\n        \"cookie-signature\": \"^1.2.1\",\n        \"debug\": \"^4.4.0\",\n        \"depd\": \"^2.0.0\",\n        \"encodeurl\": \"^2.0.0\",\n        \"escape-html\": \"^1.0.3\",\n        \"etag\": \"^1.8.1\",\n        \"finalhandler\": \"^2.1.0\",\n        \"fresh\": \"^2.0.0\",\n        \"http-errors\": \"^2.0.0\",\n        \"merge-descriptors\": \"^2.0.0\",\n        \"mime-types\": \"^3.0.0\",\n        \"on-finished\": \"^2.4.1\",\n        \"once\": \"^1.4.0\",\n        \"parseurl\": \"^1.3.3\",\n        \"proxy-addr\": \"^2.0.8\",\n        \"qs\": \"^6.16.0\",\n        \"range-parser\": \"^1.2.1\",\n        \"router\": \"^2.2.0\",\n        \"send\": \"^1.1.0\",\n        \"serve-static\": \"^2.2.0\",\n        \"statuses\": \"^2.0.1\",\n        \"type-is\": \"^2.1.0\",\n        \"vary\": \"^1.1.2\"\n      },\n      \"engines\": {\n        \"node\": \">= 18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/finalhandler\": {\n      \"version\": \"2.1.1\",\n      \"resolved\": \"https://registry.npmjs.org/finalhandler/-/finalhandler-2.1.1.tgz\",\n      \"integrity\": \"sha512-S8KoZgRZN+a5rNwqTxlZZePjT/4cnm0ROV70LedRHZ0p8u9fRID0hJUZQpkKLzro8LfmC8sx23bY6tVNxv8pQA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"debug\": \"^4.4.0\",\n        \"encodeurl\": \"^2.0.0\",\n        \"escape-html\": \"^1.0.3\",\n        \"on-finished\": \"^2.4.1\",\n        \"parseurl\": \"^1.3.3\",\n        \"statuses\": \"^2.0.1\"\n      },\n      \"engines\": {\n        \"node\": \">= 18.0.0\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/forwarded\": {\n      \"version\": \"0.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/forwarded/-/forwarded-0.2.0.tgz\",\n      \"integrity\": \"sha512-buRG0fpBtRHSTCOASe6hD258tEubFoRLb4ZNA6NxMVHNw2gOcwHo9wyablzMzOA5z9xA9L1KNjk/Nt6MT9aYow==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      }\n    },\n    \"node_modules/fresh\": {\n      \"version\": \"2.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/fresh/-/fresh-2.0.0.tgz\",\n      \"integrity\": \"sha512-Rx/WycZ60HOaqLKAi6cHRKKI7zxWbJ31MhntmtwMoaTeF7XFH9hhBp8vITaMidfljRQ6eYWCKkaTK+ykVJHP2A==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/function-bind\": {\n      \"version\": \"1.1.2\",\n      \"resolved\": \"https://registry.npmjs.org/function-bind/-/function-bind-1.1.2.tgz\",\n      \"integrity\": \"sha512-7XHNxH7qX9xG5mIwxkhumTox/MIRNcOgDrxWsMt2pAr23WHp6MrRlN7FBSFpCpr+oVO0F744iUgR82nJMfG2SA==\",\n      \"license\": \"MIT\",\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/get-intrinsic\": {\n      \"version\": \"1.3.0\",\n      \"resolved\": \"https://registry.npmjs.org/get-intrinsic/-/get-intrinsic-1.3.0.tgz\",\n      \"integrity\": \"sha512-9fSjSaos/fRIVIp+xSJlE6lfwhES7LNtKaCBIamHsjr2na1BiABJPo0mOjjz8GJDURarmCPGqaiVg5mfjb98CQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"call-bind-apply-helpers\": \"^1.0.2\",\n        \"es-define-property\": \"^1.0.1\",\n        \"es-errors\": \"^1.3.0\",\n        \"es-object-atoms\": \"^1.1.1\",\n        \"function-bind\": \"^1.1.2\",\n        \"get-proto\": \"^1.0.1\",\n        \"gopd\": \"^1.2.0\",\n        \"has-symbols\": \"^1.1.0\",\n        \"hasown\": \"^2.0.2\",\n        \"math-intrinsics\": \"^1.1.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/get-proto\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/get-proto/-/get-proto-1.0.1.tgz\",\n      \"integrity\": \"sha512-sTSfBjoXBp89JvIKIefqw7U2CCebsc74kiY6awiGogKtoSGbgjYE/G/+l9sF3MWFPNc9IcoOC4ODfKHfxFmp0g==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"dunder-proto\": \"^1.0.1\",\n        \"es-object-atoms\": \"^1.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/gopd\": {\n      \"version\": \"1.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/gopd/-/gopd-1.2.0.tgz\",\n      \"integrity\": \"sha512-ZUKRh6/kUFoAiTAtTYPZJ3hw9wNxx+BIBOijnlG9PnrJsCcSjs1wyyD6vJpaYtgnzDrKYRSqf3OO6Rfa93xsRg==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/has-symbols\": {\n      \"version\": \"1.1.0\",\n      \"resolved\": \"https://registry.npmjs.org/has-symbols/-/has-symbols-1.1.0.tgz\",\n      \"integrity\": \"sha512-1cDNdwJ2Jaohmb3sg4OmKaMBwuC48sYni5HUw2DvsC8LjGTLK9h+eb1X6RyuOHe4hT0ULCW68iomhjUoKUqlPQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/hasown\": {\n      \"version\": \"2.0.4\",\n      \"resolved\": \"https://registry.npmjs.org/hasown/-/hasown-2.0.4.tgz\",\n      \"integrity\": \"sha512-T2UbfbBEF32wiepXIsMlTW9+dDYC6wMh/t/vYA4tuOMKqWz/n3vr1NFSxQiyP+zk2mXsoMA/i/7qV6LKut1t1A==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"function-bind\": \"^1.1.2\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/http-errors\": {\n      \"version\": \"2.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/http-errors/-/http-errors-2.0.1.tgz\",\n      \"integrity\": \"sha512-4FbRdAX+bSdmo4AUFuS0WNiPz8NgFt+r8ThgNWmlrjQjt1Q7ZR9+zTlce2859x4KSXrwIsaeTqDoKQmtP8pLmQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"depd\": \"~2.0.0\",\n        \"inherits\": \"~2.0.4\",\n        \"setprototypeof\": \"~1.2.0\",\n        \"statuses\": \"~2.0.2\",\n        \"toidentifier\": \"~1.0.1\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/iconv-lite\": {\n      \"version\": \"0.7.3\",\n      \"resolved\": \"https://registry.npmjs.org/iconv-lite/-/iconv-lite-0.7.3.tgz\",\n      \"integrity\": \"sha512-IKXpvIzjnC9XTAUbVBcMfGS0EPaIXtW6v+zr+RRp+hqULEpo0owZax6wyRwPOJbWbzjYspQwusTsfVr0ifh4uQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"safer-buffer\": \">= 2.1.2 < 3.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">=0.10.0\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/inherits\": {\n      \"version\": \"2.0.4\",\n      \"resolved\": \"https://registry.npmjs.org/inherits/-/inherits-2.0.4.tgz\",\n      \"integrity\": \"sha512-k/vGaX4/Yla3WzyMCvTQOXYeIHvqOKtnqBduzTHpzpQZzAskKMhZ2K+EnBiSM9zGSoIFeMpXKxa4dYeZIQqewQ==\",\n      \"license\": \"ISC\"\n    },\n    \"node_modules/ipaddr.js\": {\n      \"version\": \"1.9.1\",\n      \"resolved\": \"https://registry.npmjs.org/ipaddr.js/-/ipaddr.js-1.9.1.tgz\",\n      \"integrity\": \"sha512-0KI/607xoxSToH7GjN1FfSbLoU0+btTicjsQSWQlh/hZykN8KpmMf7uYwPW3R+akZ6R/w18ZlXSHBYXiYUPO3g==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.10\"\n      }\n    },\n    \"node_modules/is-promise\": {\n      \"version\": \"4.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/is-promise/-/is-promise-4.0.0.tgz\",\n      \"integrity\": \"sha512-hvpoI6korhJMnej285dSg6nu1+e6uxs7zG3BYAm5byqDsgJNWwxzM6z6iZiAgQR4TJ30JmBTOwqZUw3WlyH3AQ==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/math-intrinsics\": {\n      \"version\": \"1.1.0\",\n      \"resolved\": \"https://registry.npmjs.org/math-intrinsics/-/math-intrinsics-1.1.0.tgz\",\n      \"integrity\": \"sha512-/IXtbwEk5HTPyEwyKX6hGkYXxM9nbj64B+ilVJnC/R6B0pH5G4V3b0pVbL7DBj4tkhBAppbQUlf6F6Xl9LHu1g==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      }\n    },\n    \"node_modules/media-typer\": {\n      \"version\": \"1.1.1\",\n      \"resolved\": \"https://registry.npmjs.org/media-typer/-/media-typer-1.1.1.tgz\",\n      \"integrity\": \"sha512-yz3xRaG20c6/BOzvYoDaGtPmGscs7YivItZEEqe6GbwNfHuxu9YNmvnEkMzKldAGY4/80pRcQRZSEnhquk9XuQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/merge-descriptors\": {\n      \"version\": \"2.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/merge-descriptors/-/merge-descriptors-2.0.0.tgz\",\n      \"integrity\": \"sha512-Snk314V5ayFLhp3fkUREub6WtjBfPdCPY1Ln8/8munuLuiYhsABgBVWsozAG+MWMbVEvcdcpbi9R7ww22l9Q3g==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/sindresorhus\"\n      }\n    },\n    \"node_modules/mime-db\": {\n      \"version\": \"1.54.0\",\n      \"resolved\": \"https://registry.npmjs.org/mime-db/-/mime-db-1.54.0.tgz\",\n      \"integrity\": \"sha512-aU5EJuIN2WDemCcAp2vFBfp/m4EAhWJnUNSSw0ixs7/kXbd6Pg64EmwJkNdFhB8aWt1sH2CTXrLxo/iAGV3oPQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      }\n    },\n    \"node_modules/mime-types\": {\n      \"version\": \"3.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/mime-types/-/mime-types-3.0.2.tgz\",\n      \"integrity\": \"sha512-Lbgzdk0h4juoQ9fCKXW4by0UJqj+nOOrI9MJ1sSj4nI8aI2eo1qmvQEie4VD1glsS250n15LsWsYtCugiStS5A==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"mime-db\": \"^1.54.0\"\n      },\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/ms\": {\n      \"version\": \"2.1.3\",\n      \"resolved\": \"https://registry.npmjs.org/ms/-/ms-2.1.3.tgz\",\n      \"integrity\": \"sha512-6FlzubTLZG3J2a/NVCAleEhjzq5oxgHyaCU9yYXvcLsvoVaHJq/s5xXI6/XXP6tz7R9xAOtHnSO/tXtF3WRTlA==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/negotiator\": {\n      \"version\": \"1.1.0\",\n      \"resolved\": \"https://registry.npmjs.org/negotiator/-/negotiator-1.1.0.tgz\",\n      \"integrity\": \"sha512-NMPBRMJgiQHjbd8phG3Vebdx4kZ1H121rbl5IkMqeOsahptB9BKo/d7oJ3zTXqTgagn2bWlNSXkh0QUGM31RYg==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"content-type\": \"^2.1.0\"\n      },\n      \"engines\": {\n        \"node\": \">=18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/object-inspect\": {\n      \"version\": \"1.14.0\",\n      \"resolved\": \"https://registry.npmjs.org/object-inspect/-/object-inspect-1.14.0.tgz\",\n      \"integrity\": \"sha512-IVgHNlp/jwQX271+Xzoq9LZNTWXxZK+cEOrGBOBxXNbn7fapnZ+Ts6TVMgNOuAezwG2wdtnMX97tTPK6VEnuOQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/on-finished\": {\n      \"version\": \"2.4.2\",\n      \"resolved\": \"https://registry.npmjs.org/on-finished/-/on-finished-2.4.2.tgz\",\n      \"integrity\": \"sha512-ATWUv387i+nLD49EiDoOft5scf32Vsdz3ktrQJG9bi7jRFmaXTssvyvj1EmeKVVgvesbqUtvQQvaS2TpTukAZQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"ee-first\": \"1.1.1\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/once\": {\n      \"version\": \"1.4.0\",\n      \"resolved\": \"https://registry.npmjs.org/once/-/once-1.4.0.tgz\",\n      \"integrity\": \"sha512-lNaJgI+2Q5URQBkccEKHTQOPaXdUxnZZElQTZY0MFUAuaEqe1E+Nyvgdz/aIyNi6Z9MzO5dv1H8n58/GELp3+w==\",\n      \"license\": \"ISC\",\n      \"dependencies\": {\n        \"wrappy\": \"1\"\n      }\n    },\n    \"node_modules/parseurl\": {\n      \"version\": \"1.3.3\",\n      \"resolved\": \"https://registry.npmjs.org/parseurl/-/parseurl-1.3.3.tgz\",\n      \"integrity\": \"sha512-CiyeOxFT/JZyN5m0z9PfXw4SCBJ6Sygz1Dpl0wqjlhDEGGBP1GnsUVEL0p63hoG1fcj3fHynXi9NYO4nWOL+qQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/path-to-regexp\": {\n      \"version\": \"8.4.2\",\n      \"resolved\": \"https://registry.npmjs.org/path-to-regexp/-/path-to-regexp-8.4.2.tgz\",\n      \"integrity\": \"sha512-qRcuIdP69NPm4qbACK+aDogI5CBDMi1jKe0ry5rSQJz8JVLsC7jV8XpiJjGRLLol3N+R5ihGYcrPLTno6pAdBA==\",\n      \"license\": \"MIT\",\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/pg\": {\n      \"version\": \"8.23.1\",\n      \"resolved\": \"https://registry.npmjs.org/pg/-/pg-8.23.1.tgz\",\n      \"integrity\": \"sha512-aL96AHANtWjPLDOLqnhx+ngp9+UK7ETEU8VJrDCGvsSSi/mGLcWYsS6Herg7lmaBJe4uwrfqsa7gTEFaSizDoQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"pg-connection-string\": \"^2.14.1\",\n        \"pg-pool\": \"^3.14.0\",\n        \"pg-protocol\": \"^1.16.1\",\n        \"pg-types\": \"2.2.0\",\n        \"pgpass\": \"1.0.5\"\n      },\n      \"engines\": {\n        \"node\": \">= 16.0.0\"\n      },\n      \"optionalDependencies\": {\n        \"pg-cloudflare\": \"^1.4.1\"\n      },\n      \"peerDependencies\": {\n        \"pg-native\": \">=3.0.1\"\n      },\n      \"peerDependenciesMeta\": {\n        \"pg-native\": {\n          \"optional\": true\n        }\n      }\n    },\n    \"node_modules/pg-cloudflare\": {\n      \"version\": \"1.4.1\",\n      \"resolved\": \"https://registry.npmjs.org/pg-cloudflare/-/pg-cloudflare-1.4.1.tgz\",\n      \"integrity\": \"sha512-6PQbsFWZcp9EmJEwy5cGQ2La+AMWpP46lgbb8X+U/XsHIUweYDNCpeuKck5RxL2MdVFi7krbbEi5nX4Zh7JhrQ==\",\n      \"license\": \"MIT\",\n      \"optional\": true\n    },\n    \"node_modules/pg-connection-string\": {\n      \"version\": \"2.14.1\",\n      \"resolved\": \"https://registry.npmjs.org/pg-connection-string/-/pg-connection-string-2.14.1.tgz\",\n      \"integrity\": \"sha512-qR3kGNPBLpCNtz0evbKA0Y/MRFXwSSdT+pTJvYp/bXTcReZbvX1kzF0IyTc1QnxqF7AZbOeBhNL8R5mYQZV/MA==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/pg-int8\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/pg-int8/-/pg-int8-1.0.1.tgz\",\n      \"integrity\": \"sha512-WCtabS6t3c8SkpDBUlb1kjOs7l66xsGdKpIPZsg4wR+B3+u9UAum2odSsF9tnvxg80h4ZxLWMy4pRjOsFIqQpw==\",\n      \"license\": \"ISC\",\n      \"engines\": {\n        \"node\": \">=4.0.0\"\n      }\n    },\n    \"node_modules/pg-pool\": {\n      \"version\": \"3.14.0\",\n      \"resolved\": \"https://registry.npmjs.org/pg-pool/-/pg-pool-3.14.0.tgz\",\n      \"integrity\": \"sha512-gKtPkFdQPU3DksooVLi9LsjZxrsBUZIpa+7aVx+LV5pNh0KzP4Zleud2po+ConrxbuXGBJ6Hfer6hdgpIBpBaw==\",\n      \"license\": \"MIT\",\n      \"peerDependencies\": {\n        \"pg\": \">=8.0\"\n      }\n    },\n    \"node_modules/pg-protocol\": {\n      \"version\": \"1.16.1\",\n      \"resolved\": \"https://registry.npmjs.org/pg-protocol/-/pg-protocol-1.16.1.tgz\",\n      \"integrity\": \"sha512-p9VOFMiHB/ZbJATetbg+99PxssTVSQRnyuPSQ67mN1+1KBOjZaZ83ZQzltnxPhJwSsC3nwVjJ10DVJlerbFzLg==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/pg-types\": {\n      \"version\": \"2.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/pg-types/-/pg-types-2.2.0.tgz\",\n      \"integrity\": \"sha512-qTAAlrEsl8s4OiEQY69wDvcMIdQN6wdz5ojQiOy6YRMuynxenON0O5oCpJI6lshc6scgAY8qvJ2On/p+CXY0GA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"pg-int8\": \"1.0.1\",\n        \"postgres-array\": \"~2.0.0\",\n        \"postgres-bytea\": \"~1.0.0\",\n        \"postgres-date\": \"~1.0.4\",\n        \"postgres-interval\": \"^1.1.0\"\n      },\n      \"engines\": {\n        \"node\": \">=4\"\n      }\n    },\n    \"node_modules/pgpass\": {\n      \"version\": \"1.0.5\",\n      \"resolved\": \"https://registry.npmjs.org/pgpass/-/pgpass-1.0.5.tgz\",\n      \"integrity\": \"sha512-FdW9r/jQZhSeohs1Z3sI1yxFQNFvMcnmfuj4WBMUTxOrAyLMaTcE1aAMBiTlbMNaXvBCQuVi0R7hd8udDSP7ug==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"split2\": \"^4.1.0\"\n      }\n    },\n    \"node_modules/postgres-array\": {\n      \"version\": \"2.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/postgres-array/-/postgres-array-2.0.0.tgz\",\n      \"integrity\": \"sha512-VpZrUqU5A69eQyW2c5CA1jtLecCsN2U/bD6VilrFDWq5+5UIEVO7nazS3TEcHf1zuPYO/sqGvUvW62g86RXZuA==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=4\"\n      }\n    },\n    \"node_modules/postgres-bytea\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/postgres-bytea/-/postgres-bytea-1.0.1.tgz\",\n      \"integrity\": \"sha512-5+5HqXnsZPE65IJZSMkZtURARZelel2oXUEO8rH83VS/hxH5vv1uHquPg5wZs8yMAfdv971IU+kcPUczi7NVBQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=0.10.0\"\n      }\n    },\n    \"node_modules/postgres-date\": {\n      \"version\": \"1.0.7\",\n      \"resolved\": \"https://registry.npmjs.org/postgres-date/-/postgres-date-1.0.7.tgz\",\n      \"integrity\": \"sha512-suDmjLVQg78nMK2UZ454hAG+OAW+HQPZ6n++TNDUX+L0+uUlLywnoxJKDou51Zm+zTCjrCl0Nq6J9C5hP9vK/Q==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=0.10.0\"\n      }\n    },\n    \"node_modules/postgres-interval\": {\n      \"version\": \"1.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/postgres-interval/-/postgres-interval-1.2.0.tgz\",\n      \"integrity\": \"sha512-9ZhXKM/rw350N1ovuWHbGxnGh/SNJ4cnxHiM0rxE4VN41wsg8P8zWn9hv/buK00RP4WvlOyr/RBDiptyxVbkZQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"xtend\": \"^4.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">=0.10.0\"\n      }\n    },\n    \"node_modules/proxy-addr\": {\n      \"version\": \"2.0.8\",\n      \"resolved\": \"https://registry.npmjs.org/proxy-addr/-/proxy-addr-2.0.8.tgz\",\n      \"integrity\": \"sha512-5nnx0yGyVUcY6t9RnWcARWtwT9F1D8O9rt08htPvnd49W1IgZtmLkhu9WfMzQj1cFxjHIO6connUNVW5k7AVyQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"forwarded\": \"0.2.0\",\n        \"ipaddr.js\": \"1.9.1\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.10\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/qs\": {\n      \"version\": \"6.17.2\",\n      \"resolved\": \"https://registry.npmjs.org/qs/-/qs-6.17.2.tgz\",\n      \"integrity\": \"sha512-bvpC1/FAyCs9N4zOou5SfKHfyzEnDadNuspMmBKFU7enxU6Mx2DMtDhXavBs2G3SC1SpyDhJkOk5InIIMMEksw==\",\n      \"license\": \"BSD-3-Clause\",\n      \"dependencies\": {\n        \"es-define-property\": \"^1.0.1\",\n        \"side-channel\": \"^1.1.1\"\n      },\n      \"engines\": {\n        \"node\": \">=0.6\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/range-parser\": {\n      \"version\": \"1.3.0\",\n      \"resolved\": \"https://registry.npmjs.org/range-parser/-/range-parser-1.3.0.tgz\",\n      \"integrity\": \"sha512-hek2mFQpPuI4E1BBKrSto+BU3e3x4xuarsbiwr3+lf7p44juvFMV0XFWQAP3xUyqXA4RrXLIoaSUGbSt056ZMw==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.6\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/raw-body\": {\n      \"version\": \"3.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/raw-body/-/raw-body-3.0.2.tgz\",\n      \"integrity\": \"sha512-K5zQjDllxWkf7Z5xJdV0/B0WTNqx6vxG70zJE4N0kBs4LovmEYWJzQGxC9bS9RAKu3bgM40lrd5zoLJ12MQ5BA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"bytes\": \"~3.1.2\",\n        \"http-errors\": \"~2.0.1\",\n        \"iconv-lite\": \"~0.7.0\",\n        \"unpipe\": \"~1.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.10\"\n      }\n    },\n    \"node_modules/router\": {\n      \"version\": \"2.3.0\",\n      \"resolved\": \"https://registry.npmjs.org/router/-/router-2.3.0.tgz\",\n      \"integrity\": \"sha512-bpowRfGjEPe8t9R6fJIzhwmyCGAXwKvxBUsgJm+bJukwdcWmUXbMo7p22w7aYmQBPQTUMNqMV39YX0kMou3z8w==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"debug\": \"^4.4.0\",\n        \"depd\": \"^2.0.0\",\n        \"is-promise\": \"^4.0.0\",\n        \"parseurl\": \"^1.3.3\",\n        \"path-to-regexp\": \"^8.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/safer-buffer\": {\n      \"version\": \"2.1.2\",\n      \"resolved\": \"https://registry.npmjs.org/safer-buffer/-/safer-buffer-2.1.2.tgz\",\n      \"integrity\": \"sha512-YZo3K82SD7Riyi0E1EQPojLz7kpepnSQI9IyPbHHg1XXXevb5dJI7tpyN2ADxGcQbHG7vcyRHk0cbwqcQriUtg==\",\n      \"license\": \"MIT\"\n    },\n    \"node_modules/send\": {\n      \"version\": \"1.2.1\",\n      \"resolved\": \"https://registry.npmjs.org/send/-/send-1.2.1.tgz\",\n      \"integrity\": \"sha512-1gnZf7DFcoIcajTjTwjwuDjzuz4PPcY2StKPlsGAQ1+YH20IRVrBaXSWmdjowTJ6u8Rc01PoYOGHXfP1mYcZNQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"debug\": \"^4.4.3\",\n        \"encodeurl\": \"^2.0.0\",\n        \"escape-html\": \"^1.0.3\",\n        \"etag\": \"^1.8.1\",\n        \"fresh\": \"^2.0.0\",\n        \"http-errors\": \"^2.0.1\",\n        \"mime-types\": \"^3.0.2\",\n        \"ms\": \"^2.1.3\",\n        \"on-finished\": \"^2.4.1\",\n        \"range-parser\": \"^1.2.1\",\n        \"statuses\": \"^2.0.2\"\n      },\n      \"engines\": {\n        \"node\": \">= 18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/serve-static\": {\n      \"version\": \"2.2.1\",\n      \"resolved\": \"https://registry.npmjs.org/serve-static/-/serve-static-2.2.1.tgz\",\n      \"integrity\": \"sha512-xRXBn0pPqQTVQiC8wyQrKs2MOlX24zQ0POGaj0kultvoOCstBQM5yvOhAVSUwOMjQtTvsPWoNCHfPGwaaQJhTw==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"encodeurl\": \"^2.0.0\",\n        \"escape-html\": \"^1.0.3\",\n        \"parseurl\": \"^1.3.3\",\n        \"send\": \"^1.2.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/setprototypeof\": {\n      \"version\": \"1.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/setprototypeof/-/setprototypeof-1.2.0.tgz\",\n      \"integrity\": \"sha512-E5LDX7Wrp85Kil5bhZv46j8jOeboKq5JMmYM3gVGdGH8xFpPWXUMsNrlODCrkoxMEeNi/XZIwuRvY4XNwYMJpw==\",\n      \"license\": \"ISC\"\n    },\n    \"node_modules/side-channel\": {\n      \"version\": \"1.1.1\",\n      \"resolved\": \"https://registry.npmjs.org/side-channel/-/side-channel-1.1.1.tgz\",\n      \"integrity\": \"sha512-6x6dK6zJdpTzF4sQeNYxwtvBzf6Eg4GtlesS94HOvTudUeyK2WXAaIfmDgsyslYrRBeFIlsi54AYsFGUuhmvrQ==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"es-errors\": \"^1.3.0\",\n        \"object-inspect\": \"^1.13.4\",\n        \"side-channel-list\": \"^1.0.1\",\n        \"side-channel-map\": \"^1.0.1\",\n        \"side-channel-weakmap\": \"^1.0.2\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/side-channel-list\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/side-channel-list/-/side-channel-list-1.0.1.tgz\",\n      \"integrity\": \"sha512-mjn/0bi/oUURjc5Xl7IaWi/OJJJumuoJFQJfDDyO46+hBWsfaVM65TBHq2eoZBhzl9EchxOijpkbRC8SVBQU0w==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"es-errors\": \"^1.3.0\",\n        \"object-inspect\": \"^1.13.4\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/side-channel-map\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/side-channel-map/-/side-channel-map-1.0.1.tgz\",\n      \"integrity\": \"sha512-VCjCNfgMsby3tTdo02nbjtM/ewra6jPHmpThenkTYh8pG9ucZ/1P8So4u4FGBek/BjpOVsDCMoLA/iuBKIFXRA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"call-bound\": \"^1.0.2\",\n        \"es-errors\": \"^1.3.0\",\n        \"get-intrinsic\": \"^1.2.5\",\n        \"object-inspect\": \"^1.13.3\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/side-channel-weakmap\": {\n      \"version\": \"1.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/side-channel-weakmap/-/side-channel-weakmap-1.0.2.tgz\",\n      \"integrity\": \"sha512-WPS/HvHQTYnHisLo9McqBHOJk2FkHO/tlpvldyrnem4aeQp4hai3gythswg6p01oSoTl58rcpiFAjF2br2Ak2A==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"call-bound\": \"^1.0.2\",\n        \"es-errors\": \"^1.3.0\",\n        \"get-intrinsic\": \"^1.2.5\",\n        \"object-inspect\": \"^1.13.3\",\n        \"side-channel-map\": \"^1.0.1\"\n      },\n      \"engines\": {\n        \"node\": \">= 0.4\"\n      },\n      \"funding\": {\n        \"url\": \"https://github.com/sponsors/ljharb\"\n      }\n    },\n    \"node_modules/split2\": {\n      \"version\": \"4.2.0\",\n      \"resolved\": \"https://registry.npmjs.org/split2/-/split2-4.2.0.tgz\",\n      \"integrity\": \"sha512-UcjcJOWknrNkF6PLX83qcHM6KHgVKNkV62Y8a5uYDVv9ydGQVwAHMKqHdJje1VTWpljG0WYpCDhrCdAOYH4TWg==\",\n      \"license\": \"ISC\",\n      \"engines\": {\n        \"node\": \">= 10.x\"\n      }\n    },\n    \"node_modules/statuses\": {\n      \"version\": \"2.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/statuses/-/statuses-2.0.2.tgz\",\n      \"integrity\": \"sha512-DvEy55V3DB7uknRo+4iOGT5fP1slR8wQohVdknigZPMpMstaKJQWhwiYBACJE3Ul2pTnATihhBYnRhZQHGBiRw==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/toidentifier\": {\n      \"version\": \"1.0.1\",\n      \"resolved\": \"https://registry.npmjs.org/toidentifier/-/toidentifier-1.0.1.tgz\",\n      \"integrity\": \"sha512-o5sSPKEkg/DIQNmH43V0/uerLrpzVedkUh8tGNvaeXpfpuwjKenlSox/2O/BTlZUtEe+JG7s5YhEz608PlAHRA==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=0.6\"\n      }\n    },\n    \"node_modules/type-is\": {\n      \"version\": \"2.1.0\",\n      \"resolved\": \"https://registry.npmjs.org/type-is/-/type-is-2.1.0.tgz\",\n      \"integrity\": \"sha512-faYHw0anBbc/kWF3zFTEnxSFOAGUX9GFbOBthvDdLsIlEoWOFOtS0zgCiQYwIskL9iGXZL3kAXD8OoZ4GmMATA==\",\n      \"license\": \"MIT\",\n      \"dependencies\": {\n        \"content-type\": \"^2.0.0\",\n        \"media-typer\": \"^1.1.0\",\n        \"mime-types\": \"^3.0.0\"\n      },\n      \"engines\": {\n        \"node\": \">= 18\"\n      },\n      \"funding\": {\n        \"type\": \"opencollective\",\n        \"url\": \"https://opencollective.com/express\"\n      }\n    },\n    \"node_modules/unpipe\": {\n      \"version\": \"1.0.0\",\n      \"resolved\": \"https://registry.npmjs.org/unpipe/-/unpipe-1.0.0.tgz\",\n      \"integrity\": \"sha512-pjy2bYhSsufwWlKwPc+l3cN7+wuJlK6uz0YdJEOlQDbl6jo/YlPi4mb8agUkVC8BF7V8NuzeyPNqRksA3hztKQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/vary\": {\n      \"version\": \"1.1.2\",\n      \"resolved\": \"https://registry.npmjs.org/vary/-/vary-1.1.2.tgz\",\n      \"integrity\": \"sha512-BNGbWLfd0eUPabhkXUVm0j8uuvREyTh5ovRa/dyow/BqAbZJyC+5fU+IzQOzmAKzYqYRAISoRhdQr3eIZ/PXqg==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">= 0.8\"\n      }\n    },\n    \"node_modules/wrappy\": {\n      \"version\": \"1.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/wrappy/-/wrappy-1.0.2.tgz\",\n      \"integrity\": \"sha512-l4Sp/DRseor9wL6EvV2+TuQn63dMkPjZ/sp9XkghTEbV9KlPS1xUsZ3u7/IQO4wxtcFB4bgpQPRcR3QCvezPcQ==\",\n      \"license\": \"ISC\"\n    },\n    \"node_modules/xtend\": {\n      \"version\": \"4.0.2\",\n      \"resolved\": \"https://registry.npmjs.org/xtend/-/xtend-4.0.2.tgz\",\n      \"integrity\": \"sha512-LKYU1iAXJXUgAXn9URjiu+MWhyUXHsvfp7mcuYm9dSUKK0/CjtrUwFAxD82/mCWbtLsGjFIad0wIsod4zrTAEQ==\",\n      \"license\": \"MIT\",\n      \"engines\": {\n        \"node\": \">=0.4\"\n      }\n    }\n  }\n}\n";

const __vite_glob_0_12 = "{\n  \"name\": \"read-replicas-node\",\n  \"version\": \"1.0.0\",\n  \"private\": true,\n  \"description\": \"Read replicas with Express: writes to the primary, reads to the replica (Node.js)\",\n  \"type\": \"module\",\n  \"engines\": {\n    \"node\": \">=22\"\n  },\n  \"scripts\": {\n    \"start\": \"node src/server.js\"\n  },\n  \"dependencies\": {\n    \"express\": \"^5.1.0\",\n    \"pg\": \"^8.16.0\"\n  }\n}\n";

const __vite_glob_0_13 = "// Settings come from the environment. The defaults match docker-compose.yml on localhost.\nexport const config = {\n  port: Number(process.env.PORT ?? 3000),\n  primaryUrl: process.env.PRIMARY_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:15432/orders',\n  replicaUrl: process.env.REPLICA_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:15433/orders',\n  poolSize: Number(process.env.POOL_SIZE ?? 10),\n};\n";

const __vite_glob_0_14 = "import pg from 'pg';\nimport { config } from './config.js';\n\n// One pool per database. Each pool keeps its own connections, so the primary and the replica\n// are configured separately. The code that imports a pool decides where its queries run.\nexport const primary = createPool(config.primaryUrl, 'primary');\nexport const replica = createPool(config.replicaUrl, 'replica');\n\nfunction createPool(connectionString, name) {\n  const pool = new pg.Pool({ connectionString, max: config.poolSize });\n  // An idle client can fail (for example, after a failover). Without this listener Node\n  // would treat the error as unhandled and exit.\n  pool.on('error', (err) => console.error(`${name} pool: idle client error`, err.message));\n  return pool;\n}\n\nexport async function closePools() {\n  await Promise.all([primary.end(), replica.end()]);\n}\n";

const __vite_glob_0_15 = "import { randomUUID } from 'node:crypto';\nimport { primary, replica } from './db.js';\n\n// Each function names the pool it uses. Writes always use the primary.\n// Reads use the replica unless a caller explicitly asks for the primary.\n\nconst COLUMNS = 'id, customer_id, status, total_cents, created_at';\n\nfunction toOrder(row) {\n  return {\n    id: row.id,\n    customerId: row.customer_id,\n    status: row.status,\n    totalCents: Number(row.total_cents), // BIGINT comes back from pg as a string\n    createdAt: new Date(row.created_at).toISOString(),\n  };\n}\n\nexport async function createOrder({ customerId, totalCents }) {\n  const { rows } = await primary.query(\n    `INSERT INTO orders (id, customer_id, status, total_cents, created_at)\n     VALUES ($1, $2, 'PLACED', $3, now())\n     RETURNING ${COLUMNS}`,\n    [randomUUID(), customerId, totalCents],\n  );\n  return toOrder(rows[0]);\n}\n\nexport async function getOrder(id, { strong = false } = {}) {\n  const pool = strong ? primary : replica;\n  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM orders WHERE id = $1`, [id]);\n  return rows[0] ? toOrder(rows[0]) : null;\n}\n\nexport async function listOrders(customerId, limit) {\n  const { rows } = await replica.query(\n    `SELECT ${COLUMNS} FROM orders\n     WHERE customer_id = $1\n     ORDER BY created_at DESC\n     LIMIT $2`,\n    [customerId, limit],\n  );\n  return rows.map(toOrder);\n}\n\n// Seconds since the replica last replayed a commit, or -1 if it has not replayed one yet.\n// Caveat: on an idle primary this grows even when the replica is caught up.\nexport async function replicationLagSeconds() {\n  const { rows } = await replica.query(\n    `SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1) AS lag_seconds`,\n  );\n  return Number(rows[0].lag_seconds); // EXTRACT returns numeric, which pg sends as a string\n}\n";

const __vite_glob_0_16 = "import express from 'express';\nimport { config } from './config.js';\nimport { closePools } from './db.js';\nimport { createOrder, getOrder, listOrders, replicationLagSeconds } from './orders.js';\n\nconst UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;\n\nconst app = express();\napp.use(express.json());\n\n// Writes always go to the primary.\napp.post('/orders', async (req, res) => {\n  const { customerId, totalCents } = req.body ?? {};\n  if (typeof customerId !== 'string' || customerId.trim() === '' || !Number.isInteger(totalCents) || totalCents < 0) {\n    return res.status(400).json({ error: 'customerId (string) and totalCents (integer >= 0) are required' });\n  }\n  const order = await createOrder({ customerId, totalCents });\n  res.status(201).location(`/orders/${order.id}`).json(order);\n});\n\n// Reads go to the replica by default. \"X-Consistency: strong\" reads from the primary.\napp.get('/orders/:id', async (req, res) => {\n  if (!UUID.test(req.params.id)) {\n    return res.status(400).json({ error: 'id must be a UUID' });\n  }\n  const strong = req.get('X-Consistency') === 'strong';\n  const servedBy = strong ? 'primary' : 'replica';\n  const order = await getOrder(req.params.id, { strong });\n  res.set('X-Served-By', servedBy);\n  if (!order) {\n    return res.status(404).json({ error: 'not found' });\n  }\n  res.json(order);\n});\n\napp.get('/orders', async (req, res) => {\n  const customerId = req.query.customerId;\n  if (typeof customerId !== 'string' || customerId === '') {\n    return res.status(400).json({ error: 'customerId query parameter is required' });\n  }\n  const limit = Math.min(Math.max(Number(req.query.limit ?? 20) || 20, 1), 100);\n  res.set('X-Served-By', 'replica');\n  res.json(await listOrders(customerId, limit));\n});\n\napp.get('/replication/lag', async (req, res) => {\n  res.json({ replicaLagSeconds: await replicationLagSeconds() });\n});\n\n// Express 5 passes rejected promises from async handlers here.\napp.use((err, req, res, next) => {\n  console.error(err);\n  res.status(500).json({ error: 'internal error' });\n});\n\nconst server = app.listen(config.port, () => {\n  console.log(`read-replicas listening on http://localhost:${config.port}`);\n});\n\n// Stop accepting requests, then close the pools so the process can exit.\nfor (const signal of ['SIGINT', 'SIGTERM']) {\n  process.on(signal, () => {\n    server.close(() => closePools().finally(() => process.exit(0)));\n  });\n}\n";

const __vite_glob_0_17 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n  <modelVersion>4.0.0</modelVersion>\n\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.5.16</version>\n    <relativePath/>\n  </parent>\n\n  <groupId>com.example</groupId>\n  <artifactId>read-replicas</artifactId>\n  <version>0.0.1-SNAPSHOT</version>\n  <name>read-replicas</name>\n  <description>Read replicas with Spring Boot WebFlux and R2DBC: writes to the primary, reads to the replica</description>\n\n  <properties>\n    <java.version>21</java.version>\n  </properties>\n\n  <dependencies>\n    <!-- Non-blocking HTTP server (Netty). -->\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-webflux</artifactId>\n    </dependency>\n\n    <!-- DatabaseClient and the R2DBC API. Auto-configuration is excluded in the application class,\n         because this example builds one connection pool per database itself. -->\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-data-r2dbc</artifactId>\n    </dependency>\n\n    <!-- The R2DBC driver for PostgreSQL, and a connection pool for each database. -->\n    <dependency>\n      <groupId>org.postgresql</groupId>\n      <artifactId>r2dbc-postgresql</artifactId>\n      <scope>runtime</scope>\n    </dependency>\n    <dependency>\n      <groupId>io.r2dbc</groupId>\n      <artifactId>r2dbc-pool</artifactId>\n    </dependency>\n\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-test</artifactId>\n      <scope>test</scope>\n    </dependency>\n  </dependencies>\n\n  <build>\n    <plugins>\n      <plugin>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-maven-plugin</artifactId>\n      </plugin>\n    </plugins>\n  </build>\n</project>\n";

const __vite_glob_0_18 = "package com.example.replicas;\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\nimport org.springframework.boot.autoconfigure.data.r2dbc.R2dbcDataAutoConfiguration;\nimport org.springframework.boot.autoconfigure.r2dbc.R2dbcAutoConfiguration;\nimport org.springframework.boot.context.properties.ConfigurationPropertiesScan;\n\n// Auto-configuration expects one ConnectionFactory. This app has two (primary and replica),\n// so DatabaseConfig creates both and the defaults are turned off.\n@SpringBootApplication(exclude = {R2dbcAutoConfiguration.class, R2dbcDataAutoConfiguration.class})\n@ConfigurationPropertiesScan\npublic class ReadReplicasApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(ReadReplicasApplication.class, args);\n    }\n}\n";

const __vite_glob_0_19 = "package com.example.replicas.config;\n\nimport io.r2dbc.pool.ConnectionPool;\nimport io.r2dbc.pool.ConnectionPoolConfiguration;\nimport io.r2dbc.spi.ConnectionFactories;\nimport org.springframework.beans.factory.annotation.Qualifier;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.r2dbc.core.DatabaseClient;\n\n// Two pools, one per database. Each DatabaseClient is bound to exactly one of them, so the\n// code that uses a client decides where its queries run. Nothing routes a query by guessing.\n@Configuration\npublic class DatabaseConfig {\n\n    @Bean(name = \"primaryPool\", destroyMethod = \"dispose\")\n    ConnectionPool primaryPool(DatabaseProperties props) {\n        return pool(props.primaryUrl(), props.poolSize());\n    }\n\n    @Bean(name = \"replicaPool\", destroyMethod = \"dispose\")\n    ConnectionPool replicaPool(DatabaseProperties props) {\n        return pool(props.replicaUrl(), props.poolSize());\n    }\n\n    @Bean(name = \"primaryClient\")\n    DatabaseClient primaryClient(@Qualifier(\"primaryPool\") ConnectionPool pool) {\n        return DatabaseClient.create(pool);\n    }\n\n    @Bean(name = \"replicaClient\")\n    DatabaseClient replicaClient(@Qualifier(\"replicaPool\") ConnectionPool pool) {\n        return DatabaseClient.create(pool);\n    }\n\n    private static ConnectionPool pool(String url, int size) {\n        var factory = ConnectionFactories.get(url);\n        return new ConnectionPool(ConnectionPoolConfiguration.builder(factory)\n                .maxSize(size)\n                .build());\n    }\n}\n";

const __vite_glob_0_20 = "package com.example.replicas.config;\n\nimport org.springframework.boot.context.properties.ConfigurationProperties;\n\n@ConfigurationProperties(prefix = \"app.database\")\npublic record DatabaseProperties(String primaryUrl, String replicaUrl, int poolSize) {\n}\n";

const __vite_glob_0_21 = "package com.example.replicas.model;\n\npublic record CreateOrderRequest(String customerId, long totalCents) {\n}\n";

const __vite_glob_0_22 = "package com.example.replicas.model;\n\nimport io.r2dbc.spi.Readable;\n\nimport java.time.OffsetDateTime;\nimport java.util.UUID;\n\npublic record Order(\n        UUID id,\n        String customerId,\n        String status,\n        long totalCents,\n        OffsetDateTime createdAt) {\n\n    // Maps one row from any SELECT or RETURNING clause that lists these five columns.\n    public static Order fromRow(Readable row) {\n        return new Order(\n                row.get(\"id\", UUID.class),\n                row.get(\"customer_id\", String.class),\n                row.get(\"status\", String.class),\n                row.get(\"total_cents\", Long.class),\n                row.get(\"created_at\", OffsetDateTime.class));\n    }\n}\n";

const __vite_glob_0_23 = "package com.example.replicas.store;\n\nimport com.example.replicas.model.Order;\nimport org.springframework.beans.factory.annotation.Qualifier;\nimport org.springframework.r2dbc.core.DatabaseClient;\nimport org.springframework.stereotype.Repository;\nimport reactor.core.publisher.Mono;\n\nimport java.util.UUID;\n\n// Every query here runs on the primary. Writes must go here, and so must reads that\n// need the newest data (see OrderController, X-Consistency: strong).\n@Repository\npublic class PrimaryOrderStore {\n\n    private final DatabaseClient db;\n\n    public PrimaryOrderStore(@Qualifier(\"primaryClient\") DatabaseClient db) {\n        this.db = db;\n    }\n\n    public Mono<Order> create(String customerId, long totalCents) {\n        return db.sql(\"\"\"\n                        INSERT INTO orders (id, customer_id, status, total_cents, created_at)\n                        VALUES ($1, $2, 'PLACED', $3, now())\n                        RETURNING id, customer_id, status, total_cents, created_at\n                        \"\"\")\n                .bind(0, UUID.randomUUID())\n                .bind(1, customerId)\n                .bind(2, totalCents)\n                .map(Order::fromRow)\n                .one();\n    }\n\n    public Mono<Order> get(UUID id) {\n        return db.sql(\"\"\"\n                        SELECT id, customer_id, status, total_cents, created_at\n                        FROM orders WHERE id = $1\n                        \"\"\")\n                .bind(0, id)\n                .map(Order::fromRow)\n                .one();\n    }\n}\n";

const __vite_glob_0_24 = "package com.example.replicas.store;\n\nimport com.example.replicas.model.Order;\nimport org.springframework.beans.factory.annotation.Qualifier;\nimport org.springframework.r2dbc.core.DatabaseClient;\nimport org.springframework.stereotype.Repository;\nimport reactor.core.publisher.Flux;\nimport reactor.core.publisher.Mono;\n\nimport java.math.BigDecimal;\nimport java.util.UUID;\n\n// Every query here runs on the replica. It is a standby, so it cannot accept writes, and it\n// can be a few seconds behind the primary. Use it for reads that can tolerate that.\n@Repository\npublic class ReplicaOrderStore {\n\n    private final DatabaseClient db;\n\n    public ReplicaOrderStore(@Qualifier(\"replicaClient\") DatabaseClient db) {\n        this.db = db;\n    }\n\n    public Mono<Order> get(UUID id) {\n        return db.sql(\"\"\"\n                        SELECT id, customer_id, status, total_cents, created_at\n                        FROM orders WHERE id = $1\n                        \"\"\")\n                .bind(0, id)\n                .map(Order::fromRow)\n                .one();\n    }\n\n    public Flux<Order> listByCustomer(String customerId, int limit) {\n        return db.sql(\"\"\"\n                        SELECT id, customer_id, status, total_cents, created_at\n                        FROM orders WHERE customer_id = $1\n                        ORDER BY created_at DESC LIMIT $2\n                        \"\"\")\n                .bind(0, customerId)\n                .bind(1, limit)\n                .map(Order::fromRow)\n                .all();\n    }\n\n    // Seconds since the replica last replayed a commit from the primary, or -1 if it has not\n    // replayed one yet. Caveat: on an idle primary this value grows even when the replica is\n    // fully caught up, because no new commits arrive. See the article for a better signal.\n    public Mono<Double> replicationLagSeconds() {\n        return db.sql(\"\"\"\n                        SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1) AS lag_seconds\n                        \"\"\")\n                .map(row -> row.get(\"lag_seconds\", BigDecimal.class).doubleValue())\n                .one();\n    }\n}\n";

const __vite_glob_0_25 = "package com.example.replicas.web;\n\nimport com.example.replicas.model.CreateOrderRequest;\nimport com.example.replicas.model.Order;\nimport com.example.replicas.store.PrimaryOrderStore;\nimport com.example.replicas.store.ReplicaOrderStore;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.MediaType;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.PathVariable;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RequestBody;\nimport org.springframework.web.bind.annotation.RequestHeader;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RequestParam;\nimport org.springframework.web.bind.annotation.RestController;\nimport org.springframework.web.server.ResponseStatusException;\nimport reactor.core.publisher.Flux;\nimport reactor.core.publisher.Mono;\n\nimport java.net.URI;\nimport java.util.UUID;\n\n@RestController\n@RequestMapping(\"/orders\")\npublic class OrderController {\n\n    private final PrimaryOrderStore primary;\n    private final ReplicaOrderStore replica;\n\n    public OrderController(PrimaryOrderStore primary, ReplicaOrderStore replica) {\n        this.primary = primary;\n        this.replica = replica;\n    }\n\n    // Writes always go to the primary.\n    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)\n    public Mono<ResponseEntity<Order>> create(@RequestBody Mono<CreateOrderRequest> body) {\n        return body\n                .switchIfEmpty(Mono.error(badRequest(\"request body is required\")))\n                .flatMap(req -> {\n                    if (req.customerId() == null || req.customerId().isBlank() || req.totalCents() < 0) {\n                        return Mono.error(badRequest(\"customerId is required and totalCents must be >= 0\"));\n                    }\n                    return primary.create(req.customerId(), req.totalCents());\n                })\n                .map(order -> ResponseEntity\n                        .created(URI.create(\"/orders/\" + order.id()))\n                        .body(order));\n    }\n\n    // Reads go to the replica by default. Send \"X-Consistency: strong\" to read from the primary,\n    // for example right after a write, when the replica may not have the new row yet.\n    @GetMapping(\"/{id}\")\n    public Mono<ResponseEntity<Order>> get(\n            @PathVariable UUID id,\n            @RequestHeader(name = \"X-Consistency\", defaultValue = \"eventual\") String consistency) {\n\n        boolean strong = \"strong\".equalsIgnoreCase(consistency);\n        Mono<Order> lookup = strong ? primary.get(id) : replica.get(id);\n        String servedBy = strong ? \"primary\" : \"replica\";\n\n        return lookup\n                .map(order -> ResponseEntity.ok().header(\"X-Served-By\", servedBy).body(order))\n                .defaultIfEmpty(ResponseEntity.notFound().header(\"X-Served-By\", servedBy).build());\n    }\n\n    @GetMapping\n    public Flux<Order> list(\n            @RequestParam String customerId,\n            @RequestParam(defaultValue = \"20\") int limit) {\n        return replica.listByCustomer(customerId, Math.min(Math.max(limit, 1), 100));\n    }\n\n    private static ResponseStatusException badRequest(String message) {\n        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);\n    }\n}\n";

const __vite_glob_0_26 = "package com.example.replicas.web;\n\nimport com.example.replicas.store.ReplicaOrderStore;\nimport org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RestController;\nimport reactor.core.publisher.Mono;\n\nimport java.util.Map;\n\n@RestController\n@RequestMapping(\"/replication\")\npublic class ReplicationController {\n\n    private final ReplicaOrderStore replica;\n\n    public ReplicationController(ReplicaOrderStore replica) {\n        this.replica = replica;\n    }\n\n    @GetMapping(\"/lag\")\n    public Mono<Map<String, Double>> lag() {\n        return replica.replicationLagSeconds()\n                .map(seconds -> Map.of(\"replicaLagSeconds\", seconds));\n    }\n}\n";

const __vite_glob_0_27 = "server:\n  port: ${PORT:8080}\n\nspring:\n  application:\n    name: read-replicas\n\napp:\n  database:\n    # The primary takes every write. The replica is a streaming standby and serves reads.\n    # Credentials and host come from the environment when the app runs outside Docker.\n    primary-url: ${PRIMARY_DATABASE_URL:r2dbc:postgresql://postgres:postgres@localhost:15432/orders}\n    replica-url: ${REPLICA_DATABASE_URL:r2dbc:postgresql://postgres:postgres@localhost:15433/orders}\n    # Connections per pool. Each database has its own pool, so the two limits are independent.\n    pool-size: ${POOL_SIZE:10}\n";

const sources = /* #__PURE__ */ Object.assign({"/examples/read-replicas/README.md": __vite_glob_0_0,"/examples/read-replicas/db/00-replication.sh": __vite_glob_0_1,"/examples/read-replicas/db/01-schema.sql": __vite_glob_0_2,"/examples/read-replicas/docker-compose.yml": __vite_glob_0_3,"/examples/read-replicas/dotnet/Data/OrderRow.cs": __vite_glob_0_4,"/examples/read-replicas/dotnet/Data/PrimaryOrderStore.cs": __vite_glob_0_5,"/examples/read-replicas/dotnet/Data/ReplicaOrderStore.cs": __vite_glob_0_6,"/examples/read-replicas/dotnet/Models/Order.cs": __vite_glob_0_7,"/examples/read-replicas/dotnet/Program.cs": __vite_glob_0_8,"/examples/read-replicas/dotnet/ReadReplicas.csproj": __vite_glob_0_9,"/examples/read-replicas/dotnet/appsettings.json": __vite_glob_0_10,"/examples/read-replicas/nodejs/package-lock.json": __vite_glob_0_11,"/examples/read-replicas/nodejs/package.json": __vite_glob_0_12,"/examples/read-replicas/nodejs/src/config.js": __vite_glob_0_13,"/examples/read-replicas/nodejs/src/db.js": __vite_glob_0_14,"/examples/read-replicas/nodejs/src/orders.js": __vite_glob_0_15,"/examples/read-replicas/nodejs/src/server.js": __vite_glob_0_16,"/examples/read-replicas/springboot-webflux/pom.xml": __vite_glob_0_17,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/ReadReplicasApplication.java": __vite_glob_0_18,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/config/DatabaseConfig.java": __vite_glob_0_19,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/config/DatabaseProperties.java": __vite_glob_0_20,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/model/CreateOrderRequest.java": __vite_glob_0_21,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/model/Order.java": __vite_glob_0_22,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/store/PrimaryOrderStore.java": __vite_glob_0_23,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/store/ReplicaOrderStore.java": __vite_glob_0_24,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/web/OrderController.java": __vite_glob_0_25,"/examples/read-replicas/springboot-webflux/src/main/java/com/example/replicas/web/ReplicationController.java": __vite_glob_0_26,"/examples/read-replicas/springboot-webflux/src/main/resources/application.yml": __vite_glob_0_27


});
const ROOT = "/examples/read-replicas/";
const languageByExtension = {
  java: "java",
  xml: "xml",
  csproj: "xml",
  yml: "yaml",
  yaml: "yaml",
  cs: "csharp",
  json: "json",
  js: "javascript",
  md: "markdown",
  sh: "bash",
  sql: "sql",
  properties: "properties"
};
function filesIn(folder, strip = "") {
  const prefix = folder ? `${ROOT}${folder}/` : ROOT;
  return Object.entries(sources).filter(([path]) => path.startsWith(prefix)).map(([path, code]) => {
    const relative = path.slice(prefix.length);
    const ext = relative.split(".").pop()?.toLowerCase() ?? "";
    const name = strip && relative.startsWith(strip) ? relative.slice(strip.length) : relative;
    return { name, code, lang: languageByExtension[ext] ?? "text" };
  }).sort((a, b) => {
    const readmeA = a.name.toLowerCase().startsWith("readme") ? 0 : 1;
    const readmeB = b.name.toLowerCase().startsWith("readme") ? 0 : 1;
    if (readmeA !== readmeB) return readmeA - readmeB;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
}
const readReplicaExamples = [
  {
    label: "Java (Spring Boot)",
    language: "java",
    files: filesIn("springboot-webflux", "src/main/java/com/example/replicas/"),
    notes: [
      "**Spring Boot WebFlux with R2DBC.** `DatabaseConfig` builds two connection pools, one per database, and wraps each in a `DatabaseClient`. `PrimaryOrderStore` and `ReplicaOrderStore` each take one client, so the class decides where a query runs.",
      "`OrderController` reads from the replica unless the request sends `X-Consistency: strong`. Every call returns a `Mono` or `Flux`, so no thread waits on the database. The auto-configuration for R2DBC is excluded in `ReadReplicasApplication`, because it expects a single connection factory.",
      "Run it with JDK 21 and Maven after `docker compose up -d --wait`: `mvn spring-boot:run`. The app listens on port 8080."
    ]
  },
  {
    label: "C# (.NET)",
    language: "csharp",
    files: filesIn("dotnet"),
    notes: [
      "**ASP.NET Core minimal API with Npgsql.** `Program.cs` registers two `NpgsqlDataSource` objects under the keys `primary` and `replica`. Each store asks for its own key with `[FromKeyedServices]`, so a store cannot receive the wrong database.",
      "The replica connection string sets `default_transaction_read_only=on`, so a write sent to the replica by mistake fails at the database. `PrimaryOrderStore` and `ReplicaOrderStore` read rows through the same `OrderRow` helper, so the column order is written once.",
      "Run it with the .NET 10 SDK after `docker compose up -d --wait`: `dotnet run`. The app listens on `http://localhost:5000` by default. Set `ASPNETCORE_URLS` to change it."
    ]
  },
  {
    label: "JavaScript (Node.js)",
    language: "javascript",
    files: filesIn("nodejs"),
    notes: [
      "**Node.js with Express 5 and node-postgres.** `db.js` creates two `pg.Pool` objects, `primary` and `replica`. `orders.js` imports the pool it needs, so the database is visible in each function.",
      "`pg` returns `BIGINT` and `numeric` values as strings, so `toOrder` and `replicationLagSeconds` convert them with `Number()`. Each pool has an `error` listener, so an idle connection that fails does not crash the process.",
      "Run it with Node.js 22 or newer after `docker compose up -d --wait`: `npm install`, then `npm start`. The app listens on port 3000."
    ]
  }
];
const readReplicaInfrastructure = [
  {
    label: "Docker Compose",
    language: "yaml",
    files: filesIn("").filter((file) => file.name === "docker-compose.yml")
  },
  {
    label: "Database setup",
    language: "sql",
    files: filesIn("db")
  }
];

const frontmatter = {
  "title": "Read Replicas: Send Reads to a Copy and Writes to the Primary",
  "description": "How streaming replicas scale read traffic, why replication lag breaks read-your-writes, and complete runnable examples in Spring Boot WebFlux, .NET and Node.js.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Scale & Traffic", "Read Replicas"],
  "category": ["Architecture", "Microservices", "System Design", "Scale & Traffic"],
  "draft": false,
  "featured": false,
  "readingTime": "22 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "the-problem-one-database-does-two-jobs",
    "text": "The problem: one database does two jobs"
  }, {
    "depth": 2,
    "slug": "the-solution-a-copy-that-follows-the-primary",
    "text": "The solution: a copy that follows the primary"
  }, {
    "depth": 2,
    "slug": "replication-lag-the-price-of-a-copy",
    "text": "Replication lag: the price of a copy"
  }, {
    "depth": 2,
    "slug": "design-decisions",
    "text": "Design decisions"
  }, {
    "depth": 3,
    "slug": "decide-read-by-read-what-is-safe-on-a-replica",
    "text": "Decide, read by read, what is safe on a replica"
  }, {
    "depth": 3,
    "slug": "route-explicitly-one-client-per-database",
    "text": "Route explicitly, one client per database"
  }, {
    "depth": 3,
    "slug": "give-the-client-a-way-to-ask-for-fresh-data",
    "text": "Give the client a way to ask for fresh data"
  }, {
    "depth": 3,
    "slug": "measure-lag-in-bytes-not-only-in-seconds",
    "text": "Measure lag in bytes, not only in seconds"
  }, {
    "depth": 3,
    "slug": "size-the-pools-per-database",
    "text": "Size the pools per database"
  }, {
    "depth": 3,
    "slug": "plan-for-a-replica-that-falls-behind-or-disappears",
    "text": "Plan for a replica that falls behind or disappears"
  }, {
    "depth": 3,
    "slug": "a-replica-is-not-a-backup",
    "text": "A replica is not a backup"
  }, {
    "depth": 2,
    "slug": "when-to-use-it-and-when-not-to",
    "text": "When to use it, and when not to"
  }, {
    "depth": 2,
    "slug": "the-examples",
    "text": "The examples"
  }, {
    "depth": 3,
    "slug": "start-the-databases",
    "text": "Start the databases"
  }, {
    "depth": 3,
    "slug": "try-it",
    "text": "Try it"
  }, {
    "depth": 3,
    "slug": "the-code-by-language",
    "text": "The code, by language"
  }, {
    "depth": 2,
    "slug": "common-mistakes",
    "text": "Common mistakes"
  }, {
    "depth": 2,
    "slug": "summary",
    "text": "Summary"
  }];
}
function _createMdxContent(props) {
  const _components = {
    a: "a",
    button: "button",
    code: "code",
    div: "div",
    figcaption: "figcaption",
    figure: "figure",
    h2: "h2",
    h3: "h3",
    li: "li",
    link: "link",
    p: "p",
    pre: "pre",
    script: "script",
    span: "span",
    strong: "strong",
    table: "table",
    tbody: "tbody",
    td: "td",
    th: "th",
    thead: "thead",
    tr: "tr",
    ul: "ul",
    ...props.components
  };
  return createVNode(Fragment, {
    children: [createVNode(_components.p, {
      children: "An orders service handles a few hundred writes a minute and tens of thousands of reads. Most reads are customers opening their order history, support agents searching for a customer, and a dashboard that refreshes every ten seconds. All of them hit one PostgreSQL primary. During a sale the primary’s CPU reaches 90 percent, the connection pool runs out, and checkout slows down because it shares the same database with the reads."
    }), "\n", createVNode(_components.p, {
      children: ["A bigger machine buys a few months. A ", createVNode(_components.strong, {
        children: "read replica"
      }), " fixes the shape of the problem. The primary keeps taking writes. One or more copies of it follow the primary’s changes and serve the reads. The primary no longer spends its capacity on work that a copy can do."]
    }), "\n", createVNode(_components.p, {
      children: "The fix has a price, and most of this article is about it. A replica is a copy that is always a little behind. A customer who places an order and then reloads the page can see the old state. This article covers how replication works, which reads are safe to send to a replica, how to make the unsafe ones correct, and complete working examples in Spring Boot WebFlux, .NET and Node.js. Each example runs locally against a real primary and replica."
    }), "\n", createVNode($$ReadReplicasScene, {}), "\n", createVNode(_components.h2, {
      id: "the-problem-one-database-does-two-jobs",
      children: "The problem: one database does two jobs"
    }), "\n", createVNode(_components.p, {
      children: "In a single database, every query competes for the same resources. Reads use CPU, memory for the buffer cache, disk I/O and connections. Writes need the same things, plus the log that makes them durable. A report that scans a million rows can slow down the checkout that is trying to insert one. PostgreSQL’s MVCC means readers do not block writers, but they still take their share of everything else."
    }), "\n", createVNode(_components.p, {
      children: "Scaling up helps only until the largest machine you can buy is full. Caching helps for data that changes rarely. Neither helps when the read traffic is large, varied and needs current data."
    }), "\n", createVNode(_components.h2, {
      id: "the-solution-a-copy-that-follows-the-primary",
      children: "The solution: a copy that follows the primary"
    }), "\n", createVNode(_components.p, {
      children: ["A replica is a second database server that applies the primary’s changes. PostgreSQL does this with ", createVNode(_components.strong, {
        children: "streaming replication"
      }), ". Every committed change is written to the write-ahead log (WAL). The replica connects to the primary, receives the WAL, and replays it in the same order. After a short delay the replica holds the same data."]
    }), "\n", createVNode(_components.p, {
      children: "Routing is then simple. Writes go to the primary. Reads go to a replica. The primary keeps its capacity for writes, and read capacity grows by adding replicas."
    }), "\n", createVNode(_components.p, {
      children: ["The replica is a ", createVNode(_components.strong, {
        children: "standby"
      }), ". It rejects writes, because it only replays changes from the primary. You cannot use it to scale writes. For that you need partitioning, which is covered in ", createVNode(_components.a, {
        href: "/blog/sharding/",
        children: "sharding"
      }), "."]
    }), "\n", createVNode(_components.h2, {
      id: "replication-lag-the-price-of-a-copy",
      children: "Replication lag: the price of a copy"
    }), "\n", createVNode(_components.p, {
      children: "Streaming replication is asynchronous by default. The primary commits a transaction, returns success to the client, and sends the change to the replica afterwards. The client does not wait for the replica. That is why replicas are fast to add and do not slow down writes. It is also why a read from a replica can return data from before the write."
    }), "\n", createVNode(_components.p, {
      children: "Here is one order, from the moment it is placed:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: [createVNode(_components.link, {
        rel: "stylesheet",
        href: "/assets/ec.y0rd3.css"
      }), createVNode(_components.script, {
        type: "module",
        src: "/assets/ec.0vx5m.js"
      }), createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "text",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 0 ms     POST /orders         → primary commits the order, returns 201"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 4 ms     GET /orders/{id}     → replica, has not replayed the commit yet → 404"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "t = 90 ms    GET /orders/{id}     → replica has replayed the commit          → 200"
                })
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "t = 0 ms     POST /orders         → primary commits the order, returns 201t = 4 ms     GET /orders/{id}     → replica, has not replayed the commit yet → 404t = 90 ms    GET /orders/{id}     → replica has replayed the commit          → 200",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: ["The gap between the commit on the primary and the replay on the replica is the ", createVNode(_components.strong, {
        children: "replication lag"
      }), ". On a healthy network with light load it is usually a few milliseconds. Under heavy write load, a large transaction, a slow disk or a network problem it can grow to seconds or minutes."]
    }), "\n", createVNode(_components.p, {
      children: "Lag produces three anomalies that users notice:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Read-your-writes."
        }), " A customer places an order and the order history does not show it. The customer places it again."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Monotonic reads."
        }), " A page load goes to replica A, which is caught up, and the next request goes to replica B, which is 20 seconds behind. The list goes backwards, and the order the customer just saw disappears."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Stale decisions."
        }), " A check reads the replica to see whether a coupon was already used, or whether stock is available, and acts on data that changed a moment ago."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "None of these is a bug in the replica. They are what asynchronous replication means. The design question is which reads can accept them."
    }), "\n", createVNode(_components.h2, {
      id: "design-decisions",
      children: "Design decisions"
    }), "\n", createVNode(_components.h3, {
      id: "decide-read-by-read-what-is-safe-on-a-replica",
      children: "Decide, read by read, what is safe on a replica"
    }), "\n", createVNode(_components.p, {
      children: "Most read traffic is safe on a replica. Some is not. A simple rule works well:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Read"
          }), createVNode(_components.th, {
            children: "Replica?"
          }), createVNode(_components.th, {
            children: "Why"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Product pages, catalogue, search index"
          }), createVNode(_components.td, {
            children: "Yes"
          }), createVNode(_components.td, {
            children: "Changes rarely, and a few seconds of staleness is invisible"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Order history, customer list (after the customer has moved on)"
          }), createVNode(_components.td, {
            children: "Yes"
          }), createVNode(_components.td, {
            children: "Stale by seconds is acceptable"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Dashboards, reports, exports"
          }), createVNode(_components.td, {
            children: "Yes"
          }), createVNode(_components.td, {
            children: "Built for aggregates, not for the latest row"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "The page a customer loads right after they changed something"
          }), createVNode(_components.td, {
            children: "No, or wait for the replica"
          }), createVNode(_components.td, {
            children: "Read-your-writes breaks"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Stock, balance, coupon or quota checks before a write"
          }), createVNode(_components.td, {
            children: "No"
          }), createVNode(_components.td, {
            children: "Decisions must use the data the write will change"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Uniqueness checks (username, email)"
          }), createVNode(_components.td, {
            children: "No"
          }), createVNode(_components.td, {
            children: "A stale read can allow a duplicate"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Put the decision in the code that makes the read, not in a global setting. A repository that serves “order history” can be on the replica, while the repository that checks stock stays on the primary."
    }), "\n", createVNode(_components.h3, {
      id: "route-explicitly-one-client-per-database",
      children: "Route explicitly, one client per database"
    }), "\n", createVNode(_components.p, {
      children: "There are two common ways to send a query to a replica. One is automatic routing: a data source inspects the transaction and sends read-only transactions to the replica. The other is explicit: the code asks for the replica client by name."
    }), "\n", createVNode(_components.p, {
      children: ["Automatic routing sounds convenient, but it hides the decision. A read-only transaction that later needs a fresh value looks the same as one that does not. The examples use explicit clients. ", createVNode(_components.code, {
        children: "PrimaryOrderStore"
      }), " and ", createVNode(_components.code, {
        children: "ReplicaOrderStore"
      }), " are separate classes, and each one is bound to one database when the application starts. A reviewer can see from a single file where a query runs."]
    }), "\n", createVNode(_components.p, {
      children: ["The replica connection also turns on a safety net. In the .NET example the replica session sets ", createVNode(_components.code, {
        children: "default_transaction_read_only=on"
      }), ", so a write sent to the replica by mistake fails with an error at the database. Without it, the mistake shows up only when the standby rejects the write."]
    }), "\n", createVNode(_components.h3, {
      id: "give-the-client-a-way-to-ask-for-fresh-data",
      children: "Give the client a way to ask for fresh data"
    }), "\n", createVNode(_components.p, {
      children: ["The simplest fix for read-your-writes is to read from the primary for a short time after a write. The examples do this on demand: a request with the header ", createVNode(_components.code, {
        children: "X-Consistency: strong"
      }), " reads from the primary. The web client can send the header on the page that follows a write, and every other read stays on the replica."]
    }), "\n", createVNode(_components.p, {
      children: ["A more precise version uses the WAL position. After a write, the primary returns the position of its last commit (", createVNode(_components.code, {
        children: "pg_current_wal_lsn()"
      }), "). The client sends that position with its next read. The replica serves the read only once it has replayed past that position (", createVNode(_components.code, {
        children: "pg_last_wal_replay_lsn()"
      }), "), and otherwise falls back to the primary. This gives read-your-writes without sending every read to the primary. It needs a small protocol between client and server, so the examples keep the simpler header."]
    }), "\n", createVNode(_components.h3, {
      id: "measure-lag-in-bytes-not-only-in-seconds",
      children: "Measure lag in bytes, not only in seconds"
    }), "\n", createVNode(_components.p, {
      children: "The examples report lag as seconds since the last replayed commit. That number has a flaw. On an idle primary no commits arrive, so the value keeps growing even when the replica has replayed everything. The examples label it with that caveat."
    }), "\n", createVNode(_components.p, {
      children: "For an alert, ask the primary how far each replica is behind in bytes and in time:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "sql",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- Run on the primary."
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "SELECT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " application_name,"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "       "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "AS"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " replay_lag_bytes,"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "       "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "replay_lag                                          "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "AS"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " replay_lag_time"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "FROM"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " pg_stat_replication;"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "-- Run on the primary.SELECT application_name,       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes,       replay_lag                                          AS replay_lag_timeFROM pg_stat_replication;",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "A replica with zero bytes behind is caught up, whatever the time column says."
    }), "\n", createVNode(_components.h3, {
      id: "size-the-pools-per-database",
      children: "Size the pools per database"
    }), "\n", createVNode(_components.p, {
      children: ["Each database has its own connection pool. The examples give the primary and the replica separate pools, each with its own limit. Remember the total. If ten application instances each open 10 connections to the replica, the replica sees 100. Check that total against the replica’s ", createVNode(_components.code, {
        children: "max_connections"
      }), ", and do not copy the primary’s pool size without thinking about it."]
    }), "\n", createVNode(_components.h3, {
      id: "plan-for-a-replica-that-falls-behind-or-disappears",
      children: "Plan for a replica that falls behind or disappears"
    }), "\n", createVNode(_components.p, {
      children: ["A replica can fail or fall behind. If you use a physical replication slot, the primary keeps WAL until the replica has consumed it. A replica that stays down then makes WAL pile up on the primary’s disk until the disk is full. Set ", createVNode(_components.code, {
        children: "max_slot_wal_keep_size"
      }), " to cap that, and alert on lag. The examples do not create a slot, so a replica that falls too far behind would need a new base backup instead. Long queries on a replica can also hold up replay, because replay must not remove rows that a running query still needs. ", createVNode(_components.code, {
        children: "max_standby_streaming_delay"
      }), " sets how long replay waits before it cancels that query."]
    }), "\n", createVNode(_components.p, {
      children: "When the replica is unreachable, decide in advance what the read path does. Failing the read is usually better than serving data that is minutes old without anyone knowing."
    }), "\n", createVNode(_components.h3, {
      id: "a-replica-is-not-a-backup",
      children: "A replica is not a backup"
    }), "\n", createVNode(_components.p, {
      children: ["Replication copies everything, including a ", createVNode(_components.code, {
        children: "DELETE"
      }), " run by mistake or a bad migration. Keep point-in-time backups in addition to replicas."]
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-it-and-when-not-to",
      children: "When to use it, and when not to"
    }), "\n", createVNode(_components.p, {
      children: "Use read replicas when:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Reads are much larger than writes, and the read load is what slows the primary down."
      }), "\n", createVNode(_components.li, {
        children: "Most reads can tolerate staleness of a few seconds."
      }), "\n", createVNode(_components.li, {
        children: "You have a clear list of reads that must stay on the primary."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "Skip them, or fix something else first, when:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: ["The bottleneck is writes. Replicas do not add write capacity. Look at indexing, batching, or ", createVNode(_components.a, {
          href: "/blog/sharding/",
          children: "sharding"
        }), "."]
      }), "\n", createVNode(_components.li, {
        children: "The reads are slow because of a missing index or an expensive query. Fix the query first."
      }), "\n", createVNode(_components.li, {
        children: ["Most of the traffic repeats the same few reads. A ", createVNode(_components.a, {
          href: "/blog/cache-aside/",
          children: "cache"
        }), " may be cheaper than another database server."]
      }), "\n", createVNode(_components.li, {
        children: "Every read in the application needs the latest value. Then a replica buys you little."
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-examples",
      children: "The examples"
    }), "\n", createVNode(_components.p, {
      children: ["The examples share one set of infrastructure: a PostgreSQL 17 primary on ", createVNode(_components.code, {
        children: "localhost:15432"
      }), " and a streaming replica on ", createVNode(_components.code, {
        children: "localhost:15433"
      }), ". Docker Compose builds the replica from a base backup of the primary, and the schema reaches the replica through replication. Nothing is created by hand on the replica."]
    }), "\n", createVNode(_components.h3, {
      id: "start-the-databases",
      children: "Start the databases"
    }), "\n", createVNode($$CodeTabs, {
      examples: readReplicaInfrastructure,
      syncKey: "read-replicas-infra"
    }), "\n", createVNode(_components.h3, {
      id: "try-it",
      children: "Try it"
    }), "\n", createVNode(_components.p, {
      children: ["Start the databases, check that replication is streaming, then run one of the APIs. The commands below use the Node.js example on port 3000. The other two use ports 8080 and 5000. Details are in the example README, ", createVNode(_components.code, {
        children: "examples/read-replicas/README.md"
      }), "."]
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame is-terminal",
        children: [createVNode(_components.figcaption, {
          class: "header",
          children: [createVNode(_components.span, {
            class: "title"
          }), createVNode(_components.span, {
            class: "sr-only",
            children: "Terminal window"
          })]
        }), createVNode(_components.pre, {
          "data-language": "bash",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "docker"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "compose"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "up"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "--wait"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "docker"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "exec"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "read-replicas-primary-1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "psql"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-U"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "postgres"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "orders"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\\"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-c"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"select application_name, state from pg_stat_replication;\""
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "docker"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "exec"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "read-replicas-replica-1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "psql"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-U"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "postgres"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "orders"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-tAc"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"select pg_is_in_recovery();\""
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "   "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# t"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "docker compose up -d --waitdocker exec read-replicas-primary-1 psql -U postgres -d orders \\  -c \"select application_name, state from pg_stat_replication;\"docker exec read-replicas-replica-1 psql -U postgres -d orders -tAc \"select pg_is_in_recovery();\"   # t",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Next, reproduce the stale read. Pause replay on the replica, create an order, and read it from both places:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame is-terminal",
        children: [createVNode(_components.figcaption, {
          class: "header",
          children: [createVNode(_components.span, {
            class: "title"
          }), createVNode(_components.span, {
            class: "sr-only",
            children: "Terminal window"
          })]
        }), createVNode(_components.pre, {
          "data-language": "bash",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "docker"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "exec"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "read-replicas-replica-1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "psql"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-U"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "postgres"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "orders"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-c"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"select pg_wal_replay_pause();\""
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "ID"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "$("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "curl"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-s"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-X"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "POST"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "localhost:3000/orders"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-H"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'content-type: application/json'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "\\"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'{\"customerId\":\"c-2\",\"totalCents\":2500}'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "|"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "node"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-pe"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'JSON.parse(require(\"fs\").readFileSync(0)).id'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ")"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "curl"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-s"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-o"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "/dev/null"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-w"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'%{http_code}\\n'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "localhost:3000/orders/"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "$ID                           "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# 404, from the replica"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "curl"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-s"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-o"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "/dev/null"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-w"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'%{http_code}\\n'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-H"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'X-Consistency: strong'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "localhost:3000/orders/"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "$ID   "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# 200, from the primary"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "curl"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-s"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "localhost:3000/replication/lag"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "                                                        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# keeps growing while paused"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "docker"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "exec"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "read-replicas-replica-1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "psql"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-U"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "postgres"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-d"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "orders"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "-c"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "\"select pg_wal_replay_resume();\""
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "docker exec read-replicas-replica-1 psql -U postgres -d orders -c \"select pg_wal_replay_pause();\"ID=$(curl -s -X POST localhost:3000/orders -H 'content-type: application/json' \\  -d '{\"customerId\":\"c-2\",\"totalCents\":2500}' | node -pe 'JSON.parse(require(\"fs\").readFileSync(0)).id')curl -s -o /dev/null -w '%{http_code}\\n' localhost:3000/orders/$ID                           # 404, from the replicacurl -s -o /dev/null -w '%{http_code}\\n' -H 'X-Consistency: strong' localhost:3000/orders/$ID   # 200, from the primarycurl -s localhost:3000/replication/lag                                                        # keeps growing while pauseddocker exec read-replicas-replica-1 psql -U postgres -d orders -c \"select pg_wal_replay_resume();\"",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The 404 is the anomaly from the lag section, produced on demand. Resume replay, and the same read returns 200 from the replica within a moment."
    }), "\n", createVNode(_components.h3, {
      id: "the-code-by-language",
      children: "The code, by language"
    }), "\n", createVNode(_components.p, {
      children: "Each tab is a complete project. The code is the same in all three: two stores, one bound to each database, plus a controller or route file for the four endpoints below."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Method"
          }), createVNode(_components.th, {
            children: "Path"
          }), createVNode(_components.th, {
            children: "Served by"
          }), createVNode(_components.th, {
            children: "Notes"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "POST"
            })
          }), createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "/orders"
            })
          }), createVNode(_components.td, {
            children: "Primary"
          }), createVNode(_components.td, {
            children: ["Body ", createVNode(_components.code, {
              children: "{\"customerId\", \"totalCents\"}"
            }), ". Returns ", createVNode(_components.code, {
              children: "201"
            }), " and a ", createVNode(_components.code, {
              children: "Location"
            }), " header"]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "GET"
            })
          }), createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "/orders/{id}"
            })
          }), createVNode(_components.td, {
            children: "Replica by default"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "X-Consistency: strong"
            }), " reads from the primary. Response has ", createVNode(_components.code, {
              children: "X-Served-By"
            })]
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "GET"
            })
          }), createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "/orders?customerId=…&limit=…"
            })
          }), createVNode(_components.td, {
            children: "Replica"
          }), createVNode(_components.td, {
            children: "Newest first, limit capped at 100"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "GET"
            })
          }), createVNode(_components.td, {
            children: createVNode(_components.code, {
              children: "/replication/lag"
            })
          }), createVNode(_components.td, {
            children: "Replica"
          }), createVNode(_components.td, {
            children: ["Seconds since the last replayed commit, ", createVNode(_components.code, {
              children: "-1"
            }), " if none yet"]
          })]
        })]
      })]
    }), "\n", createVNode($$CodeTabs, {
      examples: readReplicaExamples,
      syncKey: "read-replicas-stack"
    }), "\n", createVNode(_components.h2, {
      id: "common-mistakes",
      children: "Common mistakes"
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Reading from the replica right after a write."
      }), " This is the most common bug. The fix is a strong read after the write, or the WAL-position check described above, on the pages that follow a change."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Putting a decision on the replica."
      }), " A stock check or a coupon check on a stale copy lets two customers buy the last item. Move the check to the primary and keep the stale-tolerant reads on the replica."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Trusting a time-based lag metric."
      }), " The example’s ", createVNode(_components.code, {
        children: "replicaLagSeconds"
      }), " grows on an idle primary. Alert on the byte lag from ", createVNode(_components.code, {
        children: "pg_stat_replication"
      }), "."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Forgetting that the replica rejects writes."
      }), " A repository that is wired to the wrong client fails with an error only when it writes. Explicit clients and the read-only session setting make the mistake visible in code review and at runtime."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Sizing pools by hand and forgetting the instances."
      }), " Ten instances with ten connections each is one hundred connections, and that total is what the database sees."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Leaving a dead replica attached to a slot."
      }), " With a replication slot, the primary keeps WAL for it and the disk fills. Set ", createVNode(_components.code, {
        children: "max_slot_wal_keep_size"
      }), ", and drop slots for replicas that are no longer used."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Treating replicas as backups."
      }), " A bad ", createVNode(_components.code, {
        children: "DELETE"
      }), " is replicated within milliseconds. Keep backups."]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.p, {
      children: "A read replica is a standby copy of the primary that serves reads. It lets read traffic grow without loading the primary, at the cost of replication lag. Decide which reads can tolerate that lag, and send the others to the primary. Use explicit clients so the decision is visible in code. Give the client a way to ask for fresh data after a write. Watch the byte lag, bound the WAL a dead replica can hold, and keep backups, because a replica copies mistakes as faithfully as it copies data."
    }), "\n", createVNode(_components.p, {
      children: "The examples in Spring Boot WebFlux, .NET and Node.js run the same API against the same two databases. Start with the Node.js example if you want the shortest path, and compare the others to see the same design in each stack."
    })]
  });
}
function MDXContent(props = {}) {
  const {wrapper: MDXLayout} = props.components || ({});
  return MDXLayout ? createVNode(MDXLayout, {
    ...props,
    children: createVNode(_createMdxContent, {
      ...props
    })
  }) : _createMdxContent(props);
}

const url = "src/content/blog/read-replicas.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/read-replicas.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/read-replicas.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
