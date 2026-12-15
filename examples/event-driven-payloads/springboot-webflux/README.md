# Spring Boot WebFlux example

Publishes events with an inline payload for small documents and a claim-check reference for large ones. The consumer resolves the reference.

## Prerequisites

- JDK 21 or newer
- Maven 3.9+
- Docker (for Kafka and MinIO)

## Run it

From `examples/event-driven-payloads`:

```bash
docker compose up -d
```

From this folder:

```bash
mvn spring-boot:run
```

The service listens on port 8080. Defaults in `application.yml` match the Docker Compose file. Override any of them with an environment variable, for example `KAFKA_BROKERS=otherhost:9092`.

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

Watch the application log. The consumer prints each message, and for claim-check messages it downloads, verifies and deletes the blob. Open http://localhost:9001 (minioadmin / minioadmin) to see the `payload-store` bucket fill and empty.

## Files to read first

- `config/KafkaConfig.java`: reactive sender and receiver
- `service/PublishService.java`: the size decision and the store-then-publish order
- `service/ConsumerService.java`: resolve, verify, process, delete, acknowledge
- `service/PayloadStore.java`: S3 access through the async client
