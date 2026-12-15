# Event-driven publishing with small and large payloads

Three runnable examples of the same design: small events travel inline, and large documents are stored in blob storage with only a claim ticket in the message. The examples are the code behind the blog post "Event-Driven Messaging with Small and Large Payloads".

| Folder | Stack |
| --- | --- |
| `springboot-webflux/` | Spring Boot 3.5, WebFlux, reactor-kafka, AWS SDK v2 (async) |
| `dotnet/` | ASP.NET Core (.NET 10), Confluent.Kafka, AWS SDK for .NET |
| `nodejs/` | Node.js 22+, Express 5, kafkajs, AWS SDK for JavaScript v3 |
| `docker-compose.yml` | Shared infrastructure: Kafka, the topic, MinIO (S3-compatible storage) |

## Shared contract

All three examples implement the same HTTP API, message format, and settings, so you can compare them side by side.

### HTTP API

`POST /publish` accepts any JSON document. Query parameter `forceInline=true` sends the document inline regardless of size. This exists only to show the failure case.

| Response | Meaning |
| --- | --- |
| `202 Accepted` with `{ messageId, mode, payloadBytes }` | The event was published. `mode` is `inline` or `claim-check`. |
| `413 Payload Too Large` | The producer or broker refused the message because it is too large. |
| `502 Bad Gateway` | Any other publish failure. |

### Message envelope

The envelope is what travels through the broker. The record key is `messageId`. The header `x-payload-mode` carries `inline` or `claim-check`.

Inline (small payload):

```json
{
  "messageId": "7889d2ea-ff04-4a47-8587-251e664559bb",
  "eventType": "document.submitted",
  "mode": "inline",
  "contentType": "application/json",
  "payloadBytes": 49,
  "sha256": "9f2c...e41a",
  "payload": { "id": "order-1001", "total": 42.5, "currency": "EUR" },
  "publishedAt": "2026-12-14T10:15:30.123Z"
}
```

Claim check (large payload):

```json
{
  "messageId": "94cbcee3-9ad1-4498-97ac-42441f380b44",
  "eventType": "document.submitted",
  "mode": "claim-check",
  "contentType": "application/json",
  "payloadBytes": 3000027,
  "sha256": "5b1a...07cd",
  "claimCheck": { "bucket": "payload-store", "key": "claims/94cbcee3-9ad1-4498-97ac-42441f380b44.json" },
  "publishedAt": "2026-12-14T10:15:31.456Z"
}
```

The stored blob is the exact JSON document, byte for byte. The consumer checks its SHA-256 against `sha256` before it processes the document.

### Settings

Each example reads these values from its own configuration file, and each one can be overridden by an environment variable (the .NET example uses `Payloads__...` names).

| Setting | Default | Purpose |
| --- | --- | --- |
| `KAFKA_BROKERS` | `localhost:9092` | Broker address |
| `KAFKA_TOPIC` | `document-events` | Topic for envelopes |
| `CONSUMER_GROUP` | `document-processor` | Consumer group |
| `INLINE_LIMIT_BYTES` | `262144` (256 KB) | Payloads at or below this size go inline |
| `S3_ENDPOINT` | `http://localhost:9000` | S3 or MinIO endpoint |
| `S3_REGION` | `us-east-1` | Region |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | `minioadmin` / `minioadmin` | Credentials (local only) |
| `S3_BUCKET` | `payload-store` | Bucket for claim-check blobs |

## Run it

1. Start the infrastructure. This starts Kafka, creates the topic, starts MinIO, and creates the bucket with a 1-day lifecycle rule.

   ```bash
   docker compose up -d --wait
   ```

2. Pick one example and run it on port 8080:

   ```bash
   # Spring Boot
   cd springboot-webflux && mvn spring-boot:run

   # .NET
   cd dotnet && dotnet run

   # Node.js
   cd nodejs && npm install && npm start
   ```

   Run one example at a time. They share the topic and the consumer group, so two running together would split the messages between them.

3. Publish a small event and a large one, then watch the consumer log:

   ```bash
   curl -s -X POST localhost:8080/publish -H 'content-type: application/json' \
     -d '{"id":"order-1001","total":42.5,"currency":"EUR"}'

   printf '{"id":"doc-2001","body":"%s"}' "$(head -c 3000000 /dev/zero | tr '\0' 'x')" > /tmp/large.json
   curl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json
   curl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json
   ```

4. Open the MinIO console at http://localhost:9001 (minioadmin / minioadmin). The `claims/` objects appear while a message is in flight and are removed after the consumer finishes.

5. Stop everything with `docker compose down -v`.

## Folder map

```text
event-driven-payloads/
├── docker-compose.yml
├── springboot-webflux/   Maven project (pom.xml, src/main/java, src/main/resources)
├── dotnet/               .NET project (csproj, Program.cs, Services/, Models/)
└── nodejs/               npm project (package.json, src/)
```
