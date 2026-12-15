import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead, l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$CodeTabs } from './CodeTabs-CWSVOjzv.js';
import 'piccolore';
import { $ as $$PatternScene } from './PatternScene-CqIsFGle.js';
/* empty css                                                                             */
import { $ as $$DeadLetterQueueScene } from './DeadLetterQueueScene-rqHD8RaF.js';
import 'clsx';

const $$DeadLetterBlockedScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { a: "flow", b: "flow", move: "no" },
      labels: { "status-a": "processing \xB7 ok", "lag-a": "lag 0", "status-b": "processing \xB7 ok", "lag-b": "lag 0" },
      title: "Both partitions are healthy",
      text: "Each consumer reads its partition in order. Messages M-6 and M-7 are handled and the lag stays at zero."
    },
    {
      attrs: { a: "poison", b: "poison" },
      labels: { "status-a": "attempt 1 \xB7 parse error", "lag-a": "lag 1 \xB7 growing", "status-b": "attempt 1 \xB7 parse error", "lag-b": "lag 1 \xB7 growing" },
      title: "P-7 reaches the head of the partition",
      text: "P-7 has a payload the consumer cannot parse. Its attempt fails, and the messages behind it start to wait."
    },
    {
      attrs: { a: "stuck", b: "retry" },
      labels: { "status-a": "attempt 3 \xB7 still stuck", "lag-a": "lag 2 \xB7 growing", "status-b": "attempt 3 \xB7 giving up", "lag-b": "lag 2 \xB7 growing" },
      title: "Retries cannot fix a permanent error",
      text: "Both consumers retry a fixed number of times, and every retry fails the same way. Waiting longer will not change the result."
    },
    {
      attrs: { a: "stuck", b: "parked", move: "yes" },
      labels: { "status-b": "P-7 parked \xB7 the partition moves on", "lag-b": "lag 0 \xB7 dead-letter topic holds 1" },
      title: "Lane B parks P-7 and moves on",
      text: "The consumer writes P-7 to the dead-letter topic with its error and attempt count, then processes M-8 and M-9."
    },
    {
      attrs: { a: "stuck", b: "parked", move: "no" },
      labels: { "status-a": "stuck on P-7", "lag-a": "lag 40 \xB7 still growing" },
      title: "Lane A falls further behind",
      text: "New orders keep arriving behind P-7. Adding consumers does not help, because the partition still has one owner."
    },
    {
      attrs: { a: "recovered", b: "replayed", move: "no" },
      labels: { "status-a": "fixed and restarted \xB7 backlog drains", "lag-a": "lag 0 after a restart", "status-b": "P-7 replayed and processed", "lag-b": "lag 0 \xB7 dead-letter topic empty" },
      title: "Fix the cause, then replay",
      text: "After the fix, lane B replays P-7 and the record leaves the dead-letter topic. Lane A recovers only after someone fixes the code and restarts the consumer."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated comparison: a poison message blocks a partition without a dead-letter queue, and lane B parks it and keeps going", "data-astro-cid-aev5n2ey": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 320" role="img" aria-labelledby="dlb-title" data-astro-cid-aev5n2ey> <title id="dlb-title">Two partitions with the same poison message. Without a dead-letter topic, lane A is stuck and its lag grows. With one, lane B parks P-7 and keeps processing, then replays it after the fix.</title> <!-- Lane A: no dead-letter topic --> <text class="lbl" x="180" y="24" data-astro-cid-aev5n2ey>Without a dead-letter queue</text> <rect x="30" y="36" width="300" height="100" rx="14" data-astro-cid-aev5n2ey></rect> <rect class="chip" x="40" y="60" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="65" y="83" data-astro-cid-aev5n2ey>M-6</text> <rect class="chip" x="96" y="60" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="121" y="83" data-astro-cid-aev5n2ey>M-7</text> <g class="p7-a" data-astro-cid-aev5n2ey><rect class="chip" x="152" y="60" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="177" y="83" data-astro-cid-aev5n2ey>P-7</text></g> <g class="m-a" data-astro-cid-aev5n2ey><rect class="chip" x="208" y="60" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="233" y="83" data-astro-cid-aev5n2ey>M-8</text></g> <g class="m-a" data-astro-cid-aev5n2ey><rect class="chip" x="264" y="60" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="289" y="83" data-astro-cid-aev5n2ey>M-9</text></g> <line class="wire" x1="330" y1="86" x2="380" y2="86" data-astro-cid-aev5n2ey></line> <rect class="consumer consumer-a" x="380" y="36" width="170" height="100" rx="14" data-astro-cid-aev5n2ey></rect> <text class="lbl" x="465" y="60" data-astro-cid-aev5n2ey>Consumer</text> <text class="sub" x="465" y="88" data-label="status-a" data-astro-cid-aev5n2ey>processing · ok</text> <text class="sub" x="465" y="118" data-label="lag-a" data-astro-cid-aev5n2ey>lag 0</text> <circle class="pk pk-a" cx="332" cy="86" r="7" data-astro-cid-aev5n2ey></circle> <!-- Lane B: with a dead-letter topic --> <text class="lbl" x="180" y="174" data-astro-cid-aev5n2ey>With a dead-letter queue</text> <rect x="30" y="186" width="300" height="100" rx="14" data-astro-cid-aev5n2ey></rect> <rect class="chip" x="40" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="65" y="233" data-astro-cid-aev5n2ey>M-6</text> <rect class="chip" x="96" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="121" y="233" data-astro-cid-aev5n2ey>M-7</text> <g class="p7-b" data-astro-cid-aev5n2ey><rect class="chip" x="152" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="177" y="233" data-astro-cid-aev5n2ey>P-7</text></g> <g class="m-b" data-astro-cid-aev5n2ey><rect class="chip" x="208" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="233" y="233" data-astro-cid-aev5n2ey>M-8</text></g> <g class="m-b" data-astro-cid-aev5n2ey><rect class="chip" x="264" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="289" y="233" data-astro-cid-aev5n2ey>M-9</text></g> <line class="wire" x1="330" y1="236" x2="380" y2="236" data-astro-cid-aev5n2ey></line> <rect class="consumer consumer-b" x="380" y="186" width="170" height="100" rx="14" data-astro-cid-aev5n2ey></rect> <text class="lbl" x="465" y="210" data-astro-cid-aev5n2ey>Consumer</text> <text class="sub" x="465" y="238" data-label="status-b" data-astro-cid-aev5n2ey>processing · ok</text> <text class="sub" x="465" y="268" data-label="lag-b" data-astro-cid-aev5n2ey>lag 0</text> <circle class="pk pk-b" cx="332" cy="236" r="7" data-astro-cid-aev5n2ey></circle> <line class="wire dlt-wire" x1="550" y1="236" x2="600" y2="236" data-astro-cid-aev5n2ey></line> <!-- Dead-letter topic for lane B --> <rect class="dlt-box" x="600" y="186" width="180" height="100" rx="14" data-astro-cid-aev5n2ey></rect> <text class="lbl" x="690" y="210" data-astro-cid-aev5n2ey>Dead-letter topic</text> <text class="sub" x="690" y="228" data-astro-cid-aev5n2ey>orders.events-dlt</text> <g class="dlt-chip" data-astro-cid-aev5n2ey><rect class="dlt-item" x="620" y="240" width="140" height="32" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="690" y="261" data-astro-cid-aev5n2ey>P-7 + headers</text></g> <!-- P-7 leaving lane B for the dead-letter topic --> <g class="ghost-b" data-astro-cid-aev5n2ey><rect class="chip ghost-chip" x="152" y="210" width="50" height="36" rx="8" data-astro-cid-aev5n2ey></rect><text class="mono" x="177" y="233" data-astro-cid-aev5n2ey>P-7</text></g> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/DeadLetterBlockedScene.astro", void 0);

const __vite_glob_0_0 = "# Dead-letter queue examples\n\nFour implementations of the same consumer: Spring Boot, Spring WebFlux, .NET and Node.js.\n\nEach one:\n\n1. reads `orders.events` and applies every event to an in-memory read model,\n2. retries a transient failure a bounded number of times, with a fixed backoff,\n3. parks a record that is invalid or still failing on `orders.events-dlt`, with headers that explain the failure,\n4. replays the parked records back to `orders.events` when you call `POST /replay`.\n\nAll four listen on port 8080. Run only one at a time, because they share a consumer group.\n\n## 1. Start Kafka and create the topics\n\n```bash\ndocker compose up -d --wait\n```\n\n## 2. Run one of the four\n\n```bash\ncd springboot && mvn spring-boot:run          # Spring Boot (blocking listener, spring-kafka)\ncd springboot-webflux && mvn spring-boot:run  # Spring WebFlux (reactive, reactor-kafka)\ncd dotnet && dotnet run                       # .NET 10 (Confluent.Kafka)\ncd nodejs && npm install && npm start         # Node.js 22 or newer (kafkajs)\n```\n\n## 3. Send events\n\nThe first two lines are valid. The third has an amount that is a string, so it is invalid and goes straight to the dead-letter topic. The fourth is not JSON at all.\n\n```bash\ndocker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \\\n  --bootstrap-server kafka:29092 --topic orders.events <<'EOF'\n{\"eventId\":\"E-1001-1\",\"orderId\":\"1001\",\"type\":\"OrderPlaced\",\"amount\":42.5}\n{\"eventId\":\"E-1001-2\",\"orderId\":\"1001\",\"type\":\"OrderPaid\",\"amount\":42.5}\n{\"eventId\":\"E-1002-1\",\"orderId\":\"1002\",\"type\":\"OrderPlaced\",\"amount\":\"forty-two\"}\n{\"eventId\":\"E-1003-1\",\"orderId\":\nEOF\n```\n\nThe application log shows each outcome. This is the Node.js output. The other stacks log the same decisions in their own format:\n\n```text\nOrder 1001 is now OrderPlaced (event E-1001-1)\nOrder 1001 is now OrderPaid (event E-1001-2)\nParking offset 2 after 1 attempt(s): amount must be a number\nParking offset 3 after 1 attempt(s): payload is not valid JSON\n```\n\n## 4. Read the dead-letter topic\n\nEach parked record keeps its key and its raw value, and its headers say what failed:\n\n```bash\ndocker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \\\n  --bootstrap-server kafka:29092 --topic orders.events-dlt --from-beginning \\\n  --property print.headers=true --timeout-ms 5000\n```\n\n| Header | Meaning |\n| --- | --- |\n| `dlq.original-topic` | The topic the record came from. Replay uses it as the destination. |\n| `dlq.original-partition`, `dlq.original-offset` | Where the record was in the original topic. |\n| `dlq.consumer-group` | The group that failed to process it. |\n| `dlq.error-class`, `dlq.error-message` | The exception type and message. |\n| `dlq.attempts`, `dlq.failed-at` | How many attempts were made, and when the record was parked. |\n\nSpring's built-in recoverer writes the same information with its own names: `kafka_dlt-original-topic`, `kafka_dlt-exception-fqcn`, and so on.\n\n## 5. Replay\n\nReplay sends each parked record back, unchanged, to the topic it came from. It takes a snapshot of the dead-letter topic when it starts, and it processes only the records before that snapshot. A record parked while the replay runs waits for the next replay. Without the snapshot, replay would read its own output and loop.\n\nReplay only helps after the cause is fixed. Records that are still invalid fail again and are parked again, so the next replay sends them again. To see a successful replay, park some transient failures first. With `TRANSIENT_FAILURE_RATE=1` every attempt fails, so every valid event is parked after three attempts:\n\n```bash\n# 1. Start the app with every call failing on purpose, and send three valid events.\nTRANSIENT_FAILURE_RATE=1 npm start                 # or the matching command for your stack\ndocker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \\\n  --bootstrap-server kafka:29092 --topic orders.events <<'EOF'\n{\"eventId\":\"E-3001-1\",\"orderId\":\"3001\",\"type\":\"OrderPlaced\",\"amount\":10}\n{\"eventId\":\"E-3002-1\",\"orderId\":\"3002\",\"type\":\"OrderPlaced\",\"amount\":11}\n{\"eventId\":\"E-3003-1\",\"orderId\":\"3003\",\"type\":\"OrderPlaced\",\"amount\":12}\nEOF\n\n# 2. Stop the app. Start it again with the failures turned off.\nTRANSIENT_FAILURE_RATE=0 npm start\n\n# 3. Replay the parked records.\ncurl -s -X POST localhost:8080/replay\n# {\"replayed\":3}\n```\n\nThe three orders are applied during the replay. Events that were already applied are skipped, because the read model remembers the event IDs it has applied.\n\n## Settings\n\nEvery example reads the same environment variables. The defaults point at the Docker Compose broker on `localhost:9092`.\n\n| Variable | Default | Meaning |\n| --- | --- | --- |\n| `KAFKA_BROKERS` | `localhost:9092` | Broker address |\n| `ORDERS_TOPIC` | `orders.events` | Topic the consumer reads |\n| `DEAD_LETTER_TOPIC` | `orders.events-dlt` | Where failed records are parked |\n| `CONSUMER_GROUP` | `order-projector` | Consumer group for the orders topic |\n| `REPLAY_GROUP` | `dead-letter-replay` | Consumer group used by replay |\n| `MAX_ATTEMPTS` | `3` | Attempts per record for transient failures, including the first try |\n| `RETRY_BACKOFF_MS` | `1000` | Fixed wait between attempts |\n| `TRANSIENT_FAILURE_RATE` | `0` | Share of calls that fail on purpose, from 0 to 1, to exercise retries |\n| `REPLAY_IDLE_MS` | `10000` | Replay stops after this long with no records, the safety net for partitions with nothing left to send |\n| `PORT` | `8080` | HTTP port (.NET reads `DeadLetter__…` settings from `appsettings.json`) |\n\n## Stop the infrastructure\n\n```bash\ndocker compose down\n```\n";

const __vite_glob_0_1 = "name: dead-letter-queue\n\n# Local infrastructure shared by all four examples.\n#   kafka       the message broker (single node, KRaft mode, no ZooKeeper)\n#   topic-init  creates the orders.events topic and its dead-letter topic once the broker is healthy\n#\n# Start everything and wait for the health check:  docker compose up -d --wait\n\nservices:\n  kafka:\n    image: apache/kafka:3.9.0\n    ports:\n      - \"9092:9092\"   # the apps on your machine connect here\n    environment:\n      KAFKA_NODE_ID: 1\n      KAFKA_PROCESS_ROLES: broker,controller\n      KAFKA_LISTENERS: PLAINTEXT://:9092,INTERNAL://:29092,CONTROLLER://:9093\n      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092,INTERNAL://kafka:29092\n      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER\n      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,INTERNAL:PLAINTEXT\n      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093\n      KAFKA_INTER_BROKER_LISTENER_NAME: INTERNAL\n      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1\n      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0\n      CLUSTER_ID: MkU3OEVBNTcwNTJENDM2Qk\n    healthcheck:\n      test: [\"CMD-SHELL\", \"/opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server kafka:29092 > /dev/null 2>&1\"]\n      interval: 5s\n      timeout: 10s\n      retries: 30\n\n  topic-init:\n    image: apache/kafka:3.9.0\n    depends_on:\n      kafka:\n        condition: service_healthy\n    entrypoint: [\"/bin/sh\", \"-c\"]\n    command:\n      - |\n        /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:29092 --create --if-not-exists --topic orders.events --partitions 3\n        /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:29092 --create --if-not-exists --topic orders.events-dlt --partitions 3\n        echo \"topics ready\"\n";

const __vite_glob_0_2 = "namespace DeadLetterQueue.Config;\n\n// Bound from the \"DeadLetter\" section of appsettings.json. Each value can be overridden with an environment variable, such as DeadLetter__MaxAttempts.\npublic sealed class DeadLetterOptions\n{\n    public string BootstrapServers { get; set; } = \"localhost:9092\";\n    public string OrdersTopic { get; set; } = \"orders.events\";\n    public string DeadLetterTopic { get; set; } = \"orders.events-dlt\";\n    public string ConsumerGroup { get; set; } = \"order-projector\";\n    public string ReplayGroup { get; set; } = \"dead-letter-replay\";\n    public int MaxAttempts { get; set; } = 3;\n    public int RetryBackoffMs { get; set; } = 1000;\n    public double TransientFailureRate { get; set; } = 0;\n    public int ReplayIdleMs { get; set; } = 10000;\n}\n";

const __vite_glob_0_3 = "<Project Sdk=\"Microsoft.NET.Sdk.Web\">\n\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <RootNamespace>DeadLetterQueue</RootNamespace>\n  </PropertyGroup>\n\n  <ItemGroup>\n    <!-- Kafka producer and consumer. -->\n    <PackageReference Include=\"Confluent.Kafka\" Version=\"2.16.0\" />\n  </ItemGroup>\n\n</Project>\n";

const __vite_glob_0_4 = "namespace DeadLetterQueue.Models;\n\n// Permanent: the record is malformed, and a retry cannot fix it.\npublic sealed class InvalidEventException(string message) : Exception(message);\n\n// Transient: a dependency is slow or unavailable, and a retry may succeed.\npublic sealed class TransientFailureException(string message) : Exception(message);\n";

const __vite_glob_0_5 = "namespace DeadLetterQueue.Models;\n\n// One order event as it appears on the topic. OrderProjector checks each field before it is used.\npublic sealed record OrderEvent(string EventId, string OrderId, string Type, double Amount);\n";

const __vite_glob_0_6 = "using DeadLetterQueue.Config;\nusing DeadLetterQueue.Services;\n\nvar builder = WebApplication.CreateBuilder(args);\n\nbuilder.Services.AddOptions<DeadLetterOptions>().Bind(builder.Configuration.GetSection(\"DeadLetter\"));\nbuilder.Services.AddSingleton<KafkaPublisher>();\nbuilder.Services.AddSingleton<OrderProjector>();\nbuilder.Services.AddSingleton<DeadLetterWriter>();\nbuilder.Services.AddSingleton<ReplayService>();\nbuilder.Services.AddHostedService<OrderConsumer>();\n\nvar app = builder.Build();\n\n// Sends back everything parked in the dead-letter topic. Fix the cause first, or the records fail again and are parked again.\napp.MapPost(\"/replay\", async (ReplayService replay, CancellationToken ct) =>\n{\n    var replayed = await replay.ReplayAsync(ct);\n    return Results.Ok(new { replayed });\n});\n\napp.Run();\n";

const __vite_glob_0_7 = "using System.Text;\nusing Confluent.Kafka;\nusing DeadLetterQueue.Config;\nusing Microsoft.Extensions.Options;\n\nnamespace DeadLetterQueue.Services;\n\n// Parks a record that cannot be processed. The record keeps its key and raw value,\n// so a replay sends back exactly what arrived. The headers say why it failed.\npublic sealed class DeadLetterWriter(\n    IOptions<DeadLetterOptions> options,\n    KafkaPublisher publisher,\n    ILogger<DeadLetterWriter> logger)\n{\n    public Task ParkAsync(ConsumeResult<string?, string> result, Exception error, int attempts, CancellationToken ct)\n    {\n        var headers = new Headers\n        {\n            { \"dlq.original-topic\", Bytes(result.Topic) },\n            { \"dlq.original-partition\", Bytes(result.Partition.Value.ToString()) },\n            { \"dlq.original-offset\", Bytes(result.Offset.Value.ToString()) },\n            { \"dlq.consumer-group\", Bytes(options.Value.ConsumerGroup) },\n            { \"dlq.error-class\", Bytes(error.GetType().Name) },\n            { \"dlq.error-message\", Bytes(error.Message) },\n            { \"dlq.attempts\", Bytes(attempts.ToString()) },\n            { \"dlq.failed-at\", Bytes(DateTimeOffset.UtcNow.ToString(\"O\")) },\n        };\n\n        logger.LogWarning(\"Parking offset {Offset} of partition {Partition} after {Attempts} attempt(s): {Message}\",\n            result.Offset.Value, result.Partition.Value, attempts, error.Message);\n\n        return publisher.PublishAsync(options.Value.DeadLetterTopic, result.Message.Key, result.Message.Value, headers, ct);\n    }\n\n    private static byte[] Bytes(string text) => Encoding.UTF8.GetBytes(text);\n}\n";

const __vite_glob_0_8 = "using Confluent.Kafka;\nusing DeadLetterQueue.Config;\nusing Microsoft.Extensions.Options;\n\nnamespace DeadLetterQueue.Services;\n\n// One idempotent producer for the whole app. ProduceAsync returns once the broker has acknowledged the record, and throws if it could not.\npublic sealed class KafkaPublisher : IDisposable\n{\n    private readonly IProducer<string?, string> _producer;\n\n    public KafkaPublisher(IOptions<DeadLetterOptions> options)\n    {\n        var config = new ProducerConfig\n        {\n            BootstrapServers = options.Value.BootstrapServers,\n            EnableIdempotence = true,\n            Acks = Acks.All,\n        };\n        _producer = new ProducerBuilder<string?, string>(config).Build();\n    }\n\n    public async Task PublishAsync(string topic, string? key, string value, Headers? headers = null, CancellationToken ct = default)\n    {\n        await _producer.ProduceAsync(topic, new Message<string?, string> { Key = key, Value = value, Headers = headers }, ct);\n    }\n\n    public void Dispose() => _producer.Dispose();\n}\n";

const __vite_glob_0_9 = "using Confluent.Kafka;\nusing DeadLetterQueue.Config;\nusing DeadLetterQueue.Models;\nusing Microsoft.Extensions.Options;\n\nnamespace DeadLetterQueue.Services;\n\n// Reads the orders topic. Each record gets bounded attempts, then is parked if it still fails.\npublic sealed class OrderConsumer(\n    IOptions<DeadLetterOptions> options,\n    OrderProjector projector,\n    DeadLetterWriter deadLetters,\n    ILogger<OrderConsumer> logger) : BackgroundService\n{\n    // Consume blocks the thread, so the loop runs on its own worker thread.\n    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>\n        Task.Run(() => Run(stoppingToken), stoppingToken);\n\n    private void Run(CancellationToken stoppingToken)\n    {\n        var config = new ConsumerConfig\n        {\n            BootstrapServers = options.Value.BootstrapServers,\n            GroupId = options.Value.ConsumerGroup,\n            AutoOffsetReset = AutoOffsetReset.Earliest,\n            // Offsets are committed by hand, only after a record is applied or parked.\n            EnableAutoCommit = false,\n        };\n\n        using var consumer = new ConsumerBuilder<string?, string>(config).Build();\n        consumer.Subscribe(options.Value.OrdersTopic);\n        logger.LogInformation(\"Consumer started on {Topic}\", options.Value.OrdersTopic);\n\n        while (!stoppingToken.IsCancellationRequested)\n        {\n            ConsumeResult<string?, string> result;\n            try\n            {\n                result = consumer.Consume(stoppingToken);\n            }\n            catch (OperationCanceledException)\n            {\n                break;\n            }\n\n            // If parking fails, the exception stops the host instead of skipping the record. The record is read again on restart.\n            Handle(result, stoppingToken);\n            consumer.Commit(result);\n        }\n\n        consumer.Close();\n    }\n\n    private void Handle(ConsumeResult<string?, string> result, CancellationToken ct)\n    {\n        var attempts = 0;\n        while (true)\n        {\n            attempts++;\n            try\n            {\n                projector.Apply(result.Message.Value);\n                return;\n            }\n            catch (TransientFailureException error) when (attempts < options.Value.MaxAttempts)\n            {\n                logger.LogWarning(\"Attempt {Attempt} failed ({Message}). Retrying in {Backoff} ms.\",\n                    attempts, error.Message, options.Value.RetryBackoffMs);\n                Thread.Sleep(options.Value.RetryBackoffMs);\n            }\n            catch (Exception error)\n            {\n                // Invalid input skips the retries. A transient error lands here after the last attempt.\n                deadLetters.ParkAsync(result, error, attempts, ct).GetAwaiter().GetResult();\n                return;\n            }\n        }\n    }\n}\n";

const __vite_glob_0_10 = "using System.Collections.Concurrent;\nusing System.Text.Json;\nusing DeadLetterQueue.Config;\nusing DeadLetterQueue.Models;\nusing Microsoft.Extensions.Options;\n\nnamespace DeadLetterQueue.Services;\n\n// Applies order events to a read model. Bad input is permanent. A slow store is transient.\npublic sealed class OrderProjector(IOptions<DeadLetterOptions> options, ILogger<OrderProjector> logger)\n{\n    private readonly ConcurrentDictionary<string, string> _statusByOrder = new();\n    private readonly ConcurrentDictionary<string, bool> _appliedEvents = new();\n    private readonly double _transientFailureRate = options.Value.TransientFailureRate;\n\n    public void Apply(string raw)\n    {\n        var evt = Parse(raw);\n\n        // A redelivered or replayed event must not change the state twice.\n        if (_appliedEvents.ContainsKey(evt.EventId))\n        {\n            logger.LogInformation(\"Event {EventId} already applied, skipping\", evt.EventId);\n            return;\n        }\n\n        // Stands in for a slow database or downstream service.\n        if (Random.Shared.NextDouble() < _transientFailureRate)\n        {\n            throw new TransientFailureException($\"read model timed out for order {evt.OrderId}\");\n        }\n\n        _statusByOrder[evt.OrderId] = evt.Type;\n        _appliedEvents[evt.EventId] = true;\n        logger.LogInformation(\"Order {OrderId} is now {Type} (event {EventId})\", evt.OrderId, evt.Type, evt.EventId);\n    }\n\n    private static OrderEvent Parse(string raw)\n    {\n        using var document = ParseJson(raw);\n        var root = document.RootElement;\n        if (root.ValueKind != JsonValueKind.Object)\n        {\n            throw new InvalidEventException(\"payload is not a JSON object\");\n        }\n\n        return new OrderEvent(\n            EventId: Text(root, \"eventId\"),\n            OrderId: Text(root, \"orderId\"),\n            Type: Text(root, \"type\"),\n            Amount: Number(root, \"amount\"));\n    }\n\n    private static JsonDocument ParseJson(string raw)\n    {\n        try\n        {\n            return JsonDocument.Parse(raw);\n        }\n        catch (JsonException)\n        {\n            throw new InvalidEventException(\"payload is not valid JSON\");\n        }\n    }\n\n    private static string Text(JsonElement root, string name)\n    {\n        if (root.TryGetProperty(name, out var value)\n            && value.ValueKind == JsonValueKind.String\n            && !string.IsNullOrWhiteSpace(value.GetString()))\n        {\n            return value.GetString()!;\n        }\n        throw new InvalidEventException($\"missing {name}\");\n    }\n\n    private static double Number(JsonElement root, string name)\n    {\n        if (root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number)\n        {\n            return value.GetDouble();\n        }\n        throw new InvalidEventException(\"amount must be a number\");\n    }\n}\n";

const __vite_glob_0_11 = "using System.Text;\nusing Confluent.Kafka;\nusing DeadLetterQueue.Config;\nusing Microsoft.Extensions.Options;\n\nnamespace DeadLetterQueue.Services;\n\n// Sends parked records back to the topic they came from.\n//\n// The replay takes a snapshot of the dead-letter topic first: the high-water mark of each partition.\n// It processes only the records before those offsets, so a record parked during the replay waits for the next one.\npublic sealed class ReplayService(\n    IOptions<DeadLetterOptions> options,\n    KafkaPublisher publisher,\n    ILogger<ReplayService> logger)\n{\n    public async Task<int> ReplayAsync(CancellationToken ct)\n    {\n        var config = new ConsumerConfig\n        {\n            BootstrapServers = options.Value.BootstrapServers,\n            GroupId = options.Value.ReplayGroup,\n            AutoOffsetReset = AutoOffsetReset.Earliest,\n            EnableAutoCommit = false,\n        };\n\n        using var consumer = new ConsumerBuilder<string?, string>(config).Build();\n        var timeout = TimeSpan.FromSeconds(10);\n\n        // The snapshot: the offset the next record of each partition will get.\n        var topic = consumer.GetMetadata(timeout).Topics.Single(t => t.Topic == options.Value.DeadLetterTopic);\n        var ends = new Dictionary<int, long>();\n        foreach (var partition in topic.Partitions)\n        {\n            var watermarks = consumer.QueryWatermarkOffsets(new TopicPartition(topic.Topic, partition.PartitionId), timeout);\n            ends[partition.PartitionId] = watermarks.High.Value;\n        }\n\n        var pending = ends.Where(end => end.Value > 0).Select(end => end.Key).ToHashSet();\n        if (pending.Count == 0)\n        {\n            return 0;\n        }\n\n        consumer.Subscribe(options.Value.DeadLetterTopic);\n        var idle = TimeSpan.FromMilliseconds(options.Value.ReplayIdleMs);\n        var replayed = 0;\n\n        // The loop ends when every partition has reached its snapshot end, or when the topic has been quiet for the idle time.\n        while (pending.Count > 0)\n        {\n            var result = consumer.Consume(idle);\n            if (result is null)\n            {\n                break;\n            }\n\n            var partition = result.Partition.Value;\n            var end = ends[partition];\n            if (result.Offset.Value >= end)\n            {\n                // Parked after the snapshot. Leave it uncommitted for the next replay.\n                pending.Remove(partition);\n                continue;\n            }\n\n            var target = Encoding.UTF8.GetString(result.Message.Headers.GetLastBytes(\"dlq.original-topic\"));\n            await publisher.PublishAsync(target, result.Message.Key, result.Message.Value, ct: ct);\n            consumer.Commit(result);\n            replayed++;\n\n            if (result.Offset.Value + 1 >= end)\n            {\n                pending.Remove(partition);\n            }\n        }\n\n        logger.LogInformation(\"Replayed {Count} record(s) to their original topics\", replayed);\n        return replayed;\n    }\n}\n";

const __vite_glob_0_12 = "{\n  \"Logging\": {\n    \"LogLevel\": {\n      \"Default\": \"Information\",\n      \"Microsoft.AspNetCore\": \"Warning\"\n    }\n  },\n  \"urls\": \"http://localhost:8080\",\n  \"DeadLetter\": {\n    \"BootstrapServers\": \"localhost:9092\",\n    \"OrdersTopic\": \"orders.events\",\n    \"DeadLetterTopic\": \"orders.events-dlt\",\n    \"ConsumerGroup\": \"order-projector\",\n    \"ReplayGroup\": \"dead-letter-replay\",\n    \"MaxAttempts\": 3,\n    \"RetryBackoffMs\": 1000,\n    \"TransientFailureRate\": 0,\n    \"ReplayIdleMs\": 10000\n  }\n}\n";

const __vite_glob_0_13 = "{\n  \"name\": \"dead-letter-queue-node\",\n  \"version\": \"1.0.0\",\n  \"private\": true,\n  \"description\": \"Bounded retries, a dead-letter topic and replay with kafkajs\",\n  \"type\": \"module\",\n  \"engines\": {\n    \"node\": \">=22\"\n  },\n  \"scripts\": {\n    \"start\": \"node src/index.js\"\n  },\n  \"dependencies\": {\n    \"kafkajs\": \"^2.2.4\"\n  }\n}\n";

const __vite_glob_0_14 = "// Settings come from environment variables, with defaults for the local Docker Compose setup.\nexport const config = {\n  port: Number(process.env.PORT ?? 8080),\n  kafka: {\n    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),\n    clientId: 'dead-letter-queue-node',\n    ordersTopic: process.env.ORDERS_TOPIC ?? 'orders.events',\n    deadLetterTopic: process.env.DEAD_LETTER_TOPIC ?? 'orders.events-dlt',\n    consumerGroup: process.env.CONSUMER_GROUP ?? 'order-projector',\n    replayGroup: process.env.REPLAY_GROUP ?? 'dead-letter-replay',\n  },\n  retry: {\n    // Total attempts for a transient failure, including the first try.\n    maxAttempts: Number(process.env.MAX_ATTEMPTS ?? 3),\n    backoffMs: Number(process.env.RETRY_BACKOFF_MS ?? 1000),\n  },\n  // Share of read-model calls that fail on purpose, from 0 to 1, so you can watch the retries.\n  transientFailureRate: Number(process.env.TRANSIENT_FAILURE_RATE ?? 0),\n  replayIdleMs: Number(process.env.REPLAY_IDLE_MS ?? 10000),\n};\n";

const __vite_glob_0_15 = "import { config } from './config.js';\nimport { kafka } from './kafka.js';\nimport { InvalidEventError } from './errors.js';\nimport { applyEvent } from './projector.js';\nimport { parkRecord } from './dead-letter.js';\n\nconst consumer = kafka.consumer({ groupId: config.kafka.consumerGroup });\n\nexport async function startConsumer() {\n  await consumer.connect();\n  await consumer.subscribe({ topic: config.kafka.ordersTopic, fromBeginning: true });\n\n  // kafkajs waits for eachMessage to resolve before it commits that offset.\n  // It handles one message at a time per partition, so a partition's records keep their order.\n  await consumer.run({\n    eachMessage: async ({ topic, partition, message }) => {\n      await handleWithRetries(topic, partition, message);\n    },\n  });\n\n  console.log(`Consumer started on ${config.kafka.ordersTopic}`);\n}\n\nasync function handleWithRetries(topic, partition, message) {\n  const raw = message.value.toString();\n\n  for (let attempt = 1; ; attempt++) {\n    try {\n      applyEvent(raw);\n      return;\n    } catch (error) {\n      // Invalid input skips the retries. A transient error gets a bounded number of attempts.\n      const transient = !(error instanceof InvalidEventError);\n      if (transient && attempt < config.retry.maxAttempts) {\n        console.warn(`Attempt ${attempt} failed (${error.message}). Retrying in ${config.retry.backoffMs} ms.`);\n        await sleep(config.retry.backoffMs);\n        continue;\n      }\n\n      // Park the record and return, so the partition moves on. If the park fails, the error\n      // propagates and kafkajs redelivers the record instead of skipping it.\n      console.error(`Parking offset ${message.offset} after ${attempt} attempt(s): ${error.message}`);\n      await parkRecord(topic, partition, message, error, attempt);\n      return;\n    }\n  }\n}\n\nfunction sleep(ms) {\n  return new Promise(resolve => setTimeout(resolve, ms));\n}\n";

const __vite_glob_0_16 = "import { config } from './config.js';\nimport { producer } from './kafka.js';\n\n// Parks a record that could not be processed. The key and raw value are copied unchanged,\n// so a replay sends back exactly what arrived. The headers say what failed and how often.\nexport async function parkRecord(topic, partition, message, error, attempts) {\n  await producer.send({\n    topic: config.kafka.deadLetterTopic,\n    messages: [\n      {\n        key: message.key,\n        value: message.value,\n        headers: {\n          'dlq.original-topic': topic,\n          'dlq.original-partition': String(partition),\n          'dlq.original-offset': message.offset,\n          'dlq.consumer-group': config.kafka.consumerGroup,\n          'dlq.error-class': error.name,\n          'dlq.error-message': error.message,\n          'dlq.attempts': String(attempts),\n          'dlq.failed-at': new Date().toISOString(),\n        },\n      },\n    ],\n  });\n}\n";

const __vite_glob_0_17 = "// Permanent: the record is malformed. A retry cannot fix it, so it goes straight to the dead-letter topic.\nexport class InvalidEventError extends Error {\n  constructor(message) {\n    super(message);\n    this.name = 'InvalidEventError';\n  }\n}\n\n// Transient: a dependency is slow or unavailable. A retry may succeed.\nexport class TransientFailureError extends Error {\n  constructor(message) {\n    super(message);\n    this.name = 'TransientFailureError';\n  }\n}\n";

const __vite_glob_0_18 = "import http from 'node:http';\nimport { config } from './config.js';\nimport { producer } from './kafka.js';\nimport { startConsumer } from './consumer.js';\nimport { replayDeadLetters } from './replay.js';\n\nawait producer.connect();\nawait startConsumer();\n\nlet replaying = false;\n\nconst server = http.createServer(async (req, res) => {\n  if (req.method === 'POST' && req.url === '/replay') {\n    if (replaying) {\n      return send(res, 409, { error: 'a replay is already running' });\n    }\n    replaying = true;\n    try {\n      // Fix the cause before you replay. A record that still fails is parked again.\n      const replayed = await replayDeadLetters();\n      return send(res, 200, { replayed });\n    } catch (error) {\n      return send(res, 500, { error: error.message });\n    } finally {\n      replaying = false;\n    }\n  }\n  return send(res, 404, { error: 'not found' });\n});\n\nserver.listen(config.port, () => {\n  console.log(`Listening on port ${config.port}`);\n});\n\nfunction send(res, status, body) {\n  res.writeHead(status, { 'content-type': 'application/json' });\n  res.end(JSON.stringify(body));\n}\n";

const __vite_glob_0_19 = "import { Kafka, logLevel } from 'kafkajs';\nimport { config } from './config.js';\n\nexport const kafka = new Kafka({\n  clientId: config.kafka.clientId,\n  brokers: config.kafka.brokers,\n  logLevel: logLevel.WARN,\n});\n\n// Idempotent producer: a retried send does not write the same record twice.\n// One producer serves the dead-letter writes and the replay.\nexport const producer = kafka.producer({ idempotent: true, maxInFlightRequests: 1 });\n";

const __vite_glob_0_20 = "import { config } from './config.js';\nimport { InvalidEventError, TransientFailureError } from './errors.js';\n\n// The read model keeps the latest status of each order. Applied event IDs are remembered,\n// so a redelivered or replayed event is skipped instead of applied twice.\nconst statusByOrder = new Map();\nconst appliedEvents = new Set();\n\nexport function parseEvent(raw) {\n  let event;\n  try {\n    event = JSON.parse(raw);\n  } catch {\n    throw new InvalidEventError('payload is not valid JSON');\n  }\n\n  if (typeof event !== 'object' || event === null || Array.isArray(event)) {\n    throw new InvalidEventError('payload is not a JSON object');\n  }\n  for (const field of ['eventId', 'orderId', 'type']) {\n    if (typeof event[field] !== 'string' || event[field].trim() === '') {\n      throw new InvalidEventError(`missing ${field}`);\n    }\n  }\n  if (typeof event.amount !== 'number') {\n    throw new InvalidEventError('amount must be a number');\n  }\n  return event;\n}\n\nexport function applyEvent(raw) {\n  const event = parseEvent(raw);\n\n  if (appliedEvents.has(event.eventId)) {\n    console.log(`Event ${event.eventId} already applied, skipping`);\n    return;\n  }\n\n  // Stands in for a slow database or downstream service.\n  if (Math.random() < config.transientFailureRate) {\n    throw new TransientFailureError(`read model timed out for order ${event.orderId}`);\n  }\n\n  statusByOrder.set(event.orderId, event.type);\n  appliedEvents.add(event.eventId);\n  console.log(`Order ${event.orderId} is now ${event.type} (event ${event.eventId})`);\n}\n";

const __vite_glob_0_21 = "import { config } from './config.js';\nimport { kafka, producer } from './kafka.js';\n\n// Sends parked records back to the topic they came from.\n//\n// The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.\n// It processes only the records before those offsets. A record parked while the replay runs is\n// left alone and waits for the next replay, so the replay cannot feed its own output back into itself.\nexport async function replayDeadLetters() {\n  const ends = await endOffsets(config.kafka.deadLetterTopic);\n  const pending = new Set([...ends].filter(([, end]) => end > 0).map(([partition]) => partition));\n  if (pending.size === 0) {\n    return 0;\n  }\n\n  const consumer = kafka.consumer({ groupId: config.kafka.replayGroup });\n  await consumer.connect();\n  await consumer.subscribe({ topic: config.kafka.deadLetterTopic, fromBeginning: true });\n\n  let replayed = 0;\n  let finish;\n  const finished = new Promise(resolve => {\n    finish = resolve;\n  });\n  // Safety net: a partition whose records were all committed earlier sends nothing, so stop after a quiet period.\n  let idle = setTimeout(finish, config.replayIdleMs);\n\n  await consumer.run({\n    // Offsets are committed by hand, one record at a time, after the send succeeds.\n    autoCommit: false,\n    eachMessage: async ({ topic, partition, message }) => {\n      const offset = Number(message.offset);\n      const end = ends.get(partition) ?? 0;\n\n      if (offset >= end) {\n        // Parked after the snapshot. Leave it uncommitted for the next replay.\n        pending.delete(partition);\n        if (pending.size === 0) finish();\n        return;\n      }\n\n      clearTimeout(idle);\n      await producer.send({\n        topic: originalTopic(message),\n        messages: [{ key: message.key, value: message.value }],\n      });\n      await consumer.commitOffsets([{ topic, partition, offset: String(offset + 1) }]);\n      replayed += 1;\n\n      if (offset + 1 >= end) pending.delete(partition);\n      if (pending.size === 0) finish();\n      else idle = setTimeout(finish, config.replayIdleMs);\n    },\n  });\n\n  await finished;\n  clearTimeout(idle);\n  await consumer.disconnect();\n  return replayed;\n}\n\n// The end offset of each partition: the offset the next record will get.\nasync function endOffsets(topic) {\n  const admin = kafka.admin();\n  await admin.connect();\n  try {\n    const partitions = await admin.fetchTopicOffsets(topic);\n    return new Map(partitions.map(({ partition, high }) => [partition, Number(high)]));\n  } finally {\n    await admin.disconnect();\n  }\n}\n\nfunction originalTopic(message) {\n  const header = message.headers?.['dlq.original-topic'];\n  if (!header) {\n    throw new Error('Record has no dlq.original-topic header');\n  }\n  return header.toString();\n}\n";

const __vite_glob_0_22 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n  <modelVersion>4.0.0</modelVersion>\n\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.5.16</version>\n    <relativePath/>\n  </parent>\n\n  <groupId>com.example</groupId>\n  <artifactId>dead-letter-queue-webflux</artifactId>\n  <version>0.0.1-SNAPSHOT</version>\n  <name>dead-letter-queue-webflux</name>\n  <description>Bounded retries and a dead-letter topic with Spring WebFlux and Reactor Kafka</description>\n\n  <properties>\n    <java.version>21</java.version>\n    <reactor-kafka.version>1.3.25</reactor-kafka.version>\n  </properties>\n\n  <dependencies>\n    <!-- Non-blocking HTTP server. -->\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-webflux</artifactId>\n    </dependency>\n\n    <!-- Reactive Kafka receiver and sender (Reactor types end to end). -->\n    <dependency>\n      <groupId>io.projectreactor.kafka</groupId>\n      <artifactId>reactor-kafka</artifactId>\n      <version>${reactor-kafka.version}</version>\n    </dependency>\n  </dependencies>\n\n  <build>\n    <plugins>\n      <plugin>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-maven-plugin</artifactId>\n      </plugin>\n    </plugins>\n  </build>\n</project>\n";

const __vite_glob_0_23 = "package com.example.dlq;\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class DeadLetterQueueApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(DeadLetterQueueApplication.class, args);\n    }\n}\n";

const __vite_glob_0_24 = "package com.example.dlq.config;\n\nimport org.apache.kafka.clients.consumer.ConsumerConfig;\nimport org.apache.kafka.clients.producer.ProducerConfig;\nimport org.apache.kafka.common.serialization.StringDeserializer;\nimport org.apache.kafka.common.serialization.StringSerializer;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport reactor.kafka.receiver.ReceiverOptions;\nimport reactor.kafka.sender.KafkaSender;\nimport reactor.kafka.sender.SenderOptions;\n\nimport java.time.Duration;\nimport java.util.HashMap;\nimport java.util.List;\nimport java.util.Map;\n\n@Configuration\npublic class KafkaConfig {\n\n    // One idempotent sender for the whole app. Every send returns a Mono and does not block a thread.\n    @Bean\n    public KafkaSender<String, String> kafkaSender(@Value(\"${dlq.bootstrap-servers}\") String bootstrapServers) {\n        Map<String, Object> props = new HashMap<>();\n        props.put(ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);\n        props.put(ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class);\n        props.put(ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class);\n        props.put(ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);\n        return KafkaSender.create(SenderOptions.<String, String>create(props));\n    }\n\n    // Receiver options for one consumer group and one topic. The consumer and the replay each build their own.\n    public static ReceiverOptions<String, String> receiverOptions(String bootstrapServers, String group, String topic) {\n        Map<String, Object> props = new HashMap<>();\n        props.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);\n        props.put(ConsumerConfig.GROUP_ID_CONFIG, group);\n        props.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);\n        props.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);\n        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, \"earliest\");\n        return ReceiverOptions.<String, String>create(props)\n                .subscription(List.of(topic))\n                // Commit each acknowledged offset right away, so a finished replay leaves no progress unsaved.\n                .commitInterval(Duration.ZERO)\n                .commitBatchSize(0);\n    }\n}\n";

const __vite_glob_0_25 = "package com.example.dlq.model;\n\n/** One order event as it appears on the topic. */\npublic record OrderEvent(String eventId, String orderId, String type, double amount) {\n}\n";

const __vite_glob_0_26 = "package com.example.dlq.service;\n\nimport org.apache.kafka.clients.producer.ProducerRecord;\nimport org.apache.kafka.common.header.Headers;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.stereotype.Service;\nimport reactor.core.publisher.Mono;\nimport reactor.kafka.receiver.ReceiverRecord;\n\nimport java.nio.charset.StandardCharsets;\nimport java.time.Instant;\n\n/**\n * Parks a record that cannot be processed. The record keeps its key and raw value,\n * so a replay sends back exactly what arrived. The headers say why it failed.\n */\n@Service\npublic class DeadLetterQueue {\n\n    private static final Logger log = LoggerFactory.getLogger(DeadLetterQueue.class);\n\n    private final KafkaPublisher publisher;\n    private final String deadLetterTopic;\n    private final String consumerGroup;\n\n    public DeadLetterQueue(KafkaPublisher publisher,\n                           @Value(\"${dlq.dead-letter-topic}\") String deadLetterTopic,\n                           @Value(\"${dlq.consumer-group}\") String consumerGroup) {\n        this.publisher = publisher;\n        this.deadLetterTopic = deadLetterTopic;\n        this.consumerGroup = consumerGroup;\n    }\n\n    public Mono<Void> park(ReceiverRecord<String, String> record, Throwable error, int attempts) {\n        ProducerRecord<String, String> deadLetter =\n                new ProducerRecord<>(deadLetterTopic, record.key(), record.value());\n        Headers headers = deadLetter.headers();\n        headers.add(\"dlq.original-topic\", bytes(record.topic()));\n        headers.add(\"dlq.original-partition\", bytes(String.valueOf(record.partition())));\n        headers.add(\"dlq.original-offset\", bytes(String.valueOf(record.offset())));\n        headers.add(\"dlq.consumer-group\", bytes(consumerGroup));\n        headers.add(\"dlq.error-class\", bytes(error.getClass().getName()));\n        headers.add(\"dlq.error-message\", bytes(String.valueOf(error.getMessage())));\n        headers.add(\"dlq.attempts\", bytes(String.valueOf(attempts)));\n        headers.add(\"dlq.failed-at\", bytes(Instant.now().toString()));\n\n        log.warn(\"Parking offset {} of partition {} after {} attempt(s): {}\",\n                record.offset(), record.partition(), attempts, error.getMessage());\n        return publisher.publish(deadLetter);\n    }\n\n    private static byte[] bytes(String value) {\n        return value.getBytes(StandardCharsets.UTF_8);\n    }\n}\n";

const __vite_glob_0_27 = "package com.example.dlq.service;\n\nimport org.apache.kafka.clients.producer.ProducerRecord;\nimport org.springframework.stereotype.Service;\nimport reactor.core.publisher.Mono;\nimport reactor.kafka.sender.KafkaSender;\nimport reactor.kafka.sender.SenderRecord;\n\n/** Sends one record and completes when the broker has acknowledged it. */\n@Service\npublic class KafkaPublisher {\n\n    private final KafkaSender<String, String> sender;\n\n    public KafkaPublisher(KafkaSender<String, String> sender) {\n        this.sender = sender;\n    }\n\n    public Mono<Void> publish(ProducerRecord<String, String> record) {\n        return sender.send(Mono.just(SenderRecord.create(record, null)))\n                // Reactor Kafka reports a failed send in the result, not as an error signal, so check it here.\n                .flatMap(result -> result.exception() == null\n                        ? Mono.<Void>empty()\n                        : Mono.<Void>error(result.exception()))\n                .then();\n    }\n}\n";

const __vite_glob_0_28 = "package com.example.dlq.service;\n\nimport com.example.dlq.config.KafkaConfig;\nimport jakarta.annotation.PreDestroy;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.boot.context.event.ApplicationReadyEvent;\nimport org.springframework.context.event.EventListener;\nimport org.springframework.stereotype.Service;\nimport reactor.core.Disposable;\nimport reactor.core.publisher.Mono;\nimport reactor.kafka.receiver.KafkaReceiver;\nimport reactor.kafka.receiver.ReceiverRecord;\nimport reactor.util.retry.Retry;\n\nimport java.time.Duration;\nimport java.util.concurrent.atomic.AtomicInteger;\nimport java.util.concurrent.atomic.AtomicReference;\n\n/** Reads the orders topic. Each record gets bounded attempts, then is parked if it still fails. */\n@Service\npublic class OrderConsumer {\n\n    private static final Logger log = LoggerFactory.getLogger(OrderConsumer.class);\n\n    private final KafkaReceiver<String, String> receiver;\n    private final OrderProjector projector;\n    private final DeadLetterQueue deadLetters;\n    private final long maxAttempts;\n    private final Duration backoff;\n    private final AtomicReference<Disposable> subscription = new AtomicReference<>();\n\n    public OrderConsumer(OrderProjector projector, DeadLetterQueue deadLetters,\n                         @Value(\"${dlq.bootstrap-servers}\") String bootstrapServers,\n                         @Value(\"${dlq.consumer-group}\") String consumerGroup,\n                         @Value(\"${dlq.orders-topic}\") String ordersTopic,\n                         @Value(\"${dlq.max-attempts}\") long maxAttempts,\n                         @Value(\"${dlq.retry-backoff-ms}\") long backoffMs) {\n        this.receiver = KafkaReceiver.create(KafkaConfig.receiverOptions(bootstrapServers, consumerGroup, ordersTopic));\n        this.projector = projector;\n        this.deadLetters = deadLetters;\n        this.maxAttempts = maxAttempts;\n        this.backoff = Duration.ofMillis(backoffMs);\n    }\n\n    @EventListener(ApplicationReadyEvent.class)\n    public void start() {\n        // concatMap handles one record at a time. A record is applied or parked before the next one starts,\n        // so the records of one partition keep their order.\n        subscription.set(receiver.receive()\n                .concatMap(this::handle)\n                .subscribe(record -> { }, error -> log.error(\"Consumer stopped: {}\", error.getMessage())));\n        log.info(\"Consumer started\");\n    }\n\n    @PreDestroy\n    public void stop() {\n        Disposable current = subscription.get();\n        if (current != null) {\n            current.dispose();\n        }\n    }\n\n    private Mono<Void> handle(ReceiverRecord<String, String> record) {\n        AtomicInteger attempts = new AtomicInteger();\n        return Mono.defer(() -> {\n                    attempts.incrementAndGet();\n                    return projector.apply(record.value());\n                })\n                .retryWhen(Retry.fixedDelay(maxAttempts - 1, backoff)\n                        // Invalid input is permanent, so it is never retried.\n                        .filter(error -> !(error instanceof OrderProjector.InvalidEventException))\n                        // After the last attempt, pass on the original error, not a RetryExhaustedException.\n                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()))\n                // If parking fails too, the error ends the stream. Nothing is skipped, and the record is read again on restart.\n                .onErrorResume(error -> deadLetters.park(record, error, attempts.get()))\n                .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge()));\n    }\n}\n";

const __vite_glob_0_29 = "package com.example.dlq.service;\n\nimport com.example.dlq.model.OrderEvent;\nimport com.fasterxml.jackson.core.JsonProcessingException;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport com.fasterxml.jackson.databind.ObjectMapper;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.stereotype.Service;\nimport reactor.core.publisher.Mono;\n\nimport java.util.Set;\nimport java.util.concurrent.ConcurrentHashMap;\nimport java.util.concurrent.ThreadLocalRandom;\n\n/**\n * Applies order events to a read model. Bad input is permanent and fails at once.\n * A slow store is transient, and the consumer retries it.\n */\n@Service\npublic class OrderProjector {\n\n    private static final Logger log = LoggerFactory.getLogger(OrderProjector.class);\n\n    private final ObjectMapper objectMapper;\n    private final double transientFailureRate;\n    private final Set<String> appliedEvents = ConcurrentHashMap.newKeySet();\n\n    public OrderProjector(ObjectMapper objectMapper,\n                          @Value(\"${dlq.transient-failure-rate}\") double transientFailureRate) {\n        this.objectMapper = objectMapper;\n        this.transientFailureRate = transientFailureRate;\n    }\n\n    /** Completes when the event is applied or was already applied. Fails with one of the two exception types below. */\n    public Mono<Void> apply(String raw) {\n        return Mono.fromCallable(() -> parse(raw))\n                .flatMap(event -> {\n                    if (appliedEvents.contains(event.eventId())) {\n                        log.info(\"Event {} already applied, skipping\", event.eventId());\n                        return Mono.<Void>empty();\n                    }\n                    // Stands in for a slow database or downstream service.\n                    if (ThreadLocalRandom.current().nextDouble() < transientFailureRate) {\n                        return Mono.<Void>error(new TransientFailureException(\n                                \"read model timed out for order \" + event.orderId()));\n                    }\n                    appliedEvents.add(event.eventId());\n                    log.info(\"Order {} is now {} (event {})\", event.orderId(), event.type(), event.eventId());\n                    return Mono.<Void>empty();\n                });\n    }\n\n    private OrderEvent parse(String raw) {\n        JsonNode node = readObject(raw);\n        String eventId = text(node, \"eventId\");\n        String orderId = text(node, \"orderId\");\n        String type = text(node, \"type\");\n        JsonNode amount = node.get(\"amount\");\n        if (amount == null || !amount.isNumber()) {\n            throw new InvalidEventException(\"amount must be a number\");\n        }\n        return new OrderEvent(eventId, orderId, type, amount.asDouble());\n    }\n\n    private JsonNode readObject(String raw) {\n        JsonNode node;\n        try {\n            node = objectMapper.readTree(raw);\n        } catch (JsonProcessingException e) {\n            throw new InvalidEventException(\"payload is not valid JSON\");\n        }\n        if (node == null || !node.isObject()) {\n            throw new InvalidEventException(\"payload is not a JSON object\");\n        }\n        return node;\n    }\n\n    private static String text(JsonNode node, String field) {\n        JsonNode value = node.get(field);\n        if (value == null || !value.isTextual() || value.asText().isBlank()) {\n            throw new InvalidEventException(\"missing \" + field);\n        }\n        return value.asText();\n    }\n\n    /** Permanent: the record is malformed, and a retry cannot fix it. */\n    public static class InvalidEventException extends RuntimeException {\n        public InvalidEventException(String message) {\n            super(message);\n        }\n    }\n\n    /** Transient: a dependency is slow or unavailable, and a retry may succeed. */\n    public static class TransientFailureException extends RuntimeException {\n        public TransientFailureException(String message) {\n            super(message);\n        }\n    }\n}\n";

const __vite_glob_0_30 = "package com.example.dlq.service;\n\nimport com.example.dlq.config.KafkaConfig;\nimport org.apache.kafka.clients.admin.AdminClient;\nimport org.apache.kafka.clients.admin.AdminClientConfig;\nimport org.apache.kafka.clients.admin.OffsetSpec;\nimport org.apache.kafka.clients.admin.TopicDescription;\nimport org.apache.kafka.clients.producer.ProducerRecord;\nimport org.apache.kafka.common.TopicPartition;\nimport org.apache.kafka.common.TopicPartitionInfo;\nimport org.apache.kafka.common.header.Header;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.stereotype.Service;\nimport reactor.core.publisher.Mono;\nimport reactor.core.scheduler.Schedulers;\nimport reactor.kafka.receiver.KafkaReceiver;\nimport reactor.kafka.receiver.ReceiverRecord;\n\nimport java.nio.charset.StandardCharsets;\nimport java.time.Duration;\nimport java.util.HashMap;\nimport java.util.HashSet;\nimport java.util.List;\nimport java.util.Map;\nimport java.util.Set;\nimport java.util.concurrent.TimeoutException;\n\n/**\n * Sends parked records back to the topic they came from.\n *\n * The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.\n * It processes only the records before those offsets, so a record parked during the replay waits for the next one.\n */\n@Service\npublic class ReplayService {\n\n    private final KafkaPublisher publisher;\n    private final String bootstrapServers;\n    private final String deadLetterTopic;\n    private final String replayGroup;\n    private final Duration idle;\n\n    public ReplayService(KafkaPublisher publisher,\n                         @Value(\"${dlq.bootstrap-servers}\") String bootstrapServers,\n                         @Value(\"${dlq.dead-letter-topic}\") String deadLetterTopic,\n                         @Value(\"${dlq.replay-group}\") String replayGroup,\n                         @Value(\"${dlq.replay-idle-ms}\") long idleMs) {\n        this.publisher = publisher;\n        this.bootstrapServers = bootstrapServers;\n        this.deadLetterTopic = deadLetterTopic;\n        this.replayGroup = replayGroup;\n        this.idle = Duration.ofMillis(idleMs);\n    }\n\n    /** Completes with the number of records sent back. */\n    public Mono<Integer> replay() {\n        return endOffsets().flatMap(ends -> {\n            Set<Integer> pending = new HashSet<>();\n            ends.forEach((partition, end) -> {\n                if (end > 0) {\n                    pending.add(partition);\n                }\n            });\n            if (pending.isEmpty()) {\n                return Mono.just(0);\n            }\n\n            KafkaReceiver<String, String> receiver =\n                    KafkaReceiver.create(KafkaConfig.receiverOptions(bootstrapServers, replayGroup, deadLetterTopic));\n\n            return receiver.receive()\n                    // Ends the replay when the topic has been quiet for the idle time. This covers partitions\n                    // whose records were all committed by an earlier replay.\n                    .timeout(idle)\n                    // Stops reading once every partition has reached its snapshot end.\n                    .takeWhile(record -> !pending.isEmpty())\n                    .concatMap(record -> {\n                        int partition = record.partition();\n                        long end = ends.getOrDefault(partition, 0L);\n                        if (record.offset() >= end) {\n                            // Parked after the snapshot. Leave it uncommitted for the next replay.\n                            pending.remove(partition);\n                            return Mono.<Integer>empty();\n                        }\n                        return publisher.publish(originalRecord(record))\n                                .then(Mono.fromRunnable(() -> {\n                                    record.receiverOffset().acknowledge();\n                                    if (record.offset() + 1 >= end) {\n                                        pending.remove(partition);\n                                    }\n                                }))\n                                .thenReturn(1);\n                    })\n                    .onErrorResume(TimeoutException.class, error -> Mono.empty())\n                    .reduce(0, Integer::sum);\n        });\n    }\n\n    // The end offset of each partition: the offset the next record will get. Admin calls block, so they run on a bounded elastic thread.\n    private Mono<Map<Integer, Long>> endOffsets() {\n        return Mono.fromCallable(() -> {\n            Map<String, Object> props = Map.of(AdminClientConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);\n            try (AdminClient admin = AdminClient.create(props)) {\n                TopicDescription description = admin.describeTopics(List.of(deadLetterTopic))\n                        .allTopicNames().get().get(deadLetterTopic);\n\n                Map<TopicPartition, OffsetSpec> request = new HashMap<>();\n                for (TopicPartitionInfo partition : description.partitions()) {\n                    request.put(new TopicPartition(deadLetterTopic, partition.partition()), OffsetSpec.latest());\n                }\n\n                Map<Integer, Long> ends = new HashMap<>();\n                admin.listOffsets(request).all().get()\n                        .forEach((partition, info) -> ends.put(partition.partition(), info.offset()));\n                return ends;\n            }\n        }).subscribeOn(Schedulers.boundedElastic());\n    }\n\n    // The same key and raw value, sent back to the topic named in the header.\n    private static ProducerRecord<String, String> originalRecord(ReceiverRecord<String, String> record) {\n        Header header = record.headers().lastHeader(\"dlq.original-topic\");\n        if (header == null) {\n            throw new IllegalStateException(\"Record has no dlq.original-topic header\");\n        }\n        String topic = new String(header.value(), StandardCharsets.UTF_8);\n        return new ProducerRecord<>(topic, record.key(), record.value());\n    }\n}\n";

const __vite_glob_0_31 = "package com.example.dlq.web;\n\nimport com.example.dlq.service.ReplayService;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RestController;\nimport reactor.core.publisher.Mono;\n\nimport java.util.Map;\n\n@RestController\npublic class ReplayController {\n\n    private final ReplayService replayService;\n\n    public ReplayController(ReplayService replayService) {\n        this.replayService = replayService;\n    }\n\n    // Fix the cause before you replay. A record that still fails is parked again.\n    @PostMapping(\"/replay\")\n    public Mono<Map<String, Integer>> replay() {\n        return replayService.replay().map(count -> Map.of(\"replayed\", count));\n    }\n}\n";

const __vite_glob_0_32 = "server:\n  port: ${PORT:8080}\n\nspring:\n  application:\n    name: dead-letter-queue-webflux\n\ndlq:\n  bootstrap-servers: ${KAFKA_BROKERS:localhost:9092}\n  orders-topic: ${ORDERS_TOPIC:orders.events}\n  dead-letter-topic: ${DEAD_LETTER_TOPIC:orders.events-dlt}\n  consumer-group: ${CONSUMER_GROUP:order-projector}\n  replay-group: ${REPLAY_GROUP:dead-letter-replay}\n  max-attempts: ${MAX_ATTEMPTS:3}\n  retry-backoff-ms: ${RETRY_BACKOFF_MS:1000}\n  transient-failure-rate: ${TRANSIENT_FAILURE_RATE:0}\n  replay-idle-ms: ${REPLAY_IDLE_MS:10000}\n\nlogging:\n  level:\n    com.example.dlq: INFO\n";

const __vite_glob_0_33 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n  <modelVersion>4.0.0</modelVersion>\n\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.5.16</version>\n    <relativePath/>\n  </parent>\n\n  <groupId>com.example</groupId>\n  <artifactId>dead-letter-queue</artifactId>\n  <version>0.0.1-SNAPSHOT</version>\n  <name>dead-letter-queue</name>\n  <description>Bounded retries and a dead-letter topic with Spring Boot and Spring Kafka</description>\n\n  <properties>\n    <java.version>21</java.version>\n  </properties>\n\n  <dependencies>\n    <!-- HTTP endpoint for replay. -->\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-web</artifactId>\n    </dependency>\n\n    <!-- Blocking Kafka listener, error handler and dead-letter recoverer. -->\n    <dependency>\n      <groupId>org.springframework.kafka</groupId>\n      <artifactId>spring-kafka</artifactId>\n    </dependency>\n  </dependencies>\n\n  <build>\n    <plugins>\n      <plugin>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-maven-plugin</artifactId>\n      </plugin>\n    </plugins>\n  </build>\n</project>\n";

const __vite_glob_0_34 = "package com.example.dlq;\n\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\n\n@SpringBootApplication\npublic class DeadLetterQueueApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(DeadLetterQueueApplication.class, args);\n    }\n}\n";

const __vite_glob_0_35 = "package com.example.dlq.config;\n\nimport com.example.dlq.orders.OrderProjector;\nimport org.apache.kafka.common.TopicPartition;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport org.springframework.kafka.core.KafkaTemplate;\nimport org.springframework.kafka.listener.DeadLetterPublishingRecoverer;\nimport org.springframework.kafka.listener.DefaultErrorHandler;\nimport org.springframework.util.backoff.FixedBackOff;\n\n@Configuration\npublic class KafkaErrorConfig {\n\n    // Spring Boot applies this handler to every @KafkaListener container.\n    @Bean\n    public DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template,\n                                            @Value(\"${dlq.dead-letter-topic}\") String deadLetterTopic,\n                                            @Value(\"${dlq.max-attempts}\") long maxAttempts,\n                                            @Value(\"${dlq.retry-backoff-ms}\") long backoffMs) {\n        // A record that is still failing is published to the dead-letter topic with error headers.\n        // A negative partition lets the producer choose one from the record key.\n        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template,\n                (record, error) -> new TopicPartition(deadLetterTopic, -1));\n\n        // FixedBackOff counts retries, not attempts: three attempts means one try and two retries.\n        DefaultErrorHandler handler = new DefaultErrorHandler(recoverer, new FixedBackOff(backoffMs, maxAttempts - 1));\n\n        // Invalid input never succeeds, so skip the retries and park it at once.\n        handler.addNotRetryableExceptions(OrderProjector.InvalidEventException.class);\n        return handler;\n    }\n}\n";

const __vite_glob_0_36 = "package com.example.dlq.orders;\n\nimport org.springframework.kafka.annotation.KafkaListener;\nimport org.springframework.stereotype.Component;\n\n@Component\npublic class OrderConsumer {\n\n    private final OrderProjector projector;\n\n    public OrderConsumer(OrderProjector projector) {\n        this.projector = projector;\n    }\n\n    // An exception thrown here goes to the DefaultErrorHandler: retries first, then the dead-letter topic.\n    // The partition moves on once the record is parked, so one bad record cannot block the others.\n    @KafkaListener(topics = \"${dlq.orders-topic}\", groupId = \"${dlq.consumer-group}\")\n    public void onOrderEvent(String raw) {\n        projector.apply(raw);\n    }\n}\n";

const __vite_glob_0_37 = "package com.example.dlq.orders;\n\n/** One order event as it appears on the topic. */\npublic record OrderEvent(String eventId, String orderId, String type, double amount) {\n}\n";

const __vite_glob_0_38 = "package com.example.dlq.orders;\n\nimport com.fasterxml.jackson.core.JsonProcessingException;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport com.fasterxml.jackson.databind.ObjectMapper;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.stereotype.Service;\n\nimport java.util.Map;\nimport java.util.Set;\nimport java.util.concurrent.ConcurrentHashMap;\nimport java.util.concurrent.ThreadLocalRandom;\n\n/**\n * Applies order events to a read model. Bad input is permanent and fails at once.\n * A slow store is transient, and the error handler retries it.\n */\n@Service\npublic class OrderProjector {\n\n    private static final Logger log = LoggerFactory.getLogger(OrderProjector.class);\n\n    private final ObjectMapper objectMapper;\n    private final double transientFailureRate;\n    private final Map<String, String> statusByOrder = new ConcurrentHashMap<>();\n    private final Set<String> appliedEvents = ConcurrentHashMap.newKeySet();\n\n    public OrderProjector(ObjectMapper objectMapper,\n                          @Value(\"${dlq.transient-failure-rate}\") double transientFailureRate) {\n        this.objectMapper = objectMapper;\n        this.transientFailureRate = transientFailureRate;\n    }\n\n    public void apply(String raw) {\n        OrderEvent event = parse(raw);\n\n        // A redelivered or replayed event must not change the state twice.\n        if (appliedEvents.contains(event.eventId())) {\n            log.info(\"Event {} already applied, skipping\", event.eventId());\n            return;\n        }\n\n        // Stands in for a slow database or downstream service.\n        if (ThreadLocalRandom.current().nextDouble() < transientFailureRate) {\n            throw new TransientFailureException(\"read model timed out for order \" + event.orderId());\n        }\n\n        statusByOrder.put(event.orderId(), event.type());\n        appliedEvents.add(event.eventId());\n        log.info(\"Order {} is now {} (event {})\", event.orderId(), event.type(), event.eventId());\n    }\n\n    private OrderEvent parse(String raw) {\n        JsonNode node = readObject(raw);\n        String eventId = text(node, \"eventId\");\n        String orderId = text(node, \"orderId\");\n        String type = text(node, \"type\");\n        JsonNode amount = node.get(\"amount\");\n        if (amount == null || !amount.isNumber()) {\n            throw new InvalidEventException(\"amount must be a number\");\n        }\n        return new OrderEvent(eventId, orderId, type, amount.asDouble());\n    }\n\n    private JsonNode readObject(String raw) {\n        JsonNode node;\n        try {\n            node = objectMapper.readTree(raw);\n        } catch (JsonProcessingException e) {\n            throw new InvalidEventException(\"payload is not valid JSON\");\n        }\n        if (node == null || !node.isObject()) {\n            throw new InvalidEventException(\"payload is not a JSON object\");\n        }\n        return node;\n    }\n\n    private static String text(JsonNode node, String field) {\n        JsonNode value = node.get(field);\n        if (value == null || !value.isTextual() || value.asText().isBlank()) {\n            throw new InvalidEventException(\"missing \" + field);\n        }\n        return value.asText();\n    }\n\n    /** Permanent: the record is malformed, and a retry cannot fix it. */\n    public static class InvalidEventException extends RuntimeException {\n        public InvalidEventException(String message) {\n            super(message);\n        }\n    }\n\n    /** Transient: a dependency is slow or unavailable, and a retry may succeed. */\n    public static class TransientFailureException extends RuntimeException {\n        public TransientFailureException(String message) {\n            super(message);\n        }\n    }\n}\n";

const __vite_glob_0_39 = "package com.example.dlq.orders;\n\nimport org.apache.kafka.clients.admin.AdminClient;\nimport org.apache.kafka.clients.admin.AdminClientConfig;\nimport org.apache.kafka.clients.admin.OffsetSpec;\nimport org.apache.kafka.clients.admin.TopicDescription;\nimport org.apache.kafka.clients.consumer.Consumer;\nimport org.apache.kafka.clients.consumer.ConsumerRecord;\nimport org.apache.kafka.clients.consumer.ConsumerRecords;\nimport org.apache.kafka.clients.consumer.OffsetAndMetadata;\nimport org.apache.kafka.common.TopicPartition;\nimport org.apache.kafka.common.TopicPartitionInfo;\nimport org.apache.kafka.common.header.Header;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.kafka.core.ConsumerFactory;\nimport org.springframework.kafka.core.KafkaTemplate;\nimport org.springframework.kafka.support.KafkaHeaders;\nimport org.springframework.stereotype.Service;\n\nimport java.nio.charset.StandardCharsets;\nimport java.time.Duration;\nimport java.util.HashMap;\nimport java.util.HashSet;\nimport java.util.List;\nimport java.util.Map;\nimport java.util.Set;\n\n/**\n * Sends parked records back to the topic they came from.\n *\n * The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.\n * It processes only the records before those offsets, so a record parked during the replay waits for the next one.\n */\n@Service\npublic class ReplayService {\n\n    private final ConsumerFactory<String, String> consumerFactory;\n    private final KafkaTemplate<String, String> template;\n    private final String bootstrapServers;\n    private final String deadLetterTopic;\n    private final String replayGroup;\n    private final long idleMs;\n\n    public ReplayService(ConsumerFactory<String, String> consumerFactory,\n                         KafkaTemplate<String, String> template,\n                         @Value(\"${spring.kafka.bootstrap-servers}\") String bootstrapServers,\n                         @Value(\"${dlq.dead-letter-topic}\") String deadLetterTopic,\n                         @Value(\"${dlq.replay-group}\") String replayGroup,\n                         @Value(\"${dlq.replay-idle-ms}\") long idleMs) {\n        this.consumerFactory = consumerFactory;\n        this.template = template;\n        this.bootstrapServers = bootstrapServers;\n        this.deadLetterTopic = deadLetterTopic;\n        this.replayGroup = replayGroup;\n        this.idleMs = idleMs;\n    }\n\n    /** Returns the number of records sent back. */\n    public int replay() {\n        Map<Integer, Long> ends = endOffsets();\n        Set<Integer> pending = new HashSet<>();\n        ends.forEach((partition, end) -> {\n            if (end > 0) {\n                pending.add(partition);\n            }\n        });\n        if (pending.isEmpty()) {\n            return 0;\n        }\n\n        int replayed = 0;\n        try (Consumer<String, String> consumer = consumerFactory.createConsumer(replayGroup, \"dlq-replay\")) {\n            consumer.subscribe(List.of(deadLetterTopic));\n            long quietSince = System.currentTimeMillis();\n\n            // The loop ends when every partition has reached its snapshot end, or when the topic has been quiet\n            // for the idle time. The quiet check covers partitions whose records were all committed by an earlier replay.\n            while (!pending.isEmpty() && System.currentTimeMillis() - quietSince < idleMs) {\n                ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));\n                if (records.isEmpty()) {\n                    continue;\n                }\n                quietSince = System.currentTimeMillis();\n\n                for (ConsumerRecord<String, String> record : records) {\n                    long end = ends.getOrDefault(record.partition(), 0L);\n                    if (record.offset() >= end) {\n                        // Parked after the snapshot. Leave it uncommitted for the next replay.\n                        pending.remove(record.partition());\n                        continue;\n                    }\n\n                    // Block until the broker confirms, then commit only this record's offset.\n                    template.send(originalTopic(record), record.key(), record.value()).get();\n                    consumer.commitSync(Map.of(\n                            new TopicPartition(record.topic(), record.partition()),\n                            new OffsetAndMetadata(record.offset() + 1)));\n                    replayed++;\n\n                    if (record.offset() + 1 >= end) {\n                        pending.remove(record.partition());\n                    }\n                }\n            }\n        } catch (Exception e) {\n            throw new IllegalStateException(\"Replay failed after \" + replayed + \" record(s)\", e);\n        }\n        return replayed;\n    }\n\n    // The end offset of each partition: the offset the next record will get.\n    private Map<Integer, Long> endOffsets() {\n        Map<String, Object> props = Map.of(AdminClientConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);\n        try (AdminClient admin = AdminClient.create(props)) {\n            TopicDescription description = admin.describeTopics(List.of(deadLetterTopic))\n                    .allTopicNames().get().get(deadLetterTopic);\n\n            Map<TopicPartition, OffsetSpec> request = new HashMap<>();\n            for (TopicPartitionInfo partition : description.partitions()) {\n                request.put(new TopicPartition(deadLetterTopic, partition.partition()), OffsetSpec.latest());\n            }\n\n            Map<Integer, Long> ends = new HashMap<>();\n            admin.listOffsets(request).all().get()\n                    .forEach((partition, info) -> ends.put(partition.partition(), info.offset()));\n            return ends;\n        } catch (Exception e) {\n            throw new IllegalStateException(\"Could not read the offsets of \" + deadLetterTopic, e);\n        }\n    }\n\n    private static String originalTopic(ConsumerRecord<String, String> record) {\n        Header header = record.headers().lastHeader(KafkaHeaders.DLT_ORIGINAL_TOPIC);\n        if (header == null) {\n            throw new IllegalStateException(\"Record has no \" + KafkaHeaders.DLT_ORIGINAL_TOPIC + \" header\");\n        }\n        return new String(header.value(), StandardCharsets.UTF_8);\n    }\n}\n";

const __vite_glob_0_40 = "package com.example.dlq.web;\n\nimport com.example.dlq.orders.ReplayService;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RestController;\n\nimport java.util.Map;\n\n@RestController\npublic class ReplayController {\n\n    private final ReplayService replayService;\n\n    public ReplayController(ReplayService replayService) {\n        this.replayService = replayService;\n    }\n\n    // Fix the cause before you replay. A record that still fails is parked again.\n    @PostMapping(\"/replay\")\n    public Map<String, Object> replay() {\n        return Map.of(\"replayed\", replayService.replay());\n    }\n}\n";

const __vite_glob_0_41 = "server:\n  port: ${PORT:8080}\n\nspring:\n  application:\n    name: dead-letter-queue\n  kafka:\n    bootstrap-servers: ${KAFKA_BROKERS:localhost:9092}\n    consumer:\n      auto-offset-reset: earliest\n      # The listener and the replay commit offsets only after a record is applied or parked.\n      enable-auto-commit: false\n\ndlq:\n  orders-topic: ${ORDERS_TOPIC:orders.events}\n  dead-letter-topic: ${DEAD_LETTER_TOPIC:orders.events-dlt}\n  consumer-group: ${CONSUMER_GROUP:order-projector}\n  replay-group: ${REPLAY_GROUP:dead-letter-replay}\n  max-attempts: ${MAX_ATTEMPTS:3}\n  retry-backoff-ms: ${RETRY_BACKOFF_MS:1000}\n  transient-failure-rate: ${TRANSIENT_FAILURE_RATE:0}\n  replay-idle-ms: ${REPLAY_IDLE_MS:10000}\n\nlogging:\n  level:\n    com.example.dlq: INFO\n";

const sources = /* #__PURE__ */ Object.assign({"/examples/dead-letter-queue/README.md": __vite_glob_0_0,"/examples/dead-letter-queue/docker-compose.yml": __vite_glob_0_1,"/examples/dead-letter-queue/dotnet/Config/DeadLetterOptions.cs": __vite_glob_0_2,"/examples/dead-letter-queue/dotnet/DeadLetterQueue.csproj": __vite_glob_0_3,"/examples/dead-letter-queue/dotnet/Models/Errors.cs": __vite_glob_0_4,"/examples/dead-letter-queue/dotnet/Models/OrderEvent.cs": __vite_glob_0_5,"/examples/dead-letter-queue/dotnet/Program.cs": __vite_glob_0_6,"/examples/dead-letter-queue/dotnet/Services/DeadLetterWriter.cs": __vite_glob_0_7,"/examples/dead-letter-queue/dotnet/Services/KafkaPublisher.cs": __vite_glob_0_8,"/examples/dead-letter-queue/dotnet/Services/OrderConsumer.cs": __vite_glob_0_9,"/examples/dead-letter-queue/dotnet/Services/OrderProjector.cs": __vite_glob_0_10,"/examples/dead-letter-queue/dotnet/Services/ReplayService.cs": __vite_glob_0_11,"/examples/dead-letter-queue/dotnet/appsettings.json": __vite_glob_0_12,"/examples/dead-letter-queue/nodejs/package.json": __vite_glob_0_13,"/examples/dead-letter-queue/nodejs/src/config.js": __vite_glob_0_14,"/examples/dead-letter-queue/nodejs/src/consumer.js": __vite_glob_0_15,"/examples/dead-letter-queue/nodejs/src/dead-letter.js": __vite_glob_0_16,"/examples/dead-letter-queue/nodejs/src/errors.js": __vite_glob_0_17,"/examples/dead-letter-queue/nodejs/src/index.js": __vite_glob_0_18,"/examples/dead-letter-queue/nodejs/src/kafka.js": __vite_glob_0_19,"/examples/dead-letter-queue/nodejs/src/projector.js": __vite_glob_0_20,"/examples/dead-letter-queue/nodejs/src/replay.js": __vite_glob_0_21,"/examples/dead-letter-queue/springboot-webflux/pom.xml": __vite_glob_0_22,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/DeadLetterQueueApplication.java": __vite_glob_0_23,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/config/KafkaConfig.java": __vite_glob_0_24,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/model/OrderEvent.java": __vite_glob_0_25,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/service/DeadLetterQueue.java": __vite_glob_0_26,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/service/KafkaPublisher.java": __vite_glob_0_27,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/service/OrderConsumer.java": __vite_glob_0_28,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/service/OrderProjector.java": __vite_glob_0_29,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/service/ReplayService.java": __vite_glob_0_30,"/examples/dead-letter-queue/springboot-webflux/src/main/java/com/example/dlq/web/ReplayController.java": __vite_glob_0_31,"/examples/dead-letter-queue/springboot-webflux/src/main/resources/application.yml": __vite_glob_0_32,"/examples/dead-letter-queue/springboot/pom.xml": __vite_glob_0_33,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/DeadLetterQueueApplication.java": __vite_glob_0_34,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/config/KafkaErrorConfig.java": __vite_glob_0_35,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/orders/OrderConsumer.java": __vite_glob_0_36,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/orders/OrderEvent.java": __vite_glob_0_37,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/orders/OrderProjector.java": __vite_glob_0_38,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/orders/ReplayService.java": __vite_glob_0_39,"/examples/dead-letter-queue/springboot/src/main/java/com/example/dlq/web/ReplayController.java": __vite_glob_0_40,"/examples/dead-letter-queue/springboot/src/main/resources/application.yml": __vite_glob_0_41


});
const ROOT = "/examples/dead-letter-queue/";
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
  properties: "properties"
};
const isBuildOutput = (path) => /\/(node_modules|bin|obj|target)\//.test(path);
function filesIn(folder, strip = "") {
  const prefix = folder ? `${ROOT}${folder}/` : ROOT;
  return Object.entries(sources).filter(([path]) => path.startsWith(prefix) && !isBuildOutput(path)).map(([path, code]) => {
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
const deadLetterQueueExamples = [
  {
    label: "Spring Boot",
    language: "java",
    files: filesIn("springboot", "src/main/java/com/example/dlq/"),
    notes: [
      "**Spring Boot.** `KafkaErrorConfig` builds a `DefaultErrorHandler`. It retries a failing record with `FixedBackOff`, then `DeadLetterPublishingRecoverer` parks it. `addNotRetryableExceptions` sends invalid input straight to the dead-letter topic, with no retries.",
      "`OrderConsumer` is a plain `@KafkaListener`. Any exception it throws goes to the error handler, so the listener stays free of retry code. `ReplayService` takes its snapshot with an `AdminClient`, then reads the dead-letter topic with a `ConsumerFactory` consumer and commits each record after the send succeeds.",
      "Spring writes its own header names, such as `kafka_dlt-original-topic`. The other stacks use `dlq.*` names with the same meaning. Run it with JDK 21 or newer and Maven: `mvn spring-boot:run`."
    ]
  },
  {
    label: "Spring WebFlux",
    language: "java",
    files: filesIn("springboot-webflux", "src/main/java/com/example/dlq/"),
    notes: [
      "**Spring WebFlux with Reactor Kafka.** The retry is part of the reactive chain: `Retry.fixedDelay` retries the `Mono` from `OrderProjector.apply`, and `filter` keeps invalid input out of the retries. `onRetryExhaustedThrow` passes the original error on, so `DeadLetterQueue.park` receives the real cause.",
      "`KafkaPublisher` checks each `SenderResult`. Reactor Kafka reports a failed send in the result rather than as an error, so an unchecked send would lose a record silently. `ReplayService` uses `takeWhile` to stop at the snapshot, and it acknowledges each record only after its send completes.",
      "The receiver commits each acknowledged offset straight away, which keeps the replay progress exact. Run it with JDK 21 or newer and Maven: `mvn spring-boot:run`."
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    files: filesIn("dotnet"),
    notes: [
      "**ASP.NET Core with Confluent.Kafka.** `OrderConsumer` is a `BackgroundService`. Confluent's `Consume` blocks, so the loop runs on a worker thread. Offsets are committed by hand, after each record is applied or parked.",
      "`DeadLetterWriter` keeps the raw value and adds the `dlq.*` headers. `Handle` retries a `TransientFailureException` while attempts remain, sleeping for the fixed backoff, and parks everything else at once. `ReplayService` reads the high-water mark of each partition first, so records parked during the replay wait for the next run.",
      "`KafkaPublisher` uses one idempotent producer for the whole app, with `Acks.All`. Run it with the .NET 10 SDK: `dotnet run`."
    ]
  },
  {
    label: "Node.js",
    language: "javascript",
    files: filesIn("nodejs"),
    notes: [
      "**Node.js with kafkajs.** `consumer.js` handles each message inside `eachMessage`. kafkajs commits the offset when the handler resolves, so a record counts as done only after it is applied or parked. If parking itself fails, the error propagates and kafkajs redelivers the record rather than skipping it.",
      "`parkRecord` writes the key and raw value unchanged, with the `dlq.*` headers. `replay.js` reads the snapshot with `admin.fetchTopicOffsets`, sends each record to its original topic, and commits its offset with `autoCommit` turned off. `index.js` serves `POST /replay` with the built-in `node:http` module, so there are no web framework dependencies.",
      "Run it with Node.js 22 or newer: `npm install`, then `npm start`."
    ]
  }
];
const deadLetterQueueInfrastructure = [
  {
    label: "Docker Compose",
    language: "yaml",
    files: filesIn("").filter((file) => file.name === "docker-compose.yml")
  }
];

const frontmatter = {
  "title": "Dead-Letter Queues: Park the Poison Message and Keep the Queue Moving",
  "description": "What a dead-letter queue is, how to tell a permanent error from a transient one, how bounded retries decide when to park a record, and how to replay safely. Full working examples in Spring Boot, Spring WebFlux, .NET and Node.js.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Dead-Letter Queue", "Kafka", "Spring Boot", "WebFlux", ".NET", "Node.js"],
  "category": ["Architecture", "Design Patterns", "Event Driven", "Microservices", "System Design"],
  "draft": false,
  "featured": false,
  "readingTime": "25 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "the-problem-one-bad-record-blocks-its-partition",
    "text": "The problem: one bad record blocks its partition"
  }, {
    "depth": 2,
    "slug": "what-a-dead-letter-queue-is",
    "text": "What a dead-letter queue is"
  }, {
    "depth": 2,
    "slug": "permanent-or-transient-decide-before-you-retry",
    "text": "Permanent or transient: decide before you retry"
  }, {
    "depth": 3,
    "slug": "bounded-means-a-fixed-count",
    "text": "Bounded means a fixed count"
  }, {
    "depth": 2,
    "slug": "the-lifecycle-step-by-step",
    "text": "The lifecycle, step by step"
  }, {
    "depth": 2,
    "slug": "retry-in-place-or-retry-topics",
    "text": "Retry in place, or retry topics"
  }, {
    "depth": 2,
    "slug": "replay-fix-the-cause-then-send-the-records-back",
    "text": "Replay: fix the cause, then send the records back"
  }, {
    "depth": 2,
    "slug": "operating-the-queue",
    "text": "Operating the queue"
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
    "slug": "start-the-infrastructure",
    "text": "Start the infrastructure"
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
  }, {
    "depth": 2,
    "slug": "further-reading",
    "text": "Further reading"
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
    ol: "ol",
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
    children: [createVNode("figure", {
      class: "post-figure post-figure-hero",
      children: [createVNode("img", {
        src: "/blog/dead-letter-queue/hero.svg",
        alt: "Diagram: partition 1 of orders.events holds M-9 and M-8 behind P-7, which cannot be parsed. The consumer tries P-7 three times, then parks it on orders.events-dlt with its error headers. A replay after the fix sends P-7 back to the original topic.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "The consumer stops retrying a record it cannot handle, parks it with the evidence, and moves on. The rest of the partition never waits."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["An order projector reads ", createVNode(_components.code, {
        children: "orders.events"
      }), " and keeps a read model of every order. One producer sends an event whose ", createVNode(_components.code, {
        children: "amount"
      }), " is the string ", createVNode(_components.code, {
        children: "\"forty-two\""
      }), ". The consumer cannot apply it, so the handler throws, and the broker offers the record again. It fails again, and again. Every order event that arrives on that partition waits behind it. Consumer lag climbs from zero to thousands within minutes, and no alert names the cause."]
    }), "\n", createVNode(_components.p, {
      children: ["Retrying harder does not fix this. The record is wrong, and it will be wrong on the tenth attempt as on the first. The fix is to stop retrying it, keep it somewhere safe, and let the queue move on. That safe place is a ", createVNode(_components.strong, {
        children: "dead-letter queue"
      }), " (DLQ). It holds the records a consumer gave up on, together with the error and the number of attempts, so engineers can inspect them, fix the cause and send them back. In Kafka the usual form is a dead-letter topic, and this article uses that name. The idea is the same for every broker."]
    }), "\n", createVNode(_components.p, {
      children: "This article covers why one bad record blocks everything behind it, how to tell a permanent error from a transient one, how bounded retries decide when to park a record, what a parked record should contain, how to replay safely, and what to watch in production. It ends with complete examples in Spring Boot, Spring WebFlux, .NET and Node.js."
    }), "\n", createVNode(_components.h2, {
      id: "the-problem-one-bad-record-blocks-its-partition",
      children: "The problem: one bad record blocks its partition"
    }), "\n", createVNode(_components.p, {
      children: "Kafka keeps the records of one partition in order, and a consumer commits an offset only after it has handled the record at that offset. A record that cannot be handled therefore holds up every record behind it in the same partition. The consumer is not idle while this happens. It is retrying."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode($$DeadLetterBlockedScene, {}), createVNode("figcaption", {
        children: "Press play, or use the step controls. Both lanes get the same poison message P-7. Lane A has no dead-letter topic, so it can only retry, and its lag keeps growing. Lane B parks P-7 and carries on."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Three things go wrong at once when a record is stuck:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Retrying forever is a decision to stop."
        }), " Once the partition is blocked, the consumer processes nothing new, so every customer waiting on that partition waits too."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Skipping the record quietly loses data."
        }), " If the consumer logs the error and moves on, the order never reaches the read model, and nothing marks it as missing."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Scaling out does not help."
        }), " A partition has one consumer in each group (see ", createVNode(_components.a, {
          href: "/blog/competing-consumers/",
          children: "competing consumers"
        }), "). A second instance cannot take over a stuck record. It can only wait, so the lag keeps growing."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The dead-letter queue resolves the trade-off. The consumer retries a bounded number of times, then parks the record in a place where it is kept intact, and the partition moves on."
    }), "\n", createVNode(_components.h2, {
      id: "what-a-dead-letter-queue-is",
      children: "What a dead-letter queue is"
    }), "\n", createVNode(_components.p, {
      children: "A dead-letter queue is a separate destination for records the main consumer has given up on. It is part of the consumer’s error path, not a bin for unwanted data. It does three jobs:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "It frees the main flow."
        }), " Once a record is parked, the partition continues."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "It keeps the evidence."
        }), " The record is stored as it arrived, along with the error, the attempt count and where it came from."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "It makes recovery possible."
        }), " Engineers can read the parked records, fix the cause and send the records back."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: ["Managed brokers have this built in. Amazon SQS has a redrive policy that moves a message to a DLQ after ", createVNode(_components.code, {
        children: "maxReceiveCount"
      }), " receives, Azure Service Bus has a dead-letter sub-queue after ", createVNode(_components.code, {
        children: "MaxDeliveryCount"
      }), ", and RabbitMQ has dead-letter exchanges. Kafka does not, so you build it. The usual pattern is a topic named after the main topic with a ", createVNode(_components.code, {
        children: "-dlt"
      }), " or ", createVNode(_components.code, {
        children: "-dlq"
      }), " suffix."]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/dead-letter-queue/anatomy.svg",
        alt: "A dead-letter record. On the left, the original key and the raw value, copied unchanged. On the right, headers: the original topic, partition and offset, the consumer group, the error class and message, the attempt count and the time it was parked.",
        width: "960",
        height: "500",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The parked record keeps the original key and value, byte for byte. The headers say where the record came from and why it was parked."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Two details matter more than they seem."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Keep the raw value."
        }), " Park the record exactly as the consumer received it, not as a re-serialized object. If the failure happened while parsing, there may be no object to serialize. And a replay can only be trustworthy if it sends back exactly what arrived."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Record the failure with the record."
        }), " A line in a log is not enough. Once the log rotates, the reason is gone. The headers keep the error class, the message, the attempt count and the time with the record, so anyone who finds it can see what happened."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "permanent-or-transient-decide-before-you-retry",
      children: "Permanent or transient: decide before you retry"
    }), "\n", createVNode(_components.p, {
      children: "Retries help with one kind of failure and waste time on another. Before you write a retry policy, sort your errors into two groups."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {}), createVNode(_components.th, {
            children: "Transient"
          }), createVNode(_components.th, {
            children: "Permanent"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "What it is"
          }), createVNode(_components.td, {
            children: "A dependency is slow, busy or briefly down"
          }), createVNode(_components.td, {
            children: "The record itself is wrong"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Examples"
          }), createVNode(_components.td, {
            children: "Timeouts, connection resets, HTTP 503, a lock or deadlock timeout, a rate limit"
          }), createVNode(_components.td, {
            children: "Malformed JSON, a missing required field, a value of the wrong type, a schema version the consumer does not know"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "What to do"
          }), createVNode(_components.td, {
            children: "Retry a bounded number of times, with a backoff"
          }), createVNode(_components.td, {
            children: "Park it at once"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "When it can succeed"
          }), createVNode(_components.td, {
            children: "When the dependency recovers"
          }), createVNode(_components.td, {
            children: "Only when someone changes the record or the code"
          })]
        })]
      })]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/dead-letter-queue/classify.svg",
        alt: "Decision flow. A record is validated. If it is invalid, it is parked at once. If it is valid, it is applied. A failure is retried after a fixed backoff while attempts remain, and when the attempts run out the record is parked. A successful record commits its offset.",
        width: "960",
        height: "560",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The error type decides the path. A permanent error skips the retries. A transient error gets a bounded number of attempts before it is parked."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["Classify errors with types your code throws. Each example defines one error type for permanent failures and another for transient ones, such as ", createVNode(_components.code, {
        children: "InvalidEventException"
      }), " and ", createVNode(_components.code, {
        children: "TransientFailureException"
      }), " in the .NET and Spring versions. The error handler can then tell them apart without matching on message text, which changes between library versions."]
    }), "\n", createVNode(_components.h3, {
      id: "bounded-means-a-fixed-count",
      children: "Bounded means a fixed count"
    }), "\n", createVNode(_components.p, {
      children: "A bounded retry has a fixed number of attempts, and the count includes the first try. The examples use three attempts with a one-second wait between them. That is one try and two retries. The partition is held for about two seconds in the worst case, which is long enough to ride out a brief blip and short enough that the lag does not spike. Choose your numbers from the recovery times of your dependencies, not from a library default."
    }), "\n", createVNode(_components.p, {
      children: ["A fixed backoff is simple and predictable. Exponential backoff with jitter (see ", createVNode(_components.a, {
        href: "/blog/retry-with-backoff/",
        children: "retry with backoff"
      }), ") suits many callers hitting one overloaded service. The attempt count matters later, because it goes into the parked record’s headers."]
    }), "\n", createVNode(_components.h2, {
      id: "the-lifecycle-step-by-step",
      children: "The lifecycle, step by step"
    }), "\n", createVNode(_components.p, {
      children: "The animation below shows one poison record from start to finish: the bounded attempts, the parking, the queue moving on and the replay after the fix."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode($$DeadLetterQueueScene, {}), createVNode("figcaption", {
        children: "The lifecycle of one poison record. Press play, or step through it with the controls."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Two rules make the lifecycle safe."
    }), "\n", createVNode(_components.p, {
      children: ["First, ", createVNode(_components.strong, {
        children: "the record is written to the dead-letter topic before its offset is committed."
      }), " If the write fails, the consumer must not commit, so the record is read again, and nothing is lost. The examples keep this order, and the error propagates if the write fails."]
    }), "\n", createVNode(_components.p, {
      children: ["Second, ", createVNode(_components.strong, {
        children: "replays need idempotent consumers."
      }), " A replay can send a record that was already applied, for example when a previous replay crashed before it committed. The handler must give the same result the second time. See ", createVNode(_components.a, {
        href: "/blog/idempotent-consumer/",
        children: "the idempotent consumer"
      }), "."]
    }), "\n", createVNode(_components.h2, {
      id: "retry-in-place-or-retry-topics",
      children: "Retry in place, or retry topics"
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/dead-letter-queue/retry-options.svg",
        alt: "Two approaches. Top: an in-place retry holds P-7 at the head of the partition for three attempts with a one-second wait, so M-8 waits for all of them. Bottom: a retry topic chain. P-7 moves to a retry topic with a 10-second delay, then a 10-minute delay, then the dead-letter topic, while the main topic keeps moving.",
        width: "960",
        height: "520",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "In-place retries keep each key in order but hold the partition. Retry topics keep the main topic moving but can reorder the records of a key."
      })]
    }), "\n", createVNode(_components.p, {
      children: "There are two ways to retry, and they trade off differently."
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "In-place retries"
      }), ", as in the examples, hold the partition while the attempts run. The records behind the failing one wait, which keeps the order of every key. This is the right default for short transient faults, such as a dependency that restarts in a few seconds."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Retry topics"
      }), " move the failing record out of the main topic, into a topic with a delay. A chain might wait 10 seconds, then 10 minutes, and then land in the dead-letter topic. The main topic keeps moving. Spring Kafka offers this as ", createVNode(_components.code, {
        children: "@RetryableTopic"
      }), ". The cost is order: a retried record arrives after newer records with the same key, so the handler must tolerate events that come out of order. Use retry topics when a dependency can stay down for minutes or hours, and in-place retries for everything shorter."]
    }), "\n", createVNode(_components.h2, {
      id: "replay-fix-the-cause-then-send-the-records-back",
      children: "Replay: fix the cause, then send the records back"
    }), "\n", createVNode(_components.p, {
      children: "A dead-letter topic is useful only if someone can act on it. The usual sequence is:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Look at the parked records, grouped by error."
        }), " A spike of one error class is usually one bug."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Fix the cause."
        }), " Deploy a code fix, correct the schema, or ask the producer to fix its output. A record that is still wrong fails again."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Replay."
        }), " Send each parked record back to the topic it came from, with its key and raw value."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Watch the dead-letter topic."
        }), " Records that fail again come back into it. That is a signal the fix is incomplete, not a reason to replay forever."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The replay has one trap. It reads the dead-letter topic, and the consumer writes parked records to that same topic. A replay that reads until the topic is empty would read its own output. Records that still fail would be parked again, read again and sent again, forever."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/dead-letter-queue/replay.svg",
        alt: "The dead-letter partition holds records 0 to 7 when the replay starts. The replay records the end offset, 8, and sends records 0 to 7 back to orders.events unchanged, committing each one. Records 8 and 9, parked during the replay, are left for the next replay.",
        width: "960",
        height: "520",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The replay takes a snapshot of the end offset before it starts. It sends only the records before that offset, and records parked during the replay wait for the next run."
      })]
    }), "\n", createVNode(_components.p, {
      children: "The fix is to take a snapshot. When the replay starts, it reads the end offset of each partition of the dead-letter topic, and it processes only the records before those offsets. Records parked during the replay stay where they are. All four examples do this, and each one commits every replayed record after its send succeeds, so a crash in the middle resumes where it stopped."
    }), "\n", createVNode(_components.p, {
      children: "Replay brings two more consequences."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Replayed records can arrive after newer events for the same key."
        }), " Suppose ", createVNode(_components.code, {
          children: "OrderCancelled"
        }), " was parked, and ", createVNode(_components.code, {
          children: "OrderShipped"
        }), " was applied before the replay. Replaying the cancellation now moves the order backwards. The consumer needs a version number or a timestamp, and it must ignore events that would move state backwards. Idempotency stops duplicates, but it does not fix ordering."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Replay is at-least-once too."
        }), " If the replay crashes between its send and its commit, the record is sent again. An idempotent handler absorbs that."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "operating-the-queue",
      children: "Operating the queue"
    }), "\n", createVNode(_components.p, {
      children: "A dead-letter queue that nobody watches becomes a graveyard, and parking records there only hides the problem. Treat it as a live part of the system."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Alert on count and age."
        }), " A non-empty queue is an incident. Alert when the count rises, and when the oldest record is older than your response time."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Group by error."
        }), " Store the error class and message with each record, so a dashboard can show new error types at a glance."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Give it an owner and a runbook."
        }), " The dead-letter topic belongs to the team that owns the consumer. The runbook covers inspect, fix, replay and verify."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Keep it longer than the main topic."
        }), " Records may wait days for a fix. Set the retention of the dead-letter topic with that in mind."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Protect the data."
        }), " A parked record holds the full payload, which is often personal or financial data. Restrict who can read the dead-letter topic, the same way you restrict the source topic."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Expect duplicates."
        }), " Delivery is at-least-once, so a record can be parked twice, for example after a consumer restarts before it commits. Count distinct event IDs, not records."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-it-and-when-not-to",
      children: "When to use it, and when not to"
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Use a dead-letter queue"
      }), " when some records can never succeed, when the consumer must keep moving for everyone else, when someone will act on the parked records, and when the handler is idempotent."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Avoid it"
      }), " in three cases:"]
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Nobody will look at the queue."
        }), " Parking then only hides the failure from the dashboards."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Every failure is transient, and waiting is acceptable."
        }), " Retry until it succeeds, and alert on the lag."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A later record must never be applied before an earlier one."
        }), " Parking the earlier record breaks that guarantee. Stop the partition and alert instead."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-examples",
      children: "The examples"
    }), "\n", createVNode(_components.p, {
      children: ["The examples are in the ", createVNode(_components.code, {
        children: "examples/dead-letter-queue"
      }), " folder of this site’s repository. They implement the same consumer in four stacks: Spring Boot with a blocking listener, Spring WebFlux with Reactor Kafka, .NET with Confluent.Kafka, and Node.js with kafkajs. Each one reads ", createVNode(_components.code, {
        children: "orders.events"
      }), ", applies events to an in-memory read model, retries transient failures, parks failed records on ", createVNode(_components.code, {
        children: "orders.events-dlt"
      }), ", and replays them on ", createVNode(_components.code, {
        children: "POST /replay"
      }), ". Every stack uses the same topics, the same ", createVNode(_components.code, {
        children: "dlq.*"
      }), " headers and the same settings."]
    }), "\n", createVNode(_components.h3, {
      id: "start-the-infrastructure",
      children: "Start the infrastructure"
    }), "\n", createVNode(_components.p, {
      children: "From the example folder, start Kafka and create the two topics:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: [createVNode(_components.link, {
        rel: "stylesheet",
        href: "/assets/ec.y0rd3.css"
      }), createVNode(_components.script, {
        type: "module",
        src: "/assets/ec.0vx5m.js"
      }), createVNode(_components.figure, {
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
            children: createVNode(_components.div, {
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
            })
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "docker compose up -d --wait",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode($$CodeTabs, {
      examples: deadLetterQueueInfrastructure
    }), "\n", createVNode(_components.h3, {
      id: "try-it",
      children: "Try it"
    }), "\n", createVNode(_components.p, {
      children: "Start one of the four apps. Each listens on port 8080 and shares the same consumer group, so run one at a time. Then send two valid events and two invalid ones:"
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
                  children: "exec"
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
                  children: "-T"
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
                  children: "kafka"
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
                  children: "/opt/kafka/bin/kafka-console-producer.sh"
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
                  children: "--bootstrap-server"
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
                  children: "kafka:29092"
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
                  children: "--topic"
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
                  children: "orders.events"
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
                  children: "<<"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'EOF'"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "{\"eventId\":\"E-1001-1\",\"orderId\":\"1001\",\"type\":\"OrderPlaced\",\"amount\":42.5}"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "{\"eventId\":\"E-1001-2\",\"orderId\":\"1001\",\"type\":\"OrderPaid\",\"amount\":42.5}"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "{\"eventId\":\"E-1002-1\",\"orderId\":\"1002\",\"type\":\"OrderPlaced\",\"amount\":\"forty-two\"}"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "{\"eventId\":\"E-1003-1\",\"orderId\":"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "EOF"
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
            "data-code": "docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \\  --bootstrap-server kafka:29092 --topic orders.events <<'EOF'{\"eventId\":\"E-1001-1\",\"orderId\":\"1001\",\"type\":\"OrderPlaced\",\"amount\":42.5}{\"eventId\":\"E-1001-2\",\"orderId\":\"1001\",\"type\":\"OrderPaid\",\"amount\":42.5}{\"eventId\":\"E-1002-1\",\"orderId\":\"1002\",\"type\":\"OrderPlaced\",\"amount\":\"forty-two\"}{\"eventId\":\"E-1003-1\",\"orderId\":EOF",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The two valid events are applied. The two invalid ones are parked after a single attempt, because neither can succeed on a second try. This is the Node.js log:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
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
                  children: "Order 1001 is now OrderPlaced (event E-1001-1)"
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
                  children: "Order 1001 is now OrderPaid (event E-1001-2)"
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
                  children: "Parking offset 2 after 1 attempt(s): amount must be a number"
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
                  children: "Parking offset 3 after 1 attempt(s): payload is not valid JSON"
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
            "data-code": "Order 1001 is now OrderPlaced (event E-1001-1)Order 1001 is now OrderPaid (event E-1001-2)Parking offset 2 after 1 attempt(s): amount must be a numberParking offset 3 after 1 attempt(s): payload is not valid JSON",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: ["To see transient failures and a replay, start the app with ", createVNode(_components.code, {
        children: "TRANSIENT_FAILURE_RATE=1"
      }), ". Every attempt then fails, so three valid events are parked after three attempts:"]
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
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
                  children: "Attempt 1 failed (read model timed out for order 3001). Retrying in 200 ms."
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
                  children: "Attempt 2 failed (read model timed out for order 3001). Retrying in 200 ms."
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
                  children: "Parking offset 0 after 3 attempt(s): read model timed out for order 3001"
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
            "data-code": "Attempt 1 failed (read model timed out for order 3001). Retrying in 200 ms.Attempt 2 failed (read model timed out for order 3001). Retrying in 200 ms.Parking offset 0 after 3 attempt(s): read model timed out for order 3001",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: ["Stop the app and start it again with ", createVNode(_components.code, {
        children: "TRANSIENT_FAILURE_RATE=0"
      }), ", then replay:"]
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
                  children: "localhost:8080/replay"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# {\"replayed\":3}"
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
            "data-code": "curl -s -X POST localhost:8080/replay",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The three orders are applied during the replay. The README in the folder lists every setting and the command for each stack."
    }), "\n", createVNode(_components.h3, {
      id: "the-code-by-language",
      children: "The code, by language"
    }), "\n", createVNode(_components.p, {
      children: "Each tab holds one complete project: the build file, the configuration and every source file. Pick a stack, then pick a file in the list."
    }), "\n", createVNode($$CodeTabs, {
      examples: deadLetterQueueExamples,
      syncKey: "dead-letter-stack"
    }), "\n", createVNode(_components.p, {
      children: "The examples keep the set of applied event IDs in memory, so they forget it on restart. A production consumer stores the IDs in the read model’s own database, in the same transaction as the update. Otherwise a restart turns every replay into a second application."
    }), "\n", createVNode(_components.h2, {
      id: "common-mistakes",
      children: "Common mistakes"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Retrying a permanent error."
        }), " Every retry holds the partition, and the result never changes."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Parking without the raw value or the headers."
        }), " The record cannot be replayed faithfully, and nobody can tell why it failed."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Committing before the write to the dead-letter topic."
        }), " A crash in between loses the record."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Replaying before the fix."
        }), " The records fail again, and the queue grows."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A replay that reads its own output."
        }), " Take the snapshot, so the replay ends."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Skipping the alert."
        }), " The queue fills for weeks before anyone looks."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Assuming handlers run once."
        }), " Redelivery and replay mean they run at least once. Make them idempotent."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "A consumer that retries a bad record forever blocks its partition. Scaling out does not help, because each partition has one consumer."
      }), "\n", createVNode(_components.li, {
        children: "Sort errors into permanent and transient before you write a retry policy. Park permanent errors at once, and retry transient ones a fixed number of times."
      }), "\n", createVNode(_components.li, {
        children: "Park the record with its raw value and headers that say what failed. Write it before the offset is committed."
      }), "\n", createVNode(_components.li, {
        children: "Choose in-place retries for short faults and retry topics for long ones. Retry topics can reorder a key’s records."
      }), "\n", createVNode(_components.li, {
        children: "Replay after the fix, from a snapshot of the dead-letter topic, so the replay ends and records parked during the run wait for the next one."
      }), "\n", createVNode(_components.li, {
        children: "Alert on the count and the age of the queue, protect its contents, and make every handler idempotent."
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "further-reading",
      children: "Further reading"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "/blog/idempotent-consumer/",
          children: "Idempotent consumer"
        }), ": why a replayed record must give the same result."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "/blog/retry-with-backoff/",
          children: "Retry with backoff"
        }), ": how to space the attempts."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "/blog/competing-consumers/",
          children: "Competing consumers"
        }), ": why a partition has one consumer, and what that means for lag."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.a, {
          href: "/blog/event-driven-small-and-large-payloads/",
          children: "Event-driven messaging with small and large payloads"
        }), ": how to keep large payloads out of the broker, which also keeps them out of the dead-letter topic."]
      }), "\n"]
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

const url = "src/content/blog/dead-letter-queue.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/dead-letter-queue.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/dead-letter-queue.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
