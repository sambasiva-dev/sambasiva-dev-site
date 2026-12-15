# Dead-letter queue examples

Four implementations of the same consumer: Spring Boot, Spring WebFlux, .NET and Node.js.

Each one:

1. reads `orders.events` and applies every event to an in-memory read model,
2. retries a transient failure a bounded number of times, with a fixed backoff,
3. parks a record that is invalid or still failing on `orders.events-dlt`, with headers that explain the failure,
4. replays the parked records back to `orders.events` when you call `POST /replay`.

All four listen on port 8080. Run only one at a time, because they share a consumer group.

## 1. Start Kafka and create the topics

```bash
docker compose up -d --wait
```

## 2. Run one of the four

```bash
cd springboot && mvn spring-boot:run          # Spring Boot (blocking listener, spring-kafka)
cd springboot-webflux && mvn spring-boot:run  # Spring WebFlux (reactive, reactor-kafka)
cd dotnet && dotnet run                       # .NET 10 (Confluent.Kafka)
cd nodejs && npm install && npm start         # Node.js 22 or newer (kafkajs)
```

## 3. Send events

The first two lines are valid. The third has an amount that is a string, so it is invalid and goes straight to the dead-letter topic. The fourth is not JSON at all.

```bash
docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \
  --bootstrap-server kafka:29092 --topic orders.events <<'EOF'
{"eventId":"E-1001-1","orderId":"1001","type":"OrderPlaced","amount":42.5}
{"eventId":"E-1001-2","orderId":"1001","type":"OrderPaid","amount":42.5}
{"eventId":"E-1002-1","orderId":"1002","type":"OrderPlaced","amount":"forty-two"}
{"eventId":"E-1003-1","orderId":
EOF
```

The application log shows each outcome. This is the Node.js output. The other stacks log the same decisions in their own format:

```text
Order 1001 is now OrderPlaced (event E-1001-1)
Order 1001 is now OrderPaid (event E-1001-2)
Parking offset 2 after 1 attempt(s): amount must be a number
Parking offset 3 after 1 attempt(s): payload is not valid JSON
```

## 4. Read the dead-letter topic

Each parked record keeps its key and its raw value, and its headers say what failed:

```bash
docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \
  --bootstrap-server kafka:29092 --topic orders.events-dlt --from-beginning \
  --property print.headers=true --timeout-ms 5000
```

| Header | Meaning |
| --- | --- |
| `dlq.original-topic` | The topic the record came from. Replay uses it as the destination. |
| `dlq.original-partition`, `dlq.original-offset` | Where the record was in the original topic. |
| `dlq.consumer-group` | The group that failed to process it. |
| `dlq.error-class`, `dlq.error-message` | The exception type and message. |
| `dlq.attempts`, `dlq.failed-at` | How many attempts were made, and when the record was parked. |

Spring's built-in recoverer writes the same information with its own names: `kafka_dlt-original-topic`, `kafka_dlt-exception-fqcn`, and so on.

## 5. Replay

Replay sends each parked record back, unchanged, to the topic it came from. It takes a snapshot of the dead-letter topic when it starts, and it processes only the records before that snapshot. A record parked while the replay runs waits for the next replay. Without the snapshot, replay would read its own output and loop.

Replay only helps after the cause is fixed. Records that are still invalid fail again and are parked again, so the next replay sends them again. To see a successful replay, park some transient failures first. With `TRANSIENT_FAILURE_RATE=1` every attempt fails, so every valid event is parked after three attempts:

```bash
# 1. Start the app with every call failing on purpose, and send three valid events.
TRANSIENT_FAILURE_RATE=1 npm start                 # or the matching command for your stack
docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \
  --bootstrap-server kafka:29092 --topic orders.events <<'EOF'
{"eventId":"E-3001-1","orderId":"3001","type":"OrderPlaced","amount":10}
{"eventId":"E-3002-1","orderId":"3002","type":"OrderPlaced","amount":11}
{"eventId":"E-3003-1","orderId":"3003","type":"OrderPlaced","amount":12}
EOF

# 2. Stop the app. Start it again with the failures turned off.
TRANSIENT_FAILURE_RATE=0 npm start

# 3. Replay the parked records.
curl -s -X POST localhost:8080/replay
# {"replayed":3}
```

The three orders are applied during the replay. Events that were already applied are skipped, because the read model remembers the event IDs it has applied.

## Settings

Every example reads the same environment variables. The defaults point at the Docker Compose broker on `localhost:9092`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `KAFKA_BROKERS` | `localhost:9092` | Broker address |
| `ORDERS_TOPIC` | `orders.events` | Topic the consumer reads |
| `DEAD_LETTER_TOPIC` | `orders.events-dlt` | Where failed records are parked |
| `CONSUMER_GROUP` | `order-projector` | Consumer group for the orders topic |
| `REPLAY_GROUP` | `dead-letter-replay` | Consumer group used by replay |
| `MAX_ATTEMPTS` | `3` | Attempts per record for transient failures, including the first try |
| `RETRY_BACKOFF_MS` | `1000` | Fixed wait between attempts |
| `TRANSIENT_FAILURE_RATE` | `0` | Share of calls that fail on purpose, from 0 to 1, to exercise retries |
| `REPLAY_IDLE_MS` | `10000` | Replay stops after this long with no records, the safety net for partitions with nothing left to send |
| `PORT` | `8080` | HTTP port (.NET reads `DeadLetter__…` settings from `appsettings.json`) |

## Stop the infrastructure

```bash
docker compose down
```
