# .NET example (ASP.NET Core)

Publishes events with an inline payload for small documents and a claim-check reference for large ones. A hosted background service consumes the topic, resolves references, and deletes the blob after the work succeeds.

## Prerequisites

- .NET 10 SDK
- Docker (for Kafka and MinIO)

## Run it

From `examples/event-driven-payloads`:

```bash
docker compose up -d
```

From this folder:

```bash
dotnet run
```

The service listens on port 8080. The defaults in `appsettings.json` match the Docker Compose file. Override any value with an environment variable using double underscores, for example `Payloads__BootstrapServers=otherhost:9092`.

## Try it

```bash
# 1. Small document: travels inline
curl -s -X POST localhost:8080/publish -H 'content-type: application/json' \
  -d '{"id":"order-1001","total":42.5,"currency":"EUR"}'

# 2. Create a 3 MB document
printf '{"id":"doc-2001","body":"%s"}' "$(head -c 3000000 /dev/zero | tr '\0' 'x')" > /tmp/large.json

# 3. Same document through the claim-check path
curl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json

# 4. Same document forced inline: the producer rejects it (HTTP 413)
curl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json
```

## Files to read first

- `Program.cs`: wiring, the S3 client, the producer, and the `/publish` endpoint
- `Services/PublishService.cs`: the size decision and the store-then-publish order
- `Services/ConsumerService.cs`: resolve, verify, process, delete, commit
- `Services/ClaimStore.cs`: S3 access, including the missing-blob case
