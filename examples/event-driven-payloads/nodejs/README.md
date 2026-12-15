# Node.js example (Express and kafkajs)

Publishes events with an inline payload for small documents and a claim-check reference for large ones. The same process runs the consumer, which resolves references, verifies checksums, and deletes blobs after the work succeeds.

## Prerequisites

- Node.js 22 or newer
- Docker (for Kafka and MinIO)

## Run it

From `examples/event-driven-payloads`:

```bash
docker compose up -d
```

From this folder:

```bash
npm install
npm start
```

The service listens on port 8080. Defaults in `src/config.js` match the Docker Compose file. Override any of them with an environment variable, for example `KAFKA_BROKERS=otherhost:9092`.

## Try it

```bash
# 1. Small document: travels inline
curl -s -X POST localhost:8080/publish -H 'content-type: application/json' \
  -d '{"id":"order-1001","total":42.5,"currency":"EUR"}'

# 2. Create a 3 MB document
printf '{"id":"doc-2001","body":"%s"}' "$(head -c 3000000 /dev/zero | tr '\0' 'x')" > /tmp/large.json

# 3. Same document through the claim-check path
curl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json

# 4. Same document forced inline: the broker rejects it (HTTP 413)
curl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json
```

## Files to read first

- `src/publisher.js`: the size decision and the store-then-publish order
- `src/consumer.js`: resolve, verify, process, delete
- `src/storage.js`: S3 access, including the missing-blob case
- `src/envelope.js`: the message contract and the checksum
