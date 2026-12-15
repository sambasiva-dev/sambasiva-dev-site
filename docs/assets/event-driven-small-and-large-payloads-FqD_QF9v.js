import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead, l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import { $ as $$PatternScene } from './PatternScene-CqIsFGle.js';
/* empty css                                                                          */
/* empty css                                                                           */
import { $ as $$CodeTabs } from './CodeTabs-CWSVOjzv.js';
import 'clsx';

const $$PayloadProblemScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "small" },
      labels: { note: "a 2 KB order event", qlabel: "message limit 1 MB \xB7 accepted" },
      title: "Small events fit the broker",
      text: "An order event of about 2 KB crosses the broker in one hop and reaches a consumer. Brokers are built for many small messages like this one."
    },
    {
      attrs: { stage: "large" },
      labels: { note: "the same publish call, now with a 3 MB document inside", qlabel: "MESSAGE_TOO_LARGE \xB7 send rejected" },
      title: "A 3 MB document does not fit",
      text: "The same call now carries a 3 MB document. Kafka clients refuse records over 1 MB by default, and brokers enforce their own limit too. The event never reaches a consumer."
    },
    {
      attrs: { stage: "fanout" },
      labels: { note: "three consumers \xD7 3 MB = 9 MB moved for one event", qlabel: "the topic slows for every consumer" },
      title: "Even when it fits, big messages hurt everyone",
      text: "Raise the limit and the message gets through, but each consumer receives its own full copy. One event now moves 9 MB, the topic fills disk and replication faster, and small events queue behind large ones."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated problem: a large payload is rejected by the broker and multiplied across consumers", "data-astro-cid-kvtm2on6": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 320" role="img" aria-labelledby="pl-title" data-astro-cid-kvtm2on6> <title id="pl-title">An order service sends a small event that reaches the broker, then a 3 MB message that the broker rejects, then copies of a large message sent to three consumers</title> <rect x="40" y="120" width="130" height="80" rx="14" data-astro-cid-kvtm2on6></rect> <text class="lbl" x="105" y="152" data-astro-cid-kvtm2on6>Order service</text> <text class="sub" x="105" y="176" data-astro-cid-kvtm2on6>publishes events</text> <rect class="pl-broker" x="330" y="100" width="170" height="120" rx="14" data-astro-cid-kvtm2on6></rect> <text class="lbl" x="415" y="146" data-astro-cid-kvtm2on6>Kafka topic</text> <text class="sub" x="415" y="168" data-astro-cid-kvtm2on6>document-events</text> <text class="sub" x="415" y="200" data-label="qlabel" data-astro-cid-kvtm2on6>message limit 1 MB · accepted</text> <line class="wire" x1="170" y1="160" x2="330" y2="160" data-astro-cid-kvtm2on6></line> <line class="wire" x1="500" y1="160" x2="620" y2="68" data-astro-cid-kvtm2on6></line> <line class="wire" x1="500" y1="160" x2="620" y2="160" data-astro-cid-kvtm2on6></line> <line class="wire" x1="500" y1="160" x2="620" y2="252" data-astro-cid-kvtm2on6></line> <rect x="620" y="40" width="160" height="56" rx="12" data-astro-cid-kvtm2on6></rect> <text class="lbl" x="700" y="64" data-astro-cid-kvtm2on6>Consumer A</text> <text class="sub" x="700" y="84" data-astro-cid-kvtm2on6>copy of the event</text> <rect x="620" y="132" width="160" height="56" rx="12" data-astro-cid-kvtm2on6></rect> <text class="lbl" x="700" y="156" data-astro-cid-kvtm2on6>Consumer B</text> <text class="sub" x="700" y="176" data-astro-cid-kvtm2on6>copy of the event</text> <rect x="620" y="224" width="160" height="56" rx="12" data-astro-cid-kvtm2on6></rect> <text class="lbl" x="700" y="248" data-astro-cid-kvtm2on6>Consumer C</text> <text class="sub" x="700" y="268" data-astro-cid-kvtm2on6>copy of the event</text> <text class="mono" x="400" y="312" data-label="note" data-astro-cid-kvtm2on6>a 2 KB order event</text> <circle class="pk pl-small" cx="100" cy="160" r="6" data-astro-cid-kvtm2on6></circle> <circle class="pk pl-big" cx="100" cy="160" r="16" data-astro-cid-kvtm2on6></circle> <circle class="pk pl-copy pl-copy-a" cx="500" cy="160" r="9" data-astro-cid-kvtm2on6></circle> <circle class="pk pl-copy pl-copy-b" cx="500" cy="160" r="9" data-astro-cid-kvtm2on6></circle> <circle class="pk pl-copy pl-copy-c" cx="500" cy="160" r="9" data-astro-cid-kvtm2on6></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PayloadProblemScene.astro", void 0);

const $$PayloadSolutionScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "route" },
      labels: { note: "at or below 256 KB: the whole event goes inline", routelabel: "256 KB limit" },
      title: "Check the size before you publish",
      text: "The publisher measures the document. At or below 256 KB the whole event goes inline, as in the first walkthrough. Above that limit it takes the claim-check path."
    },
    {
      attrs: { stage: "upload" },
      labels: { note: "the 3 MB document is written to blob storage first", routelabel: "over 256 KB", blobsub: "stored under a unique key" },
      title: "Store the large payload first",
      text: "The publisher writes the 3 MB document to blob storage under a unique key and computes its SHA-256 checksum. The blob exists before any message points to it."
    },
    {
      attrs: { stage: "ticket" },
      labels: { note: "the envelope is about 400 bytes, whatever the document size", blobsub: "stored under a unique key" },
      title: "Publish a small envelope with the claim",
      text: "The envelope carries the message ID, event type, size, checksum and blob key. The broker handles a few hundred bytes, so its limits and speed no longer depend on the document size."
    },
    {
      attrs: { stage: "fetch" },
      labels: { note: "read the envelope, download the blob, verify the checksum", blobsub: "read by key, checksum verified" },
      title: "The consumer redeems the claim",
      text: "The consumer downloads the blob with the key from the envelope and checks the SHA-256. Then it processes the document. A blob that is already gone means the message was handled earlier, so the consumer skips it."
    },
    {
      attrs: { stage: "cleanup" },
      labels: { note: "after success: delete the blob, then commit the offset", blobsub: "deleted after success" },
      title: "Delete the blob, then commit",
      text: "Only after the work succeeds does the consumer delete the blob and commit the offset. A one-day lifecycle rule removes blobs that a failed publish left behind, so storage does not grow forever."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated solution: small events go inline, large documents go to blob storage with a claim ticket on the broker", "data-astro-cid-i4ve2rhe": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 320" role="img" aria-labelledby="ps-title" data-astro-cid-i4ve2rhe> <title id="ps-title">An order service measures the payload. Small events go through the broker inline. Large documents go to blob storage, and the broker carries a claim ticket. The consumer downloads the blob and deletes it after processing.</title> <rect x="30" y="120" width="130" height="80" rx="14" data-astro-cid-i4ve2rhe></rect> <text class="lbl" x="95" y="152" data-astro-cid-i4ve2rhe>Order service</text> <text class="sub" x="95" y="176" data-astro-cid-i4ve2rhe>publishes event</text> <rect class="ps-router" x="210" y="120" width="120" height="80" rx="14" data-astro-cid-i4ve2rhe></rect> <text class="lbl" x="270" y="152" data-astro-cid-i4ve2rhe>Size check</text> <text class="sub" x="270" y="176" data-label="routelabel" data-astro-cid-i4ve2rhe>256 KB limit</text> <rect class="ps-kafka" x="390" y="30" width="180" height="80" rx="14" data-astro-cid-i4ve2rhe></rect> <text class="lbl" x="480" y="62" data-astro-cid-i4ve2rhe>Kafka topic</text> <text class="sub" x="480" y="88" data-astro-cid-i4ve2rhe>envelope only</text> <rect class="ps-blob" x="390" y="210" width="180" height="80" rx="14" data-astro-cid-i4ve2rhe></rect> <text class="lbl" x="480" y="242" data-astro-cid-i4ve2rhe>Blob storage</text> <text class="sub" x="480" y="268" data-label="blobsub" data-astro-cid-i4ve2rhe>payload bytes</text> <rect x="620" y="120" width="150" height="80" rx="14" data-astro-cid-i4ve2rhe></rect> <text class="lbl" x="695" y="152" data-astro-cid-i4ve2rhe>Consumer</text> <text class="sub" x="695" y="176" data-astro-cid-i4ve2rhe>processes document</text> <line class="wire ps-w-pr" x1="160" y1="160" x2="210" y2="160" data-astro-cid-i4ve2rhe></line> <line class="wire ps-w-rk" x1="330" y1="150" x2="390" y2="85" data-astro-cid-i4ve2rhe></line> <line class="wire ps-w-rb" x1="330" y1="170" x2="390" y2="245" data-astro-cid-i4ve2rhe></line> <line class="wire ps-w-kc" x1="570" y1="85" x2="620" y2="150" data-astro-cid-i4ve2rhe></line> <line class="wire ps-w-bc" x1="570" y1="245" x2="620" y2="170" data-astro-cid-i4ve2rhe></line> <text class="mono" x="400" y="312" data-label="note" data-astro-cid-i4ve2rhe>at or below 256 KB: the whole event goes inline</text> <circle class="pk ps-inline" cx="95" cy="160" r="6" data-astro-cid-i4ve2rhe></circle> <circle class="pk ps-big" cx="95" cy="160" r="16" data-astro-cid-i4ve2rhe></circle> <circle class="pk ps-ticket" cx="270" cy="160" r="6" data-astro-cid-i4ve2rhe></circle> <circle class="pk ps-fetch" cx="480" cy="250" r="8" data-astro-cid-i4ve2rhe></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PayloadSolutionScene.astro", void 0);

const __vite_glob_0_0 = "# Event-driven publishing with small and large payloads\n\nThree runnable examples of the same design: small events travel inline, and large documents are stored in blob storage with only a claim ticket in the message. The examples are the code behind the blog post \"Event-Driven Messaging with Small and Large Payloads\".\n\n| Folder | Stack |\n| --- | --- |\n| `springboot-webflux/` | Spring Boot 3.5, WebFlux, reactor-kafka, AWS SDK v2 (async) |\n| `dotnet/` | ASP.NET Core (.NET 10), Confluent.Kafka, AWS SDK for .NET |\n| `nodejs/` | Node.js 22+, Express 5, kafkajs, AWS SDK for JavaScript v3 |\n| `docker-compose.yml` | Shared infrastructure: Kafka, the topic, MinIO (S3-compatible storage) |\n\n## Shared contract\n\nAll three examples implement the same HTTP API, message format, and settings, so you can compare them side by side.\n\n### HTTP API\n\n`POST /publish` accepts any JSON document. Query parameter `forceInline=true` sends the document inline regardless of size. This exists only to show the failure case.\n\n| Response | Meaning |\n| --- | --- |\n| `202 Accepted` with `{ messageId, mode, payloadBytes }` | The event was published. `mode` is `inline` or `claim-check`. |\n| `413 Payload Too Large` | The producer or broker refused the message because it is too large. |\n| `502 Bad Gateway` | Any other publish failure. |\n\n### Message envelope\n\nThe envelope is what travels through the broker. The record key is `messageId`. The header `x-payload-mode` carries `inline` or `claim-check`.\n\nInline (small payload):\n\n```json\n{\n  \"messageId\": \"7889d2ea-ff04-4a47-8587-251e664559bb\",\n  \"eventType\": \"document.submitted\",\n  \"mode\": \"inline\",\n  \"contentType\": \"application/json\",\n  \"payloadBytes\": 49,\n  \"sha256\": \"9f2c...e41a\",\n  \"payload\": { \"id\": \"order-1001\", \"total\": 42.5, \"currency\": \"EUR\" },\n  \"publishedAt\": \"2026-12-14T10:15:30.123Z\"\n}\n```\n\nClaim check (large payload):\n\n```json\n{\n  \"messageId\": \"94cbcee3-9ad1-4498-97ac-42441f380b44\",\n  \"eventType\": \"document.submitted\",\n  \"mode\": \"claim-check\",\n  \"contentType\": \"application/json\",\n  \"payloadBytes\": 3000027,\n  \"sha256\": \"5b1a...07cd\",\n  \"claimCheck\": { \"bucket\": \"payload-store\", \"key\": \"claims/94cbcee3-9ad1-4498-97ac-42441f380b44.json\" },\n  \"publishedAt\": \"2026-12-14T10:15:31.456Z\"\n}\n```\n\nThe stored blob is the exact JSON document, byte for byte. The consumer checks its SHA-256 against `sha256` before it processes the document.\n\n### Settings\n\nEach example reads these values from its own configuration file, and each one can be overridden by an environment variable (the .NET example uses `Payloads__...` names).\n\n| Setting | Default | Purpose |\n| --- | --- | --- |\n| `KAFKA_BROKERS` | `localhost:9092` | Broker address |\n| `KAFKA_TOPIC` | `document-events` | Topic for envelopes |\n| `CONSUMER_GROUP` | `document-processor` | Consumer group |\n| `INLINE_LIMIT_BYTES` | `262144` (256 KB) | Payloads at or below this size go inline |\n| `S3_ENDPOINT` | `http://localhost:9000` | S3 or MinIO endpoint |\n| `S3_REGION` | `us-east-1` | Region |\n| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | `minioadmin` / `minioadmin` | Credentials (local only) |\n| `S3_BUCKET` | `payload-store` | Bucket for claim-check blobs |\n\n## Run it\n\n1. Start the infrastructure. This starts Kafka, creates the topic, starts MinIO, and creates the bucket with a 1-day lifecycle rule.\n\n   ```bash\n   docker compose up -d --wait\n   ```\n\n2. Pick one example and run it on port 8080:\n\n   ```bash\n   # Spring Boot\n   cd springboot-webflux && mvn spring-boot:run\n\n   # .NET\n   cd dotnet && dotnet run\n\n   # Node.js\n   cd nodejs && npm install && npm start\n   ```\n\n   Run one example at a time. They share the topic and the consumer group, so two running together would split the messages between them.\n\n3. Publish a small event and a large one, then watch the consumer log:\n\n   ```bash\n   curl -s -X POST localhost:8080/publish -H 'content-type: application/json' \\\n     -d '{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'\n\n   printf '{\"id\":\"doc-2001\",\"body\":\"%s\"}' \"$(head -c 3000000 /dev/zero | tr '\\0' 'x')\" > /tmp/large.json\n   curl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json\n   curl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json\n   ```\n\n4. Open the MinIO console at http://localhost:9001 (minioadmin / minioadmin). The `claims/` objects appear while a message is in flight and are removed after the consumer finishes.\n\n5. Stop everything with `docker compose down -v`.\n\n## Folder map\n\n```text\nevent-driven-payloads/\n├── docker-compose.yml\n├── springboot-webflux/   Maven project (pom.xml, src/main/java, src/main/resources)\n├── dotnet/               .NET project (csproj, Program.cs, Services/, Models/)\n└── nodejs/               npm project (package.json, src/)\n```\n";

const __vite_glob_0_1 = "name: payload-claim-check\n\n# Local infrastructure shared by all three examples.\n#   kafka       the message broker (single node, KRaft mode, no ZooKeeper)\n#   topic-init  creates the document-events topic once the broker is healthy\n#   minio       S3-compatible blob storage for large payloads (the claim-check store)\n#   minio-init  creates the bucket and a 1-day lifecycle rule that removes orphaned blobs\n#\n# Start everything and wait for the health checks:  docker compose up -d --wait\n\nservices:\n  kafka:\n    image: apache/kafka:3.9.0\n    ports:\n      - \"9092:9092\"   # the apps on your machine connect here\n    environment:\n      KAFKA_NODE_ID: 1\n      KAFKA_PROCESS_ROLES: broker,controller\n      KAFKA_LISTENERS: PLAINTEXT://:9092,INTERNAL://:29092,CONTROLLER://:9093\n      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092,INTERNAL://kafka:29092\n      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER\n      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT,INTERNAL:PLAINTEXT\n      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093\n      KAFKA_INTER_BROKER_LISTENER_NAME: INTERNAL\n      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1\n      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0\n      CLUSTER_ID: MkU3OEVBNTcwNTJENDM2Qk\n    healthcheck:\n      test: [\"CMD-SHELL\", \"/opt/kafka/bin/kafka-broker-api-versions.sh --bootstrap-server kafka:29092 > /dev/null 2>&1\"]\n      interval: 5s\n      timeout: 10s\n      retries: 30\n\n  topic-init:\n    image: apache/kafka:3.9.0\n    depends_on:\n      kafka:\n        condition: service_healthy\n    entrypoint: [\"/bin/sh\", \"-c\"]\n    command:\n      - /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:29092 --create --if-not-exists --topic document-events --partitions 3\n\n  minio:\n    image: quay.io/minio/minio:latest\n    command: server /data --console-address \":9001\"\n    ports:\n      - \"9000:9000\"   # S3 API\n      - \"9001:9001\"   # web console (login: minioadmin / minioadmin)\n    environment:\n      MINIO_ROOT_USER: minioadmin\n      MINIO_ROOT_PASSWORD: minioadmin\n    volumes:\n      - minio-data:/data\n\n  minio-init:\n    image: quay.io/minio/mc:latest\n    depends_on:\n      - minio\n    entrypoint: [\"/bin/sh\", \"-c\"]\n    command:\n      - |\n        until mc alias set local http://minio:9000 minioadmin minioadmin; do sleep 1; done\n        mc mb --ignore-existing local/payload-store\n        mc ilm rule add --expire-days 1 local/payload-store || true\n        echo \"payload-store bucket ready\"\n\nvolumes:\n  minio-data:\n";

const __vite_glob_0_2 = "using System.Text.Json;\n\nnamespace PayloadClaimCheck.Models;\n\n/// The message that travels through the broker. Same JSON shape in every language example.\n/// Mode \"inline\" fills Payload. Mode \"claim-check\" fills ClaimCheck.\npublic sealed record Envelope(\n    string MessageId,\n    string EventType,\n    string Mode,\n    string ContentType,\n    long PayloadBytes,\n    string Sha256,\n    JsonElement? Payload,\n    ClaimCheck? ClaimCheck,\n    DateTimeOffset PublishedAt);\n\npublic sealed record ClaimCheck(string Bucket, string Key);\n";

const __vite_glob_0_3 = "namespace PayloadClaimCheck.Models;\n\npublic sealed record PublishResult(string MessageId, string Mode, long PayloadBytes);\n";

const __vite_glob_0_4 = "namespace PayloadClaimCheck.Options;\n\n/// Bound from the \"Payloads\" section of appsettings.json. Override with environment variables,\n/// for example Payloads__Storage__Endpoint=http://localhost:9000.\npublic sealed class PayloadOptions\n{\n    public string BootstrapServers { get; set; } = \"localhost:9092\";\n    public string Topic { get; set; } = \"document-events\";\n    public string ConsumerGroup { get; set; } = \"document-processor\";\n\n    /// Payloads at or below this size travel inline. Larger ones use the claim-check path.\n    public long InlineLimitBytes { get; set; } = 262_144;\n\n    public StorageOptions Storage { get; set; } = new();\n}\n\npublic sealed class StorageOptions\n{\n    public string Endpoint { get; set; } = \"http://localhost:9000\";\n    public string Region { get; set; } = \"us-east-1\";\n    public string AccessKey { get; set; } = \"minioadmin\";\n    public string SecretKey { get; set; } = \"minioadmin\";\n    public string Bucket { get; set; } = \"payload-store\";\n}\n";

const __vite_glob_0_5 = "<Project Sdk=\"Microsoft.NET.Sdk.Web\">\n\n  <PropertyGroup>\n    <TargetFramework>net10.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <RootNamespace>PayloadClaimCheck</RootNamespace>\n  </PropertyGroup>\n\n  <ItemGroup>\n    <!-- Kafka producer and consumer. -->\n    <PackageReference Include=\"Confluent.Kafka\" Version=\"2.16.0\" />\n    <!-- S3 client. Works with AWS S3 and with MinIO through ServiceURL. -->\n    <PackageReference Include=\"AWSSDK.S3\" Version=\"3.7.511\" />\n  </ItemGroup>\n\n</Project>\n";

const __vite_glob_0_6 = "using System.Text.Json;\nusing Amazon.Runtime;\nusing Amazon.S3;\nusing Confluent.Kafka;\nusing Microsoft.Extensions.Options;\nusing PayloadClaimCheck.Options;\nusing PayloadClaimCheck.Services;\n\nvar builder = WebApplication.CreateBuilder(args);\n\nbuilder.Services.Configure<PayloadOptions>(builder.Configuration.GetSection(\"Payloads\"));\n\n// S3 client. ServiceURL and ForcePathStyle point it at MinIO locally.\nbuilder.Services.AddSingleton<IAmazonS3>(sp =>\n{\n    var storage = sp.GetRequiredService<IOptions<PayloadOptions>>().Value.Storage;\n    return new AmazonS3Client(\n        new BasicAWSCredentials(storage.AccessKey, storage.SecretKey),\n        new AmazonS3Config\n        {\n            ServiceURL = storage.Endpoint,\n            AuthenticationRegion = storage.Region,\n            ForcePathStyle = true,\n        });\n});\n\n// One producer for the whole app. Idempotence prevents duplicates when the producer retries.\nbuilder.Services.AddSingleton<IProducer<string, string>>(sp =>\n{\n    var options = sp.GetRequiredService<IOptions<PayloadOptions>>().Value;\n    return new ProducerBuilder<string, string>(new ProducerConfig\n    {\n        BootstrapServers = options.BootstrapServers,\n        Acks = Acks.All,\n        EnableIdempotence = true,\n    }).Build();\n});\n\nbuilder.Services.AddSingleton<ClaimStore>();\nbuilder.Services.AddSingleton<PublishService>();\nbuilder.Services.AddHostedService<ConsumerService>();\n\nvar app = builder.Build();\n\n// A nullable bool makes ?forceInline optional. A plain bool query parameter is required in minimal APIs.\napp.MapPost(\"/publish\", async (JsonElement document, bool? forceInline, PublishService publisher, CancellationToken ct) =>\n{\n    try\n    {\n        var result = await publisher.PublishAsync(document, forceInline ?? false, ct);\n        return Results.Accepted(value: result);\n    }\n    catch (ProduceException<string, string> ex) when (ex.Error.Code == ErrorCode.MsgSizeTooLarge)\n    {\n        return Results.Problem(\n            statusCode: StatusCodes.Status413PayloadTooLarge,\n            title: \"MESSAGE_TOO_LARGE\",\n            detail: ex.Error.Reason);\n    }\n});\n\napp.Run();\n";

const __vite_glob_0_7 = "# .NET example (ASP.NET Core)\n\nPublishes events with an inline payload for small documents and a claim-check reference for large ones. A hosted background service consumes the topic, resolves references, and deletes the blob after the work succeeds.\n\n## Prerequisites\n\n- .NET 10 SDK\n- Docker (for Kafka and MinIO)\n\n## Run it\n\nFrom `examples/event-driven-payloads`:\n\n```bash\ndocker compose up -d\n```\n\nFrom this folder:\n\n```bash\ndotnet run\n```\n\nThe service listens on port 8080. The defaults in `appsettings.json` match the Docker Compose file. Override any value with an environment variable using double underscores, for example `Payloads__BootstrapServers=otherhost:9092`.\n\n## Try it\n\n```bash\n# 1. Small document: travels inline\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' \\\n  -d '{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'\n\n# 2. Create a 3 MB document\nprintf '{\"id\":\"doc-2001\",\"body\":\"%s\"}' \"$(head -c 3000000 /dev/zero | tr '\\0' 'x')\" > /tmp/large.json\n\n# 3. Same document through the claim-check path\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json\n\n# 4. Same document forced inline: the producer rejects it (HTTP 413)\ncurl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json\n```\n\n## Files to read first\n\n- `Program.cs`: wiring, the S3 client, the producer, and the `/publish` endpoint\n- `Services/PublishService.cs`: the size decision and the store-then-publish order\n- `Services/ConsumerService.cs`: resolve, verify, process, delete, commit\n- `Services/ClaimStore.cs`: S3 access, including the missing-blob case\n";

const __vite_glob_0_8 = "using Amazon.S3;\nusing Amazon.S3.Model;\nusing Microsoft.Extensions.Options;\nusing PayloadClaimCheck.Options;\n\nnamespace PayloadClaimCheck.Services;\n\n/// Blob storage for large payloads.\npublic sealed class ClaimStore(IAmazonS3 s3, IOptions<PayloadOptions> options)\n{\n    public string Bucket { get; } = options.Value.Storage.Bucket;\n\n    public async Task PutAsync(string key, byte[] bytes, CancellationToken ct)\n    {\n        using var stream = new MemoryStream(bytes);\n        await s3.PutObjectAsync(new PutObjectRequest\n        {\n            BucketName = Bucket,\n            Key = key,\n            ContentType = \"application/json\",\n            InputStream = stream,\n        }, ct);\n    }\n\n    /// Returns null when the blob does not exist.\n    public async Task<byte[]?> GetAsync(string key, CancellationToken ct)\n    {\n        try\n        {\n            using var response = await s3.GetObjectAsync(Bucket, key, ct);\n            using var buffer = new MemoryStream();\n            await response.ResponseStream.CopyToAsync(buffer, ct);\n            return buffer.ToArray();\n        }\n        catch (AmazonS3Exception ex) when (ex.ErrorCode == \"NoSuchKey\")\n        {\n            return null;\n        }\n    }\n\n    public Task DeleteAsync(string key, CancellationToken ct) =>\n        s3.DeleteObjectAsync(Bucket, key, ct);\n}\n";

const __vite_glob_0_9 = "using System.IO;\nusing System.Text.Json;\nusing Confluent.Kafka;\nusing Microsoft.Extensions.Options;\nusing PayloadClaimCheck.Models;\nusing PayloadClaimCheck.Options;\nusing PayloadClaimCheck.Util;\n\nnamespace PayloadClaimCheck.Services;\n\n/// Reads envelopes from the topic. Claim-check messages are resolved, verified, processed and deleted.\npublic sealed class ConsumerService(\n    ClaimStore claims,\n    IOptions<PayloadOptions> options,\n    ILogger<ConsumerService> logger) : BackgroundService\n{\n    private readonly PayloadOptions _options = options.Value;\n\n    // Confluent's Consume() blocks its thread, so the loop runs on a worker thread.\n    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>\n        Task.Run(() => ConsumeLoopAsync(stoppingToken), stoppingToken);\n\n    private async Task ConsumeLoopAsync(CancellationToken ct)\n    {\n        using var consumer = new ConsumerBuilder<string, string>(new ConsumerConfig\n        {\n            BootstrapServers = _options.BootstrapServers,\n            GroupId = _options.ConsumerGroup,\n            AutoOffsetReset = AutoOffsetReset.Earliest,\n            EnableAutoCommit = false,\n        }).Build();\n\n        consumer.Subscribe(_options.Topic);\n        logger.LogInformation(\"Consumer started on topic {Topic}\", _options.Topic);\n\n        while (!ct.IsCancellationRequested)\n        {\n            ConsumeResult<string, string> result;\n            try\n            {\n                result = consumer.Consume(ct);\n            }\n            catch (OperationCanceledException)\n            {\n                break;\n            }\n\n            try\n            {\n                await HandleAsync(result.Message.Value, ct);\n            }\n            catch (Exception ex) when (ex is not OperationCanceledException)\n            {\n                // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.\n                logger.LogError(ex, \"Failed to process offset {Offset}\", result.TopicPartitionOffset);\n            }\n\n            // Commit only after the message has been handled (or deliberately skipped).\n            consumer.Commit(result);\n        }\n\n        consumer.Close();\n    }\n\n    private async Task HandleAsync(string json, CancellationToken ct)\n    {\n        var envelope = JsonSerializer.Deserialize<Envelope>(json, Json.Options)\n            ?? throw new InvalidDataException(\"Empty envelope\");\n\n        if (envelope.Mode == \"inline\")\n        {\n            logger.LogInformation(\"Inline message {MessageId} ({Bytes} bytes)\", envelope.MessageId, envelope.PayloadBytes);\n            Process(envelope.Payload!.Value, envelope.MessageId);\n            return;\n        }\n\n        if (envelope.Mode == \"claim-check\" && envelope.ClaimCheck is { } claim)\n        {\n            byte[]? bytes = await claims.GetAsync(claim.Key, ct);\n            if (bytes is null)\n            {\n                // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.\n                logger.LogWarning(\"Claim {Key} not found. Treating as already processed.\", claim.Key);\n                return;\n            }\n\n            if (Checksums.Sha256Hex(bytes) != envelope.Sha256)\n            {\n                throw new InvalidDataException($\"Checksum mismatch for {envelope.MessageId}\");\n            }\n\n            using var document = JsonDocument.Parse(bytes);\n            Process(document.RootElement, envelope.MessageId);\n\n            // Delete only after the work succeeds.\n            await claims.DeleteAsync(claim.Key, ct);\n            return;\n        }\n\n        throw new InvalidDataException($\"Unknown mode: {envelope.Mode}\");\n    }\n\n    private void Process(JsonElement document, string messageId)\n    {\n        int fields = document.ValueKind == JsonValueKind.Object ? document.EnumerateObject().Count() : 0;\n        logger.LogInformation(\"Processed document for message {MessageId} ({Fields} top-level fields)\", messageId, fields);\n    }\n}\n";

const __vite_glob_0_10 = "using System.Text;\nusing System.Text.Json;\nusing Confluent.Kafka;\nusing Microsoft.Extensions.Options;\nusing PayloadClaimCheck.Models;\nusing PayloadClaimCheck.Options;\nusing PayloadClaimCheck.Util;\n\nnamespace PayloadClaimCheck.Services;\n\n/// The publishing side. It decides between the inline path and the claim-check path,\n/// then sends one envelope to the broker.\npublic sealed class PublishService(\n    ClaimStore claims,\n    IProducer<string, string> producer,\n    IOptions<PayloadOptions> options)\n{\n    public const string EventType = \"document.submitted\";\n\n    private readonly PayloadOptions _options = options.Value;\n\n    /// forceInline = true sends any size inline. Used only to show what happens without claim check.\n    public async Task<PublishResult> PublishAsync(JsonElement document, bool forceInline, CancellationToken ct)\n    {\n        byte[] bytes = JsonSerializer.SerializeToUtf8Bytes(document, Json.Options);\n        string messageId = Guid.NewGuid().ToString();\n        string sha256 = Checksums.Sha256Hex(bytes);\n        bool inline = forceInline || bytes.Length <= _options.InlineLimitBytes;\n\n        Envelope envelope;\n        if (inline)\n        {\n            envelope = new Envelope(messageId, EventType, \"inline\", \"application/json\",\n                bytes.Length, sha256, document, null, DateTimeOffset.UtcNow);\n        }\n        else\n        {\n            // Step 1: store the blob first, so a reference never points at a missing object.\n            string key = $\"claims/{messageId}.json\";\n            await claims.PutAsync(key, bytes, ct);\n\n            // Step 2: publish only the small envelope with the claim.\n            envelope = new Envelope(messageId, EventType, \"claim-check\", \"application/json\",\n                bytes.Length, sha256, null, new ClaimCheck(claims.Bucket, key), DateTimeOffset.UtcNow);\n        }\n\n        await SendAsync(envelope, ct);\n        return new PublishResult(messageId, envelope.Mode, bytes.Length);\n    }\n\n    private async Task SendAsync(Envelope envelope, CancellationToken ct)\n    {\n        var message = new Message<string, string>\n        {\n            Key = envelope.MessageId,\n            Value = JsonSerializer.Serialize(envelope, Json.Options),\n            Headers = new Headers { { \"x-payload-mode\", Encoding.UTF8.GetBytes(envelope.Mode) } },\n        };\n        await producer.ProduceAsync(_options.Topic, message, ct);\n    }\n}\n";

const __vite_glob_0_11 = "using System.Security.Cryptography;\nusing System.Text.Json;\nusing System.Text.Json.Serialization;\n\nnamespace PayloadClaimCheck.Util;\n\npublic static class Json\n{\n    /// camelCase names (matching the Java and Node.js examples). Null fields are left out.\n    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)\n    {\n        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,\n    };\n}\n\npublic static class Checksums\n{\n    /// Lowercase hex SHA-256, the same value the Java and Node.js examples produce.\n    public static string Sha256Hex(byte[] bytes) =>\n        Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();\n}\n";

const __vite_glob_0_12 = "{\n  \"Logging\": {\n    \"LogLevel\": {\n      \"Default\": \"Information\",\n      \"Microsoft.AspNetCore\": \"Warning\"\n    }\n  },\n  \"AllowedHosts\": \"*\",\n  \"Urls\": \"http://localhost:8080\",\n  \"Payloads\": {\n    \"BootstrapServers\": \"localhost:9092\",\n    \"Topic\": \"document-events\",\n    \"ConsumerGroup\": \"document-processor\",\n    \"InlineLimitBytes\": 262144,\n    \"Storage\": {\n      \"Endpoint\": \"http://localhost:9000\",\n      \"Region\": \"us-east-1\",\n      \"AccessKey\": \"minioadmin\",\n      \"SecretKey\": \"minioadmin\",\n      \"Bucket\": \"payload-store\"\n    }\n  }\n}\n";

const __vite_glob_0_13 = "# Node.js example (Express and kafkajs)\n\nPublishes events with an inline payload for small documents and a claim-check reference for large ones. The same process runs the consumer, which resolves references, verifies checksums, and deletes blobs after the work succeeds.\n\n## Prerequisites\n\n- Node.js 22 or newer\n- Docker (for Kafka and MinIO)\n\n## Run it\n\nFrom `examples/event-driven-payloads`:\n\n```bash\ndocker compose up -d\n```\n\nFrom this folder:\n\n```bash\nnpm install\nnpm start\n```\n\nThe service listens on port 8080. Defaults in `src/config.js` match the Docker Compose file. Override any of them with an environment variable, for example `KAFKA_BROKERS=otherhost:9092`.\n\n## Try it\n\n```bash\n# 1. Small document: travels inline\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' \\\n  -d '{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'\n\n# 2. Create a 3 MB document\nprintf '{\"id\":\"doc-2001\",\"body\":\"%s\"}' \"$(head -c 3000000 /dev/zero | tr '\\0' 'x')\" > /tmp/large.json\n\n# 3. Same document through the claim-check path\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json\n\n# 4. Same document forced inline: the broker rejects it (HTTP 413)\ncurl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json\n```\n\n## Files to read first\n\n- `src/publisher.js`: the size decision and the store-then-publish order\n- `src/consumer.js`: resolve, verify, process, delete\n- `src/storage.js`: S3 access, including the missing-blob case\n- `src/envelope.js`: the message contract and the checksum\n";

const __vite_glob_0_14 = "{\n  \"name\": \"payload-claim-check-node\",\n  \"version\": \"1.0.0\",\n  \"private\": true,\n  \"description\": \"Event-driven publishing with inline and claim-check payloads (Node.js)\",\n  \"type\": \"module\",\n  \"engines\": {\n    \"node\": \">=22\"\n  },\n  \"scripts\": {\n    \"start\": \"node src/server.js\"\n  },\n  \"dependencies\": {\n    \"@aws-sdk/client-s3\": \"^3.1190.0\",\n    \"express\": \"^5.3.0\",\n    \"kafkajs\": \"^2.2.4\"\n  }\n}\n";

const __vite_glob_0_15 = "// Every value can be overridden with an environment variable. Defaults match docker-compose.yml.\nconst env = process.env;\n\nexport const config = {\n  port: Number(env.PORT ?? 8080),\n  kafka: {\n    brokers: (env.KAFKA_BROKERS ?? 'localhost:9092').split(','),\n    topic: env.KAFKA_TOPIC ?? 'document-events',\n    consumerGroup: env.CONSUMER_GROUP ?? 'document-processor',\n  },\n  // Payloads at or below this size travel inline. Larger ones use the claim-check path.\n  inlineLimitBytes: Number(env.INLINE_LIMIT_BYTES ?? 262144),\n  storage: {\n    endpoint: env.S3_ENDPOINT ?? 'http://localhost:9000',\n    region: env.S3_REGION ?? 'us-east-1',\n    accessKeyId: env.S3_ACCESS_KEY ?? 'minioadmin',\n    secretAccessKey: env.S3_SECRET_KEY ?? 'minioadmin',\n    bucket: env.S3_BUCKET ?? 'payload-store',\n  },\n};\n";

const __vite_glob_0_16 = "import { config } from './config.js';\nimport { sha256Hex } from './envelope.js';\nimport { consumer } from './kafka.js';\nimport { getObject, deleteObject } from './storage.js';\n\nexport async function startConsumer() {\n  await consumer.connect();\n  await consumer.subscribe({ topic: config.kafka.topic, fromBeginning: true });\n\n  // kafkajs commits an offset after eachMessage resolves, so a message is acknowledged only after it is handled.\n  await consumer.run({\n    eachMessage: async ({ message }) => {\n      try {\n        await handle(message.value.toString());\n      } catch (error) {\n        // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.\n        console.error(`Failed to process offset ${message.offset}: ${error.message}`);\n      }\n    },\n  });\n\n  console.log(`Consumer started on topic ${config.kafka.topic}`);\n}\n\nasync function handle(json) {\n  const envelope = JSON.parse(json);\n\n  if (envelope.mode === 'inline') {\n    console.log(`Inline message ${envelope.messageId} (${envelope.payloadBytes} bytes)`);\n    processDocument(envelope.payload, envelope.messageId);\n    return;\n  }\n\n  if (envelope.mode === 'claim-check') {\n    const { key } = envelope.claimCheck;\n    const bytes = await getObject(key);\n\n    if (bytes === null) {\n      // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.\n      console.warn(`Claim ${key} not found. Treating as already processed.`);\n      return;\n    }\n\n    if (sha256Hex(bytes) !== envelope.sha256) {\n      throw new Error(`Checksum mismatch for ${envelope.messageId}`);\n    }\n\n    processDocument(JSON.parse(bytes.toString()), envelope.messageId);\n\n    // Delete only after the work succeeds.\n    await deleteObject(key);\n    return;\n  }\n\n  throw new Error(`Unknown mode: ${envelope.mode}`);\n}\n\nfunction processDocument(document, messageId) {\n  console.log(`Processed document for message ${messageId} (${Object.keys(document).length} top-level fields)`);\n}\n";

const __vite_glob_0_17 = "import { createHash } from 'node:crypto';\n\nexport const EVENT_TYPE = 'document.submitted';\n\n// Lowercase hex SHA-256, the same value the Java and .NET examples produce.\nexport const sha256Hex = (bytes) => createHash('sha256').update(bytes).digest('hex');\n\n// Builds the message that travels through the broker. Same JSON shape in every language example.\n// mode 'inline' carries the whole document in `payload`.\n// mode 'claim-check' carries a pointer to the blob in `claimCheck`.\nexport function createEnvelope({ messageId, bytes, mode, document, claimCheck }) {\n  return {\n    messageId,\n    eventType: EVENT_TYPE,\n    mode,\n    contentType: 'application/json',\n    payloadBytes: bytes.length,\n    sha256: sha256Hex(bytes),\n    ...(mode === 'inline' ? { payload: document } : { claimCheck }),\n    publishedAt: new Date().toISOString(),\n  };\n}\n";

const __vite_glob_0_18 = "import { Kafka, logLevel } from 'kafkajs';\nimport { config } from './config.js';\n\nconst kafka = new Kafka({\n  clientId: 'payload-claim-check-node',\n  brokers: config.kafka.brokers,\n  logLevel: logLevel.WARN,\n});\n\n// Idempotent producer: retries do not create duplicate records in the topic.\nexport const producer = kafka.producer({ idempotent: true, maxInFlightRequests: 1 });\n\n// The consumer retries longer, because the broker can take a few seconds to load its group coordinator after startup.\nexport const consumer = kafka.consumer({\n  groupId: config.kafka.consumerGroup,\n  retry: { initialRetryTime: 500, retries: 10 },\n});\n";

const __vite_glob_0_19 = "import { randomUUID } from 'node:crypto';\nimport { config } from './config.js';\nimport { createEnvelope } from './envelope.js';\nimport { putObject } from './storage.js';\nimport { producer } from './kafka.js';\n\n/**\n * The publishing side. It decides between the inline path and the claim-check path,\n * then sends one envelope to the broker.\n *\n * @param document any JSON value\n * @param options.forceInline send any size inline. Used only to show what happens without claim check.\n */\nexport async function publish(document, { forceInline = false } = {}) {\n  const bytes = Buffer.from(JSON.stringify(document));\n  const messageId = randomUUID();\n  const inline = forceInline || bytes.length <= config.inlineLimitBytes;\n\n  let envelope;\n  if (inline) {\n    envelope = createEnvelope({ messageId, bytes, mode: 'inline', document });\n  } else {\n    // Step 1: store the blob first, so a reference never points at a missing object.\n    const key = `claims/${messageId}.json`;\n    await putObject(key, bytes);\n\n    // Step 2: publish only the small envelope with the claim.\n    envelope = createEnvelope({\n      messageId,\n      bytes,\n      mode: 'claim-check',\n      claimCheck: { bucket: config.storage.bucket, key },\n    });\n  }\n\n  await producer.send({\n    topic: config.kafka.topic,\n    messages: [{\n      key: messageId,\n      value: JSON.stringify(envelope),\n      headers: { 'x-payload-mode': envelope.mode },\n    }],\n  });\n\n  return { messageId, mode: envelope.mode, payloadBytes: bytes.length };\n}\n";

const __vite_glob_0_20 = "import express from 'express';\nimport { config } from './config.js';\nimport { producer, consumer } from './kafka.js';\nimport { publish } from './publisher.js';\nimport { startConsumer } from './consumer.js';\n\nconst app = express();\n\n// Express rejects bodies over 100 KB by default. Raise the limit so the 3 MB demo document can be received.\napp.use(express.json({ limit: '16mb' }));\n\napp.post('/publish', async (req, res, next) => {\n  try {\n    const forceInline = req.query.forceInline === 'true';\n    const result = await publish(req.body, { forceInline });\n    res.status(202).json(result);\n  } catch (error) {\n    if (error.type === 'MESSAGE_TOO_LARGE') {\n      res.status(413).json({ code: 'MESSAGE_TOO_LARGE', message: error.message });\n      return;\n    }\n    next(error);\n  }\n});\n\n// Errors from express.json (bad JSON, body too large) keep their own status.\napp.use((error, req, res, next) => {\n  res.status(error.status ?? 502).json({ code: 'PUBLISH_FAILED', message: error.message });\n});\n\nasync function main() {\n  await producer.connect();\n  await startConsumer();\n\n  app.listen(config.port, () => {\n    console.log(`Listening on http://localhost:${config.port}`);\n  });\n\n  const shutdown = async () => {\n    await consumer.disconnect();\n    await producer.disconnect();\n    process.exit(0);\n  };\n  process.on('SIGINT', shutdown);\n  process.on('SIGTERM', shutdown);\n}\n\nmain().catch((error) => {\n  console.error('Startup failed:', error);\n  process.exit(1);\n});\n";

const __vite_glob_0_21 = "import {\n  S3Client,\n  PutObjectCommand,\n  GetObjectCommand,\n  DeleteObjectCommand,\n} from '@aws-sdk/client-s3';\nimport { config } from './config.js';\n\n// forcePathStyle is needed for MinIO. requestChecksumCalculation avoids a checksum header that some S3-compatible servers reject.\nexport const s3 = new S3Client({\n  endpoint: config.storage.endpoint,\n  region: config.storage.region,\n  forcePathStyle: true,\n  requestChecksumCalculation: 'WHEN_REQUIRED',\n  responseChecksumValidation: 'WHEN_REQUIRED',\n  credentials: {\n    accessKeyId: config.storage.accessKeyId,\n    secretAccessKey: config.storage.secretAccessKey,\n  },\n});\n\nconst Bucket = config.storage.bucket;\n\nexport async function putObject(key, body) {\n  await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: 'application/json' }));\n}\n\n// Returns null when the blob does not exist.\nexport async function getObject(key) {\n  try {\n    const response = await s3.send(new GetObjectCommand({ Bucket, Key: key }));\n    return Buffer.from(await response.Body.transformToByteArray());\n  } catch (error) {\n    if (error.name === 'NoSuchKey') return null;\n    throw error;\n  }\n}\n\nexport async function deleteObject(key) {\n  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));\n}\n";

const __vite_glob_0_22 = "# Spring Boot WebFlux example\n\nPublishes events with an inline payload for small documents and a claim-check reference for large ones. The consumer resolves the reference.\n\n## Prerequisites\n\n- JDK 21 or newer\n- Maven 3.9+\n- Docker (for Kafka and MinIO)\n\n## Run it\n\nFrom `examples/event-driven-payloads`:\n\n```bash\ndocker compose up -d\n```\n\nFrom this folder:\n\n```bash\nmvn spring-boot:run\n```\n\nThe service listens on port 8080. Defaults in `application.yml` match the Docker Compose file. Override any of them with an environment variable, for example `KAFKA_BROKERS=otherhost:9092`.\n\n## Try it\n\n```bash\n# 1. Small document: travels inline\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' \\\n  -d '{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'\n\n# 2. Create a 3 MB document\nprintf '{\"id\":\"doc-2001\",\"body\":\"%s\"}' \"$(head -c 3000000 /dev/zero | tr '\\0' 'x')\" > /tmp/large.json\n\n# 3. Same document through the claim-check path\ncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.json\n\n# 4. Same document forced inline: the producer rejects it (HTTP 413)\ncurl -s -X POST 'localhost:8080/publish?forceInline=true' -H 'content-type: application/json' --data-binary @/tmp/large.json\n```\n\nWatch the application log. The consumer prints each message, and for claim-check messages it downloads, verifies and deletes the blob. Open http://localhost:9001 (minioadmin / minioadmin) to see the `payload-store` bucket fill and empty.\n\n## Files to read first\n\n- `config/KafkaConfig.java`: reactive sender and receiver\n- `service/PublishService.java`: the size decision and the store-then-publish order\n- `service/ConsumerService.java`: resolve, verify, process, delete, acknowledge\n- `service/PayloadStore.java`: S3 access through the async client\n";

const __vite_glob_0_23 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n  <modelVersion>4.0.0</modelVersion>\n\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.5.16</version>\n    <relativePath/>\n  </parent>\n\n  <groupId>com.example</groupId>\n  <artifactId>payload-claim-check</artifactId>\n  <version>0.0.1-SNAPSHOT</version>\n  <name>payload-claim-check</name>\n  <description>Event-driven publishing with inline and claim-check payloads (Spring WebFlux)</description>\n\n  <properties>\n    <java.version>21</java.version>\n    <reactor-kafka.version>1.3.25</reactor-kafka.version>\n    <awssdk.version>2.60.4</awssdk.version>\n  </properties>\n\n  <dependencyManagement>\n    <dependencies>\n      <!-- Pins every AWS SDK v2 module to one version. -->\n      <dependency>\n        <groupId>software.amazon.awssdk</groupId>\n        <artifactId>bom</artifactId>\n        <version>${awssdk.version}</version>\n        <type>pom</type>\n        <scope>import</scope>\n      </dependency>\n    </dependencies>\n  </dependencyManagement>\n\n  <dependencies>\n    <!-- Non-blocking HTTP server and Jackson JSON support. -->\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-webflux</artifactId>\n    </dependency>\n\n    <!-- Reactive Kafka producer and consumer (Reactor types end to end). -->\n    <dependency>\n      <groupId>io.projectreactor.kafka</groupId>\n      <artifactId>reactor-kafka</artifactId>\n      <version>${reactor-kafka.version}</version>\n    </dependency>\n\n    <!-- S3 async client. Works with AWS S3 and with MinIO via endpointOverride. -->\n    <dependency>\n      <groupId>software.amazon.awssdk</groupId>\n      <artifactId>s3</artifactId>\n    </dependency>\n  </dependencies>\n\n  <build>\n    <plugins>\n      <plugin>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-maven-plugin</artifactId>\n      </plugin>\n    </plugins>\n  </build>\n</project>\n";

const __vite_glob_0_24 = "package com.example.payloads;\n\nimport com.example.payloads.config.PayloadProperties;\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\nimport org.springframework.boot.context.properties.EnableConfigurationProperties;\n\n@SpringBootApplication\n@EnableConfigurationProperties(PayloadProperties.class)\npublic class PayloadClaimCheckApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(PayloadClaimCheckApplication.class, args);\n    }\n}\n";

const __vite_glob_0_25 = "package com.example.payloads.config;\n\nimport org.apache.kafka.clients.consumer.ConsumerConfig;\nimport org.apache.kafka.clients.producer.ProducerConfig;\nimport org.apache.kafka.common.serialization.StringDeserializer;\nimport org.apache.kafka.common.serialization.StringSerializer;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport reactor.kafka.receiver.KafkaReceiver;\nimport reactor.kafka.receiver.ReceiverOptions;\nimport reactor.kafka.sender.KafkaSender;\nimport reactor.kafka.sender.SenderOptions;\n\nimport java.util.List;\nimport java.util.Map;\n\n@Configuration\npublic class KafkaConfig {\n\n    @Bean\n    KafkaSender<String, String> kafkaSender(PayloadProperties props) {\n        Map<String, Object> config = Map.of(\n                ProducerConfig.BOOTSTRAP_SERVERS_CONFIG, props.bootstrapServers(),\n                ProducerConfig.KEY_SERIALIZER_CLASS_CONFIG, StringSerializer.class,\n                ProducerConfig.VALUE_SERIALIZER_CLASS_CONFIG, StringSerializer.class,\n                ProducerConfig.ACKS_CONFIG, \"all\",\n                ProducerConfig.ENABLE_IDEMPOTENCE_CONFIG, true);\n        return KafkaSender.create(SenderOptions.<String, String>create(config));\n    }\n\n    @Bean\n    KafkaReceiver<String, String> kafkaReceiver(PayloadProperties props) {\n        Map<String, Object> config = Map.of(\n                ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, props.bootstrapServers(),\n                ConsumerConfig.GROUP_ID_CONFIG, props.consumerGroup(),\n                ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class,\n                ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class,\n                ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, \"earliest\",\n                ConsumerConfig.ENABLE_AUTO_COMMIT_CONFIG, false);\n        ReceiverOptions<String, String> options = ReceiverOptions.<String, String>create(config)\n                .subscription(List.of(props.topic()));\n        return KafkaReceiver.create(options);\n    }\n}\n";

const __vite_glob_0_26 = "package com.example.payloads.config;\n\nimport org.springframework.boot.context.properties.ConfigurationProperties;\n\n/**\n * Settings bound from the \"payloads\" section of application.yml.\n * Every value can be overridden with an environment variable (see application.yml).\n */\n@ConfigurationProperties(prefix = \"payloads\")\npublic record PayloadProperties(\n        String bootstrapServers,\n        String topic,\n        String consumerGroup,\n        long inlineLimitBytes,\n        Storage storage) {\n\n    public record Storage(String endpoint, String region, String accessKey, String secretKey, String bucket) {}\n}\n";

const __vite_glob_0_27 = "package com.example.payloads.config;\n\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\nimport software.amazon.awssdk.auth.credentials.AwsBasicCredentials;\nimport software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;\nimport software.amazon.awssdk.regions.Region;\nimport software.amazon.awssdk.services.s3.S3AsyncClient;\n\nimport java.net.URI;\n\n@Configuration\npublic class StorageConfig {\n\n    @Bean\n    S3AsyncClient s3AsyncClient(PayloadProperties props) {\n        PayloadProperties.Storage storage = props.storage();\n        return S3AsyncClient.builder()\n                // endpointOverride points the SDK at MinIO locally. Leave it out to use AWS S3.\n                .endpointOverride(URI.create(storage.endpoint()))\n                .region(Region.of(storage.region()))\n                .credentialsProvider(StaticCredentialsProvider.create(\n                        AwsBasicCredentials.create(storage.accessKey(), storage.secretKey())))\n                .forcePathStyle(true)\n                .build();\n    }\n}\n";

const __vite_glob_0_28 = "package com.example.payloads.model;\n\nimport com.fasterxml.jackson.annotation.JsonInclude;\nimport com.fasterxml.jackson.databind.JsonNode;\n\nimport java.time.Instant;\n\n/**\n * The message that travels through the broker. Same JSON shape in every language example.\n *\n * mode = \"inline\"       -> payload holds the whole document\n * mode = \"claim-check\"  -> claimCheck points at the blob that holds the document\n */\n@JsonInclude(JsonInclude.Include.NON_NULL)\npublic record Envelope(\n        String messageId,\n        String eventType,\n        String mode,\n        String contentType,\n        long payloadBytes,\n        String sha256,\n        JsonNode payload,\n        ClaimCheck claimCheck,\n        Instant publishedAt) {\n\n    public record ClaimCheck(String bucket, String key) {}\n}\n";

const __vite_glob_0_29 = "package com.example.payloads.model;\n\npublic record ErrorResponse(String code, String message) {}\n";

const __vite_glob_0_30 = "package com.example.payloads.model;\n\npublic record PublishResult(String messageId, String mode, long payloadBytes) {}\n";

const __vite_glob_0_31 = "package com.example.payloads.service;\n\nimport com.example.payloads.model.Envelope;\nimport com.example.payloads.util.Checksums;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport com.fasterxml.jackson.databind.ObjectMapper;\nimport jakarta.annotation.PreDestroy;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.boot.context.event.ApplicationReadyEvent;\nimport org.springframework.context.event.EventListener;\nimport org.springframework.stereotype.Service;\nimport reactor.core.Disposable;\nimport reactor.core.publisher.Mono;\nimport reactor.kafka.receiver.KafkaReceiver;\nimport reactor.kafka.receiver.ReceiverRecord;\nimport software.amazon.awssdk.services.s3.model.NoSuchKeyException;\n\nimport java.util.concurrent.atomic.AtomicReference;\n\n/**\n * Reads envelopes from the topic. For claim-check messages it downloads the blob,\n * verifies the checksum, processes the document and deletes the blob.\n */\n@Service\npublic class ConsumerService {\n\n    private static final Logger log = LoggerFactory.getLogger(ConsumerService.class);\n\n    private final KafkaReceiver<String, String> receiver;\n    private final PayloadStore payloadStore;\n    private final ObjectMapper objectMapper;\n    private final AtomicReference<Disposable> subscription = new AtomicReference<>();\n\n    public ConsumerService(KafkaReceiver<String, String> receiver, PayloadStore payloadStore,\n                           ObjectMapper objectMapper) {\n        this.receiver = receiver;\n        this.payloadStore = payloadStore;\n        this.objectMapper = objectMapper;\n    }\n\n    @EventListener(ApplicationReadyEvent.class)\n    public void start() {\n        // concatMap keeps records in the order they arrive. Use flatMap with a concurrency\n        // limit when throughput matters more than per-partition order.\n        subscription.set(receiver.receive()\n                .concatMap(this::handle)\n                .subscribe());\n        log.info(\"Consumer started\");\n    }\n\n    @PreDestroy\n    public void stop() {\n        Disposable current = subscription.get();\n        if (current != null) current.dispose();\n    }\n\n    private Mono<Void> handle(ReceiverRecord<String, String> record) {\n        return process(record.value())\n                .onErrorResume(error -> {\n                    // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.\n                    log.error(\"Failed to process offset {}: {}\", record.offset(), error.getMessage());\n                    return Mono.empty();\n                })\n                .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge()));\n    }\n\n    private Mono<Void> process(String json) {\n        return Mono.fromCallable(() -> objectMapper.readValue(json, Envelope.class))\n                .flatMap(envelope -> {\n                    if (\"inline\".equals(envelope.mode())) {\n                        log.info(\"Inline message {} ({} bytes)\", envelope.messageId(), envelope.payloadBytes());\n                        return handleDocument(envelope.payload(), envelope.messageId());\n                    }\n                    if (\"claim-check\".equals(envelope.mode())) {\n                        return claimAndProcess(envelope);\n                    }\n                    return Mono.error(new IllegalArgumentException(\"Unknown mode: \" + envelope.mode()));\n                });\n    }\n\n    private Mono<Void> claimAndProcess(Envelope envelope) {\n        String key = envelope.claimCheck().key();\n        return payloadStore.get(key)\n                .flatMap(bytes -> {\n                    if (!Checksums.sha256Hex(bytes).equals(envelope.sha256())) {\n                        return Mono.error(new IllegalStateException(\"Checksum mismatch for \" + envelope.messageId()));\n                    }\n                    return Mono.fromCallable(() -> objectMapper.readTree(bytes))\n                            .flatMap(document -> handleDocument(document, envelope.messageId()))\n                            // Delete only after the work succeeds.\n                            .then(Mono.defer(() -> payloadStore.delete(key)));\n                })\n                .onErrorResume(NoSuchKeyException.class, error -> {\n                    // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.\n                    log.warn(\"Claim {} not found. Treating as already processed.\", key);\n                    return Mono.empty();\n                });\n    }\n\n    private Mono<Void> handleDocument(JsonNode document, String messageId) {\n        return Mono.fromRunnable(() ->\n                log.info(\"Processed document for message {} ({} top-level fields)\",\n                        messageId, document.size()));\n    }\n}\n";

const __vite_glob_0_32 = "package com.example.payloads.service;\n\nimport com.example.payloads.config.PayloadProperties;\nimport org.springframework.stereotype.Component;\nimport reactor.core.publisher.Mono;\nimport software.amazon.awssdk.core.async.AsyncRequestBody;\nimport software.amazon.awssdk.core.async.AsyncResponseTransformer;\nimport software.amazon.awssdk.services.s3.S3AsyncClient;\nimport software.amazon.awssdk.services.s3.model.DeleteObjectRequest;\nimport software.amazon.awssdk.services.s3.model.GetObjectRequest;\nimport software.amazon.awssdk.services.s3.model.PutObjectRequest;\n\n/**\n * Blob storage for large payloads. Every method is lazy: the S3 call starts\n * when the Mono is subscribed to, not when it is built.\n */\n@Component\npublic class PayloadStore {\n\n    private final S3AsyncClient s3;\n    private final String bucket;\n\n    public PayloadStore(S3AsyncClient s3, PayloadProperties props) {\n        this.s3 = s3;\n        this.bucket = props.storage().bucket();\n    }\n\n    public String bucket() {\n        return bucket;\n    }\n\n    public Mono<Void> put(String key, byte[] bytes) {\n        return Mono.defer(() -> {\n            PutObjectRequest request = PutObjectRequest.builder()\n                    .bucket(bucket)\n                    .key(key)\n                    .contentType(\"application/json\")\n                    .build();\n            return Mono.fromFuture(s3.putObject(request, AsyncRequestBody.fromBytes(bytes)));\n        }).then();\n    }\n\n    /** Fails with NoSuchKeyException when the blob is missing. */\n    public Mono<byte[]> get(String key) {\n        return Mono.defer(() -> {\n            GetObjectRequest request = GetObjectRequest.builder().bucket(bucket).key(key).build();\n            return Mono.fromFuture(s3.getObject(request, AsyncResponseTransformer.toBytes()));\n        }).map(response -> response.asByteArray());\n    }\n\n    public Mono<Void> delete(String key) {\n        return Mono.defer(() -> {\n            DeleteObjectRequest request = DeleteObjectRequest.builder().bucket(bucket).key(key).build();\n            return Mono.fromFuture(s3.deleteObject(request));\n        }).then();\n    }\n}\n";

const __vite_glob_0_33 = "package com.example.payloads.service;\n\nimport com.example.payloads.config.PayloadProperties;\nimport com.example.payloads.model.Envelope;\nimport com.example.payloads.model.Envelope.ClaimCheck;\nimport com.example.payloads.model.PublishResult;\nimport com.example.payloads.util.Checksums;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport com.fasterxml.jackson.databind.ObjectMapper;\nimport org.apache.kafka.clients.producer.ProducerRecord;\nimport org.apache.kafka.common.header.Header;\nimport org.apache.kafka.common.header.internals.RecordHeader;\nimport org.springframework.stereotype.Service;\nimport reactor.core.publisher.Mono;\nimport reactor.kafka.sender.KafkaSender;\nimport reactor.kafka.sender.SenderRecord;\n\nimport java.nio.charset.StandardCharsets;\nimport java.time.Instant;\nimport java.util.List;\nimport java.util.UUID;\n\n/**\n * The publishing side. It decides between the inline path and the claim-check path,\n * then sends one envelope to the broker.\n */\n@Service\npublic class PublishService {\n\n    static final String EVENT_TYPE = \"document.submitted\";\n\n    private final ObjectMapper objectMapper;\n    private final PayloadStore payloadStore;\n    private final KafkaSender<String, String> sender;\n    private final PayloadProperties props;\n\n    public PublishService(ObjectMapper objectMapper, PayloadStore payloadStore,\n                          KafkaSender<String, String> sender, PayloadProperties props) {\n        this.objectMapper = objectMapper;\n        this.payloadStore = payloadStore;\n        this.sender = sender;\n        this.props = props;\n    }\n\n    /**\n     * @param forceInline true sends any size inline. Used only to show what happens without claim check.\n     */\n    public Mono<PublishResult> publish(JsonNode document, boolean forceInline) {\n        return Mono.fromCallable(() -> objectMapper.writeValueAsBytes(document))\n                .flatMap(bytes -> {\n                    String messageId = UUID.randomUUID().toString();\n                    String sha256 = Checksums.sha256Hex(bytes);\n                    boolean inline = forceInline || bytes.length <= props.inlineLimitBytes();\n\n                    if (inline) {\n                        Envelope envelope = new Envelope(messageId, EVENT_TYPE, \"inline\",\n                                \"application/json\", bytes.length, sha256, document, null, Instant.now());\n                        return send(envelope)\n                                .thenReturn(new PublishResult(messageId, \"inline\", bytes.length));\n                    }\n\n                    // Claim check. Step 1: store the blob first, so a reference never points at a missing object.\n                    String key = \"claims/\" + messageId + \".json\";\n                    ClaimCheck claim = new ClaimCheck(payloadStore.bucket(), key);\n                    return payloadStore.put(key, bytes)\n                            // Step 2: publish only the small envelope with the claim.\n                            .then(Mono.defer(() -> send(new Envelope(messageId, EVENT_TYPE, \"claim-check\",\n                                    \"application/json\", bytes.length, sha256, null, claim, Instant.now()))))\n                            .thenReturn(new PublishResult(messageId, \"claim-check\", bytes.length));\n                });\n    }\n\n    private Mono<Void> send(Envelope envelope) {\n        return Mono.fromCallable(() -> objectMapper.writeValueAsString(envelope))\n                .flatMap(json -> {\n                    List<Header> headers = List.of(new RecordHeader(\n                            \"x-payload-mode\", envelope.mode().getBytes(StandardCharsets.UTF_8)));\n                    ProducerRecord<String, String> record =\n                            new ProducerRecord<>(props.topic(), null, envelope.messageId(), json, headers);\n                    return sender.send(Mono.just(SenderRecord.create(record, envelope.messageId())))\n                            .single()\n                            .flatMap(result -> result.exception() == null\n                                    ? Mono.<Void>empty()\n                                    : Mono.<Void>error(result.exception()));\n                });\n    }\n}\n";

const __vite_glob_0_34 = "package com.example.payloads.util;\n\nimport java.security.MessageDigest;\nimport java.security.NoSuchAlgorithmException;\nimport java.util.HexFormat;\n\npublic final class Checksums {\n\n    private Checksums() {}\n\n    /** Lowercase hex SHA-256. The same value is produced by the .NET and Node.js examples. */\n    public static String sha256Hex(byte[] bytes) {\n        try {\n            return HexFormat.of().formatHex(MessageDigest.getInstance(\"SHA-256\").digest(bytes));\n        } catch (NoSuchAlgorithmException e) {\n            throw new IllegalStateException(\"SHA-256 is not available\", e);\n        }\n    }\n}\n";

const __vite_glob_0_35 = "package com.example.payloads.web;\n\nimport com.example.payloads.model.ErrorResponse;\nimport com.example.payloads.model.PublishResult;\nimport com.example.payloads.service.PublishService;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport org.apache.kafka.common.errors.RecordTooLargeException;\nimport org.springframework.http.HttpStatus;\nimport org.springframework.http.MediaType;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RequestBody;\nimport org.springframework.web.bind.annotation.RequestMapping;\nimport org.springframework.web.bind.annotation.RequestParam;\nimport org.springframework.web.bind.annotation.RestController;\nimport reactor.core.publisher.Mono;\n\n@RestController\n@RequestMapping(\"/publish\")\npublic class PublishController {\n\n    private final PublishService publishService;\n\n    public PublishController(PublishService publishService) {\n        this.publishService = publishService;\n    }\n\n    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)\n    public Mono<ResponseEntity<Object>> publish(\n            @RequestBody Mono<JsonNode> document,\n            @RequestParam(defaultValue = \"false\") boolean forceInline) {\n        return document\n                .flatMap(body -> publishService.publish(body, forceInline))\n                .map(result -> ResponseEntity.accepted().<Object>body(result))\n                .onErrorResume(\n                        error -> error instanceof RecordTooLargeException,\n                        error -> Mono.just(ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)\n                                .<Object>body(new ErrorResponse(\"MESSAGE_TOO_LARGE\", error.getMessage()))))\n                .onErrorResume(error -> Mono.just(ResponseEntity.status(HttpStatus.BAD_GATEWAY)\n                        .<Object>body(new ErrorResponse(\"PUBLISH_FAILED\", error.getMessage()))));\n    }\n}\n";

const __vite_glob_0_36 = "server:\n  port: ${PORT:8080}\n\nspring:\n  application:\n    name: payload-claim-check\n  codec:\n    # WebFlux buffers request bodies in memory. The default limit is 256 KB,\n    # which is too small for the 3 MB demo document.\n    max-in-memory-size: 16MB\n\npayloads:\n  bootstrap-servers: ${KAFKA_BROKERS:localhost:9092}\n  topic: ${KAFKA_TOPIC:document-events}\n  consumer-group: ${CONSUMER_GROUP:document-processor}\n  # Payloads at or below this size travel inline. Larger ones use the claim-check path.\n  inline-limit-bytes: ${INLINE_LIMIT_BYTES:262144}\n  storage:\n    endpoint: ${S3_ENDPOINT:http://localhost:9000}\n    region: ${S3_REGION:us-east-1}\n    access-key: ${S3_ACCESS_KEY:minioadmin}\n    secret-key: ${S3_SECRET_KEY:minioadmin}\n    bucket: ${S3_BUCKET:payload-store}\n\nlogging:\n  level:\n    com.example.payloads: INFO\n";

const sources = /* #__PURE__ */ Object.assign({"/examples/event-driven-payloads/README.md": __vite_glob_0_0,"/examples/event-driven-payloads/docker-compose.yml": __vite_glob_0_1,"/examples/event-driven-payloads/dotnet/Models/Envelope.cs": __vite_glob_0_2,"/examples/event-driven-payloads/dotnet/Models/PublishResult.cs": __vite_glob_0_3,"/examples/event-driven-payloads/dotnet/Options/PayloadOptions.cs": __vite_glob_0_4,"/examples/event-driven-payloads/dotnet/PayloadClaimCheck.csproj": __vite_glob_0_5,"/examples/event-driven-payloads/dotnet/Program.cs": __vite_glob_0_6,"/examples/event-driven-payloads/dotnet/README.md": __vite_glob_0_7,"/examples/event-driven-payloads/dotnet/Services/ClaimStore.cs": __vite_glob_0_8,"/examples/event-driven-payloads/dotnet/Services/ConsumerService.cs": __vite_glob_0_9,"/examples/event-driven-payloads/dotnet/Services/PublishService.cs": __vite_glob_0_10,"/examples/event-driven-payloads/dotnet/Util/Json.cs": __vite_glob_0_11,"/examples/event-driven-payloads/dotnet/appsettings.json": __vite_glob_0_12,"/examples/event-driven-payloads/nodejs/README.md": __vite_glob_0_13,"/examples/event-driven-payloads/nodejs/package.json": __vite_glob_0_14,"/examples/event-driven-payloads/nodejs/src/config.js": __vite_glob_0_15,"/examples/event-driven-payloads/nodejs/src/consumer.js": __vite_glob_0_16,"/examples/event-driven-payloads/nodejs/src/envelope.js": __vite_glob_0_17,"/examples/event-driven-payloads/nodejs/src/kafka.js": __vite_glob_0_18,"/examples/event-driven-payloads/nodejs/src/publisher.js": __vite_glob_0_19,"/examples/event-driven-payloads/nodejs/src/server.js": __vite_glob_0_20,"/examples/event-driven-payloads/nodejs/src/storage.js": __vite_glob_0_21,"/examples/event-driven-payloads/springboot-webflux/README.md": __vite_glob_0_22,"/examples/event-driven-payloads/springboot-webflux/pom.xml": __vite_glob_0_23,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/PayloadClaimCheckApplication.java": __vite_glob_0_24,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/config/KafkaConfig.java": __vite_glob_0_25,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/config/PayloadProperties.java": __vite_glob_0_26,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/config/StorageConfig.java": __vite_glob_0_27,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/model/Envelope.java": __vite_glob_0_28,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/model/ErrorResponse.java": __vite_glob_0_29,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/model/PublishResult.java": __vite_glob_0_30,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/service/ConsumerService.java": __vite_glob_0_31,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/service/PayloadStore.java": __vite_glob_0_32,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/service/PublishService.java": __vite_glob_0_33,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/util/Checksums.java": __vite_glob_0_34,"/examples/event-driven-payloads/springboot-webflux/src/main/java/com/example/payloads/web/PublishController.java": __vite_glob_0_35,"/examples/event-driven-payloads/springboot-webflux/src/main/resources/application.yml": __vite_glob_0_36


});
const ROOT = "/examples/event-driven-payloads/";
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
const eventPayloadExamples = [
  {
    label: "Java (Spring Boot)",
    language: "java",
    files: filesIn("springboot-webflux", "src/main/java/com/example/payloads/"),
    notes: [
      '**Spring Boot WebFlux.** `PublishController` reads the body as `Mono<JsonNode>` and maps a Kafka "record too large" error to HTTP 413. `PublishService` stores the blob first, then sends the envelope. The producer is `reactor-kafka`, so the whole path stays non-blocking.',
      "`PayloadStore` wraps every S3 call in `Mono.defer`, so nothing runs until the pipeline subscribes. `ConsumerService` resolves the claim, verifies the checksum, processes the document, deletes the blob, and only then acknowledges the record.",
      "WebFlux buffers request bodies in memory with a default limit of 256 KB. `application.yml` raises `spring.codec.max-in-memory-size` so the 3 MB demo document is accepted. Run it with JDK 21 and Maven: `mvn spring-boot:run`."
    ]
  },
  {
    label: "C# (.NET)",
    language: "csharp",
    files: filesIn("dotnet"),
    notes: [
      "**ASP.NET Core.** The `/publish` endpoint binds the body as `JsonElement`, so the document is kept exactly as sent. The producer is `Confluent.Kafka` with idempotence turned on.",
      '`ClaimStore` returns `null` for a missing blob, so the consumer can tell "already processed" apart from a real failure. `ConsumerService` is a `BackgroundService`. Confluent\'s `Consume` call blocks, so the loop runs on a worker thread.',
      "A plain `bool` query parameter is required in minimal APIs. The example uses `bool?`, so `forceInline` stays optional. Run it with the .NET 10 SDK: `dotnet run`."
    ]
  },
  {
    label: "JavaScript (Node.js)",
    language: "javascript",
    files: filesIn("nodejs"),
    notes: [
      "**Node.js.** `express.json({ limit: '16mb' })` raises Express's default 100 KB body limit so the demo document can be received. `createEnvelope` computes the SHA-256 that the consumer verifies.",
      "kafkajs commits an offset when the message handler resolves, so a record is acknowledged only after it has been handled. The S3 client uses path-style addressing and the checksum setting that MinIO expects. Run it with Node.js 22 or newer: `npm install`, then `npm start`."
    ]
  }
];
const eventPayloadInfrastructure = [
  {
    label: "Docker Compose",
    language: "yaml",
    files: filesIn("").filter((file) => file.name === "docker-compose.yml")
  }
];

const frontmatter = {
  "title": "Event-Driven Messaging with Small and Large Payloads: Inline Events and the Claim Check",
  "description": "Why brokers reject large messages, how size-based routing with a claim check fixes it, and complete runnable examples in Spring Boot WebFlux, .NET and Node.js.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["Event-Driven", "Claim Check", "Messaging", "Kafka", "Spring Boot", "WebFlux", ".NET", "Node.js", "S3"],
  "category": ["Architecture", "Microservices", "System Design", "Event Driven"],
  "draft": false,
  "featured": false,
  "readingTime": "25 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "the-problem-one-channel-two-very-different-sizes",
    "text": "The problem: one channel, two very different sizes"
  }, {
    "depth": 3,
    "slug": "why-big-messages-hurt-everyone",
    "text": "Why big messages hurt everyone"
  }, {
    "depth": 2,
    "slug": "options-when-a-payload-is-too-big",
    "text": "Options when a payload is too big"
  }, {
    "depth": 2,
    "slug": "the-solution-size-based-routing-with-a-claim-check",
    "text": "The solution: size-based routing with a claim check"
  }, {
    "depth": 2,
    "slug": "design-decisions",
    "text": "Design decisions"
  }, {
    "depth": 3,
    "slug": "choose-the-threshold-from-your-data",
    "text": "Choose the threshold from your data"
  }, {
    "depth": 3,
    "slug": "the-envelope-is-the-contract",
    "text": "The envelope is the contract"
  }, {
    "depth": 3,
    "slug": "delivery-is-at-least-once",
    "text": "Delivery is at least once"
  }, {
    "depth": 3,
    "slug": "two-writes-two-systems",
    "text": "Two writes, two systems"
  }, {
    "depth": 3,
    "slug": "security-and-data-handling",
    "text": "Security and data handling"
  }, {
    "depth": 3,
    "slug": "observability",
    "text": "Observability"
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
    "slug": "for-very-large-documents-do-not-pass-the-bytes-through-the-service",
    "text": "For very large documents, do not pass the bytes through the service"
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
        src: "/blog/event-driven-small-and-large-payloads/hero.svg",
        alt: "Diagram: the order service checks the payload size. At or below 256 KB the event goes through Kafka inline. Above that, the document goes to blob storage and Kafka carries a claim ticket. The consumer reads the event or fetches the blob.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "One size check picks the path. The broker never carries a large document."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["An order service publishes a ", createVNode(_components.code, {
        children: "document.submitted"
      }), " event for every order. Most events are about 2 KB. A few carry a document of 3 MB, such as an invoice with scanned attachments. The first time one of those large events is published, the broker refuses it. The publish call fails, the event never reaches a consumer, and downstream services never learn that the order exists."]
    }), "\n", createVNode(_components.p, {
      children: ["The fix is not to make the broker accept bigger messages. It is to stop sending the document through the broker. Small events travel inline. Large documents go to blob storage, and the broker carries a small ticket that points to the document. This is the ", createVNode(_components.strong, {
        children: "claim-check"
      }), " pattern, applied as size-based routing."]
    }), "\n", createVNode(_components.p, {
      children: "This article covers the problem, the solution, the design decisions that make it safe, and complete working examples in Spring Boot WebFlux, .NET and Node.js. Every file of each example appears in a file explorer, and each example runs locally against Kafka and S3-compatible storage."
    }), "\n", createVNode(_components.h2, {
      id: "the-problem-one-channel-two-very-different-sizes",
      children: "The problem: one channel, two very different sizes"
    }), "\n", createVNode(_components.p, {
      children: "A message broker is built for many small messages. For every message it stores the bytes, copies them to replicas, keeps them for the retention period, and hands a copy to each consumer group. Each of those steps gets more expensive as the message gets larger."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode($$PayloadProblemScene, {}), createVNode("figcaption", {
        children: "Press play, or use the step controls. A small event flows through. The same call with a 3 MB document is rejected, and when the limit is raised, every consumer gets its own copy."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["Every broker has a message size limit. Kafka’s default is about 1 MB. The producer client refuses records above ", createVNode(_components.code, {
        children: "max.request.size"
      }), ", and the broker enforces ", createVNode(_components.code, {
        children: "message.max.bytes"
      }), ". Amazon SQS caps messages at 256 KB. Azure Service Bus Standard uses a 256 KB limit too. Limits differ between products and change over time, so check your broker’s current documentation before you rely on a number."]
    }), "\n", createVNode(_components.p, {
      children: "Raising the limit only moves the line. A 10 MB limit has the same problems at 10 MB, and managed services fix their limits in any case."
    }), "\n", createVNode(_components.h3, {
      id: "why-big-messages-hurt-everyone",
      children: "Why big messages hurt everyone"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Sends fail before the event exists."
        }), " The producer’s publish call fails, so nothing downstream can recover the event. The publisher has to handle the error."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Fan-out multiplies the cost."
        }), " Three consumer groups mean three copies. One 3 MB event moves 9 MB of delivery traffic."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Storage and replication grow."
        }), " Every large message stays on disk for the whole retention window, on every replica."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Small events wait behind large ones."
        }), " Consumers fetch in batches. A few large records make each batch slower and add lag for everyone on the partition."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Consumers need memory."
        }), " A consumer buffers whole messages, so a few concurrent 3 MB records take a real share of its heap."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "options-when-a-payload-is-too-big",
      children: "Options when a payload is too big"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Option"
          }), createVNode(_components.th, {
            children: "The idea"
          }), createVNode(_components.th, {
            children: "Where it breaks"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Raise the broker limit"
          }), createVNode(_components.td, {
            children: "Accept bigger messages"
          }), createVNode(_components.td, {
            children: "Every topic slows down, and managed limits are fixed"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Compress the payload"
          }), createVNode(_components.td, {
            children: "Fewer bytes on the wire"
          }), createVNode(_components.td, {
            children: "Gains are bounded, cost CPU, and some documents do not compress"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Split into chunks"
          }), createVNode(_components.td, {
            children: "Send parts and reassemble them"
          }), createVNode(_components.td, {
            children: "Reassembly state, ordering and partial failures become your problem"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Send a link"
          }), createVNode(_components.td, {
            children: "The event carries a URL to fetch the data"
          }), createVNode(_components.td, {
            children: "Consumers depend on the producer’s API being up, and the data can change after publish"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Claim check"
            })
          }), createVNode(_components.td, {
            children: "Store the payload, send a reference"
          }), createVNode(_components.td, {
            children: "Needs blob storage, cleanup and a strict write order"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "The claim check is the only option that keeps the broker small whatever the document size. It adds a system, so use it selectively. The solution below routes by size, which keeps the simple inline path for the common case."
    }), "\n", createVNode(_components.h2, {
      id: "the-solution-size-based-routing-with-a-claim-check",
      children: "The solution: size-based routing with a claim check"
    }), "\n", createVNode(_components.p, {
      children: "The publisher measures the document before it publishes. The rule is short:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "At or below the inline limit"
        }), " (256 KB in the examples), the whole document travels in the envelope."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Above the limit"
        }), ", the publisher stores the document in blob storage under a unique key. The envelope carries a claim: the bucket, the key, the size and a checksum."]
      }), "\n"]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode($$PayloadSolutionScene, {}), createVNode("figcaption", {
        children: "The size check picks a path. The inline path carries the event. The claim-check path stores the document and sends a ticket, and the consumer redeems the ticket and then deletes the blob."
      })]
    }), "\n", createVNode(_components.p, {
      children: "The full sequence looks like this:"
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
          "data-language": "mermaid",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "sequenceDiagram"
                })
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "participant P as Publisher"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "participant S as Blob storage"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "participant K as Kafka topic"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "participant C as Consumer"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "P->>P: measure the payload and compute SHA-256"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "alt payload at or below 256 KB"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "P->>K: envelope with the payload inline"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "else payload above 256 KB"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "P->>S: put claims/id.json"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "P->>K: envelope with claimCheck (bucket, key)"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "end"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "K->>C: envelope"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "alt mode is claim-check"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "C->>S: get claims/id.json"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "C->>C: verify SHA-256 and process the document"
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
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "C->>S: delete the blob"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "end"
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
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "C->>K: commit the offset"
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
            "data-code": "sequenceDiagram  participant P as Publisher  participant S as Blob storage  participant K as Kafka topic  participant C as Consumer  P->>P: measure the payload and compute SHA-256  alt payload at or below 256 KB    P->>K: envelope with the payload inline  else payload above 256 KB    P->>S: put claims/id.json    P->>K: envelope with claimCheck (bucket, key)  end  K->>C: envelope  alt mode is claim-check    C->>S: get claims/id.json    C->>C: verify SHA-256 and process the document    C->>S: delete the blob  end  C->>K: commit the offset",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Three details in that sequence matter a lot."
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The blob is written before the event is published."
        }), " If the publish fails afterward, the result is an orphaned blob, and a lifecycle rule removes it. The reverse order would leave an event that points to a blob that does not exist. Every redelivery would then fail."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The consumer deletes the blob only after the work succeeds."
        }), " If the consumer crashes first, the message is redelivered and the blob is still there."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The checksum travels in the envelope."
        }), " The consumer checks the downloaded bytes against it, so a truncated or replaced blob is detected and not processed."]
      }), "\n"]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/event-driven-small-and-large-payloads/lifecycle.svg",
        alt: "Two rows. On the happy path the blob is written, the event is published, the consumer works, and the blob is deleted. When the publish fails, the blob becomes an orphan and the one-day lifecycle rule removes it.",
        width: "960",
        height: "470",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The happy path deletes the blob itself. A failed publish leaves an orphan that the lifecycle rule must clean up."
      })]
    }), "\n", createVNode(_components.h2, {
      id: "design-decisions",
      children: "Design decisions"
    }), "\n", createVNode(_components.h3, {
      id: "choose-the-threshold-from-your-data",
      children: "Choose the threshold from your data"
    }), "\n", createVNode(_components.p, {
      children: "256 KB is a sensible starting point. It leaves room under the 1 MB broker default for the envelope, and it fits the 256 KB limit of services such as SQS, so the same routing works on other brokers. Measure your real payload sizes (the 99th percentile and the maximum) before you pick a number. If most events take the claim path, the inline path is not doing its job, and the threshold is probably too low."
    }), "\n", createVNode(_components.h3, {
      id: "the-envelope-is-the-contract",
      children: "The envelope is the contract"
    }), "\n", createVNode(_components.p, {
      children: ["Every consumer reads the same envelope. Keep it small and explicit: ", createVNode(_components.code, {
        children: "messageId"
      }), ", ", createVNode(_components.code, {
        children: "eventType"
      }), ", ", createVNode(_components.code, {
        children: "mode"
      }), ", ", createVNode(_components.code, {
        children: "payloadBytes"
      }), ", ", createVNode(_components.code, {
        children: "sha256"
      }), ", and either ", createVNode(_components.code, {
        children: "payload"
      }), " or ", createVNode(_components.code, {
        children: "claimCheck"
      }), ". Add a version field when you change it. The examples use the message ID as the record key for simplicity. If consumers need ordering per order, key the record by the order ID instead."]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/event-driven-small-and-large-payloads/envelope.svg",
        alt: "Two JSON envelopes side by side. The inline envelope carries the whole document in a payload field. The claim-check envelope carries a claimCheck object with the bucket and key of the stored document. Both share the same message ID, mode, size and checksum.",
        width: "960",
        height: "560",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Both shapes share the header fields. The claim check replaces the document with a pointer."
      })]
    }), "\n", createVNode(_components.h3, {
      id: "delivery-is-at-least-once",
      children: "Delivery is at least once"
    }), "\n", createVNode(_components.p, {
      children: "Brokers redeliver after a crash or a rebalance, so a consumer can see the same claim twice. The examples handle this in two ways. A missing blob means the work was already done, so the consumer skips the message. The lifecycle rule also has to be longer than the longest time a message can wait in the topic and still be redelivered. If the rule is shorter, a redelivered message finds its blob gone and is skipped, even though its work was never done. Real handlers should also record processed message IDs, or make the work idempotent."
    }), "\n", createVNode(_components.h3, {
      id: "two-writes-two-systems",
      children: "Two writes, two systems"
    }), "\n", createVNode(_components.p, {
      children: ["Storing the blob and publishing the event is a dual write. If the event must agree with a database change, use the transactional outbox pattern. Write the envelope to an outbox table in the same transaction, and let a relay publish it. The ", createVNode(_components.a, {
        href: "/blog/transactional-outbox-pattern/",
        children: "transactional outbox article"
      }), " explains how. The examples publish directly to keep the code short."]
    }), "\n", createVNode(_components.h3, {
      id: "security-and-data-handling",
      children: "Security and data handling"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Restrict read and delete access to the bucket with IAM policies, and enable encryption at rest (for S3, SSE-KMS)."
      }), "\n", createVNode(_components.li, {
        children: "When a consumer outside your services needs the blob, give it a short-lived presigned URL instead of bucket credentials."
      }), "\n", createVNode(_components.li, {
        children: "Keep personal data out of logs. The examples log message IDs and sizes, never document contents."
      }), "\n"]
    }), "\n", createVNode(_components.h3, {
      id: "observability",
      children: "Observability"
    }), "\n", createVNode(_components.p, {
      children: ["Log ", createVNode(_components.code, {
        children: "messageId"
      }), ", ", createVNode(_components.code, {
        children: "mode"
      }), ", ", createVNode(_components.code, {
        children: "payloadBytes"
      }), " and the blob key on every message. Track three numbers: the share of messages on the claim path, blob download latency, and the count of orphaned blobs (blobs older than your publish timeout)."]
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-it-and-when-not-to",
      children: "When to use it, and when not to"
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Use the claim check when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Some documents exceed the broker limit, or are large enough to hurt throughput."
      }), "\n", createVNode(_components.li, {
        children: "Many consumers need only a few fields of a large document."
      }), "\n", createVNode(_components.li, {
        children: "You already run object storage, or can run it."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Avoid it when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Every payload is small. The inline path is simpler and faster."
      }), "\n", createVNode(_components.li, {
        children: "A consumer needs the data within milliseconds, and a blob round trip is too slow."
      }), "\n", createVNode(_components.li, {
        children: "Blobs cannot be kept as long as the broker can redeliver a message."
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-examples",
      children: "The examples"
    }), "\n", createVNode(_components.p, {
      children: "The three examples implement the same design, expose the same API and use the same message format, so you can read them side by side. Each one covers the same four steps: decide by size, store and publish in order, consume and resolve, then delete and commit. The infrastructure is Kafka and MinIO, started with Docker Compose."
    }), "\n", createVNode(_components.h3, {
      id: "start-the-infrastructure",
      children: "Start the infrastructure"
    }), "\n", createVNode(_components.p, {
      children: ["The example files are in the ", createVNode(_components.code, {
        children: "examples/event-driven-payloads"
      }), " folder of this site’s repository. Start the infrastructure from there:"]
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
      })
    }), "\n", createVNode(_components.p, {
      children: ["This starts Kafka, creates the ", createVNode(_components.code, {
        children: "document-events"
      }), " topic, starts MinIO, and creates the ", createVNode(_components.code, {
        children: "payload-store"
      }), " bucket with a one-day lifecycle rule."]
    }), "\n", createVNode($$CodeTabs, {
      examples: eventPayloadInfrastructure
    }), "\n", createVNode(_components.h3, {
      id: "try-it",
      children: "Try it"
    }), "\n", createVNode(_components.p, {
      children: "Every example answers the same requests on port 8080. Create a 3 MB test file once, then send three requests:"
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
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# A 2 KB order event: goes inline"
                })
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
                  children: "localhost:8080/publish"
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
                  children: "'{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'"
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
                  children: "# {\"messageId\":\"7889d2ea-...\",\"mode\":\"inline\",\"payloadBytes\":49}"
                })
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
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# The same shape with a 3 MB document: goes through the claim check"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "printf"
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
                  children: "'{\"id\":\"doc-2001\",\"body\":\"%s\"}'"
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
                  children: "\"$("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "head"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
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
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "3000000"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: " /dev/zero "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "|"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "tr"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: " '\\0' 'x')\""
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
                  children: ">"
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
                  children: "/tmp/large.json"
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
                  children: "localhost:8080/publish"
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
                  children: "--data-binary"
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
                  children: "@/tmp/large.json"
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
                  children: "# {\"messageId\":\"94cbcee3-...\",\"mode\":\"claim-check\",\"payloadBytes\":3000027}"
                })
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
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# The same 3 MB document forced inline: the broker path refuses it"
                })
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
                  children: "' HTTP %{http_code}'"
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
                  children: "'localhost:8080/publish?forceInline=true'"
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
                  children: "--data-binary"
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
                  children: "@/tmp/large.json"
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
                  children: "# HTTP 413, error body names MESSAGE_TOO_LARGE"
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
            "data-code": "curl -s -X POST localhost:8080/publish -H 'content-type: application/json' \\  -d '{\"id\":\"order-1001\",\"total\":42.5,\"currency\":\"EUR\"}'printf '{\"id\":\"doc-2001\",\"body\":\"%s\"}' \"$(head -c 3000000 /dev/zero | tr '\\0' 'x')\" > /tmp/large.jsoncurl -s -X POST localhost:8080/publish -H 'content-type: application/json' --data-binary @/tmp/large.jsoncurl -s -w ' HTTP %{http_code}' -X POST 'localhost:8080/publish?forceInline=true' \\  -H 'content-type: application/json' --data-binary @/tmp/large.json",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The consumer log shows what happened to each message:"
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
                  children: "Inline message 7889d2ea-... (49 bytes)"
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
                  children: "Processed document for message 7889d2ea-... (3 top-level fields)"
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
                  children: "Processed document for message 94cbcee3-... (2 top-level fields)"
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
            "data-code": "Inline message 7889d2ea-... (49 bytes)Processed document for message 7889d2ea-... (3 top-level fields)Processed document for message 94cbcee3-... (2 top-level fields)",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: ["For the claim-check message, the consumer downloaded the blob, verified its SHA-256, processed it and deleted it. The ", createVNode(_components.code, {
        children: "payload-store"
      }), " bucket is empty again."]
    }), "\n", createVNode(_components.h3, {
      id: "the-code-by-language",
      children: "The code, by language"
    }), "\n", createVNode(_components.p, {
      children: "Each tab holds one complete project: the build file, configuration and every source file. Pick a language, then pick a file in the list."
    }), "\n", createVNode($$CodeTabs, {
      examples: eventPayloadExamples,
      syncKey: "event-payload-stack"
    }), "\n", createVNode(_components.h2, {
      id: "for-very-large-documents-do-not-pass-the-bytes-through-the-service",
      children: "For very large documents, do not pass the bytes through the service"
    }), "\n", createVNode(_components.p, {
      children: "The examples accept the document in the request body, which is fine up to a few megabytes. For larger files, let the client upload straight to object storage with a presigned URL. The client then calls the publish endpoint with the object key, and the service publishes the claim without ever holding the bytes. This removes the body limit problem entirely, and it keeps the service’s memory use flat."
    }), "\n", createVNode(_components.h2, {
      id: "common-mistakes",
      children: "Common mistakes"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Publishing before the blob exists."
        }), " A consumer then gets a reference to nothing."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Deleting the blob before processing succeeds."
        }), " A crash in the handler loses the document."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Forgetting the framework’s body limit."
        }), " Spring WebFlux allows 256 KB by default, and Express allows 100 KB."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A lifecycle rule shorter than the redelivery window."
        }), " Blobs disappear while their messages are still waiting."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Treating a missing blob as a poison message."
        }), " Retrying forever blocks the partition. Decide what “missing” means, and skip or dead-letter it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Logging the document."
        }), " The envelope and the logs must never carry the full payload or personal data."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Skipping the checksum."
        }), " Without it, a corrupted or replaced blob is processed as if it were valid."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.p, {
      children: "Use the broker for what it is good at: many small events. Route by size. Keep the inline path for small events, so most traffic stays simple. For large documents, store the bytes in blob storage first, publish a small envelope with a checksummed claim, and let the consumer redeem the claim and delete the blob only after it has done the work."
    }), "\n", createVNode(_components.p, {
      children: "Production hardening still means a dead-letter topic for records that keep failing, the outbox pattern when the database and the event must agree, and monitoring of the claim-path share and orphaned blobs. The examples show the core design in three stacks, with every file in the explorers above."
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

const url = "src/content/blog/event-driven-small-and-large-payloads.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/event-driven-small-and-large-payloads.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/event-driven-small-and-large-payloads.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
