import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$CodeTabs } from './CodeTabs-CWSVOjzv.js';
import 'clsx';

const __vite_glob_0_0 = "services:\n  kafka:\n    image: apache/kafka:3.9.0\n    ports:\n      - \"9092:9092\"\n    environment:\n      KAFKA_NODE_ID: 1\n      KAFKA_PROCESS_ROLES: broker,controller\n      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093\n      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092\n      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER\n      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT\n      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093\n      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1\n      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1\n      KAFKA_GROUP_INITIAL_REBALANCE_DELAY_MS: 0\n      # Partitions for topics created without an explicit count.\n      KAFKA_NUM_PARTITIONS: 3\n";

const __vite_glob_0_1 = "// The version grows by one with every change to the order, so a consumer can tell old or repeated events from new ones.\npublic record OrderEvent(string OrderId, string CustomerId, string Type, long Version, DateTimeOffset OccurredAt);\n";

const __vite_glob_0_2 = "<Project Sdk=\"Microsoft.NET.Sdk\">\n\n  <PropertyGroup>\n    <OutputType>Exe</OutputType>\n    <TargetFramework>net10.0</TargetFramework>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <Nullable>enable</Nullable>\n  </PropertyGroup>\n\n  <ItemGroup>\n    <PackageReference Include=\"Confluent.Kafka\" Version=\"2.6.1\" />\n  </ItemGroup>\n\n</Project>\n";

const __vite_glob_0_3 = "using System.Text.Json;\nusing Confluent.Kafka;\n\n// `dotnet run` publishes the demo events. `dotnet run -- consume` runs a consumer.\nif (args.FirstOrDefault() == \"consume\")\n{\n    await ConsumeAsync();\n}\nelse\n{\n    await PublishDemoAsync();\n}\n\nstatic async Task PublishDemoAsync()\n{\n    const string topic = \"orders\";\n    var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);\n\n    var config = new ProducerConfig\n    {\n        BootstrapServers = \"localhost:9092\",\n        // Use the same hash as the Java services. Clients that default to another hash\n        // can send the same key to a different partition.\n        Partitioner = Partitioner.Murmur2Random,\n        EnableIdempotence = true,\n        Acks = Acks.All,\n    };\n    using var producer = new ProducerBuilder<string, string>(config).Build();\n\n    var events = new[]\n    {\n        new OrderEvent(\"order-1001\", \"customer-42\", \"OrderPlaced\", 1, DateTimeOffset.UtcNow),\n        new OrderEvent(\"order-1002\", \"customer-7\", \"OrderPlaced\", 1, DateTimeOffset.UtcNow),\n        new OrderEvent(\"order-1001\", \"customer-42\", \"OrderPaid\", 2, DateTimeOffset.UtcNow),\n        new OrderEvent(\"order-1001\", \"customer-42\", \"OrderShipped\", 3, DateTimeOffset.UtcNow),\n    };\n\n    foreach (var evt in events)\n    {\n        // The key decides the partition. Same order, same partition, in publish order.\n        var result = await producer.ProduceAsync(topic, new Message<string, string>\n        {\n            Key = evt.OrderId,\n            Value = JsonSerializer.Serialize(evt, json),\n        });\n        Console.WriteLine($\"{evt.OrderId} {evt.Type} -> partition {result.Partition.Value}, offset {result.Offset.Value}\");\n    }\n\n    producer.Flush(TimeSpan.FromSeconds(10));\n}\n\nstatic async Task ConsumeAsync()\n{\n    const string topic = \"orders\";\n    var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);\n\n    var config = new ConsumerConfig\n    {\n        BootstrapServers = \"localhost:9092\",\n        GroupId = \"order-processors\",\n        AutoOffsetReset = AutoOffsetReset.Earliest,\n        // Commit only after the handler has finished with the event.\n        EnableAutoCommit = false,\n    };\n    using var consumer = new ConsumerBuilder<string, string>(config).Build();\n    consumer.Subscribe(topic);\n\n    using var cts = new CancellationTokenSource();\n    Console.CancelKeyPress += (_, e) =>\n    {\n        e.Cancel = true;\n        cts.Cancel();\n    };\n\n    try\n    {\n        while (true)\n        {\n            var result = consumer.Consume(cts.Token);\n            var evt = JsonSerializer.Deserialize<OrderEvent>(result.Message.Value, json)!;\n            Console.WriteLine($\"partition={result.Partition.Value} offset={result.Offset.Value} key={result.Message.Key} type={evt.Type} version={evt.Version}\");\n\n            // Handle the event here. If the process crashes before the commit, Kafka delivers the event again.\n            consumer.Commit(result);\n        }\n    }\n    catch (OperationCanceledException)\n    {\n        consumer.Close();\n    }\n}\n";

const __vite_glob_0_4 = "const { Kafka } = require('kafkajs');\n\nconst kafka = new Kafka({ clientId: 'order-processor', brokers: ['localhost:9092'] });\nconst consumer = kafka.consumer({ groupId: 'order-processors' });\n\n// Start several copies of this script. Kafka splits the partitions among the running copies.\nasync function handle(event) {\n  console.log(`${event.orderId} -> ${event.type} (v${event.version})`);\n}\n\nasync function main() {\n  await consumer.connect();\n  await consumer.subscribe({ topic: 'orders', fromBeginning: true });\n\n  await consumer.run({\n    // kafkajs calls eachMessage one record at a time for each partition, in offset order.\n    eachMessage: async ({ partition, message }) => {\n      const event = JSON.parse(message.value.toString());\n      console.log(`partition=${partition} offset=${message.offset} key=${message.key.toString()}`);\n\n      // When this promise resolves, kafkajs marks the offset as processed and commits it.\n      await handle(event);\n    },\n  });\n}\n\nmain().catch(err => {\n  console.error(err);\n  process.exit(1);\n});\n";

const __vite_glob_0_5 = "{\n  \"name\": \"order-events\",\n  \"version\": \"1.0.0\",\n  \"private\": true,\n  \"description\": \"Competing consumers on a keyed Kafka topic\",\n  \"scripts\": {\n    \"publish\": \"node producer.js\",\n    \"consume\": \"node consumer.js\"\n  },\n  \"dependencies\": {\n    \"kafkajs\": \"^2.2.4\"\n  },\n  \"engines\": {\n    \"node\": \">=18\"\n  }\n}\n";

const __vite_glob_0_6 = "const { Kafka } = require('kafkajs');\n\nconst kafka = new Kafka({ clientId: 'order-api', brokers: ['localhost:9092'] });\nconst producer = kafka.producer();\n\n// The key decides the partition. Every event for one order lands in the same partition.\nasync function publish(event) {\n  await producer.send({\n    topic: 'orders',\n    messages: [{ key: event.orderId, value: JSON.stringify(event) }],\n  });\n}\n\nasync function main() {\n  await producer.connect();\n\n  // Sent one after another, so the events for each order are published in order.\n  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderPlaced', version: 1 });\n  await publish({ orderId: 'order-1002', customerId: 'customer-7', type: 'OrderPlaced', version: 1 });\n  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderPaid', version: 2 });\n  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderShipped', version: 3 });\n\n  await producer.disconnect();\n}\n\nmain().catch(err => {\n  console.error(err);\n  process.exit(1);\n});\n";

const __vite_glob_0_7 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n  <modelVersion>4.0.0</modelVersion>\n\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.4.1</version>\n  </parent>\n\n  <groupId>com.example</groupId>\n  <artifactId>order-events</artifactId>\n  <version>0.0.1-SNAPSHOT</version>\n\n  <properties>\n    <java.version>21</java.version>\n  </properties>\n\n  <dependencies>\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter</artifactId>\n    </dependency>\n    <dependency>\n      <groupId>org.springframework.boot</groupId>\n      <artifactId>spring-boot-starter-json</artifactId>\n    </dependency>\n    <dependency>\n      <groupId>org.springframework.kafka</groupId>\n      <artifactId>spring-kafka</artifactId>\n    </dependency>\n  </dependencies>\n\n  <build>\n    <plugins>\n      <plugin>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-maven-plugin</artifactId>\n      </plugin>\n    </plugins>\n  </build>\n</project>\n";

const __vite_glob_0_8 = "package com.example.orders;\n\nimport java.time.Instant;\n\n// The version grows by one with every change to the order, so a consumer can tell old or repeated events from new ones.\npublic record OrderEvent(String orderId, String customerId, String type, long version, Instant occurredAt) {}\n";

const __vite_glob_0_9 = "package com.example.orders;\n\nimport org.apache.kafka.clients.consumer.ConsumerRecord;\nimport org.slf4j.Logger;\nimport org.slf4j.LoggerFactory;\nimport org.springframework.kafka.annotation.KafkaListener;\nimport org.springframework.stereotype.Component;\n\n@Component\npublic class OrderEventConsumer {\n\n    private static final Logger log = LoggerFactory.getLogger(OrderEventConsumer.class);\n\n    private final OrderProjection projection;\n\n    public OrderEventConsumer(OrderProjection projection) {\n        this.projection = projection;\n    }\n\n    // Spring starts `concurrency` consumers in this group, and Kafka gives each partition to exactly one of them.\n    @KafkaListener(topics = \"orders\", groupId = \"order-processors\")\n    public void onEvent(ConsumerRecord<String, OrderEvent> record) {\n        OrderEvent event = record.value();\n        log.info(\"partition={} offset={} key={} type={} version={}\",\n                record.partition(), record.offset(), record.key(), event.type(), event.version());\n\n        // Returning from this method is what lets the offset be committed.\n        projection.apply(event);\n    }\n}\n";

const __vite_glob_0_10 = "package com.example.orders;\n\nimport org.springframework.kafka.core.KafkaTemplate;\nimport org.springframework.stereotype.Service;\n\n@Service\npublic class OrderEventPublisher {\n\n    private static final String TOPIC = \"orders\";\n\n    private final KafkaTemplate<String, OrderEvent> kafka;\n\n    public OrderEventPublisher(KafkaTemplate<String, OrderEvent> kafka) {\n        this.kafka = kafka;\n    }\n\n    public void publish(OrderEvent event) {\n        // The key decides the partition. Every event for one order goes to the same partition,\n        // so the consumers see that order's events in the order they were published.\n        kafka.send(TOPIC, event.orderId(), event);\n    }\n}\n";

const __vite_glob_0_11 = "package com.example.orders;\n\nimport java.time.Instant;\nimport org.springframework.boot.CommandLineRunner;\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\nimport org.springframework.context.annotation.Bean;\n\n@SpringBootApplication\npublic class OrderEventsApplication {\n\n    public static void main(String[] args) {\n        SpringApplication.run(OrderEventsApplication.class, args);\n    }\n\n    // Demo only: publish a few events for two orders when the application starts.\n    @Bean\n    CommandLineRunner demo(OrderEventPublisher publisher) {\n        return args -> {\n            publisher.publish(new OrderEvent(\"order-1001\", \"customer-42\", \"OrderPlaced\", 1, Instant.now()));\n            publisher.publish(new OrderEvent(\"order-1002\", \"customer-7\", \"OrderPlaced\", 1, Instant.now()));\n            publisher.publish(new OrderEvent(\"order-1001\", \"customer-42\", \"OrderPaid\", 2, Instant.now()));\n            publisher.publish(new OrderEvent(\"order-1001\", \"customer-42\", \"OrderShipped\", 3, Instant.now()));\n        };\n    }\n}\n";

const __vite_glob_0_12 = "package com.example.orders;\n\nimport java.util.Map;\nimport java.util.concurrent.ConcurrentHashMap;\nimport org.springframework.stereotype.Component;\n\n// Keeps the latest version applied for each order. In production this is a database row,\n// updated in the same transaction as the state change.\n@Component\npublic class OrderProjection {\n\n    private final Map<String, Long> appliedVersion = new ConcurrentHashMap<>();\n\n    public void apply(OrderEvent event) {\n        appliedVersion.compute(event.orderId(), (orderId, current) -> {\n            // A repeated or out-of-date event does not change the state.\n            if (current != null && event.version() <= current) {\n                return current;\n            }\n            System.out.printf(\"%s -> %s (v%d)%n\", orderId, event.type(), event.version());\n            return event.version();\n        });\n    }\n}\n";

const __vite_glob_0_13 = "spring:\n  kafka:\n    bootstrap-servers: localhost:9092\n    producer:\n      key-serializer: org.apache.kafka.common.serialization.StringSerializer\n      value-serializer: org.springframework.kafka.support.serializer.JsonSerializer\n      acks: all\n      properties:\n        enable.idempotence: true\n    consumer:\n      group-id: order-processors\n      auto-offset-reset: earliest\n      enable-auto-commit: false\n      key-deserializer: org.apache.kafka.common.serialization.StringDeserializer\n      value-deserializer: org.springframework.kafka.support.serializer.JsonDeserializer\n      properties:\n        spring.json.value.default.type: com.example.orders.OrderEvent\n        spring.json.trusted.packages: com.example.orders\n    listener:\n      # Three consumers in the group. The topic has three partitions, so each consumer owns one.\n      concurrency: 3\n      # Commit each record's offset only after the listener method returns.\n      ack-mode: record\n";

const sources = /* #__PURE__ */ Object.assign({"/examples/competing-consumers/docker-compose.yml": __vite_glob_0_0,"/examples/competing-consumers/dotnet/OrderEvent.cs": __vite_glob_0_1,"/examples/competing-consumers/dotnet/OrderEvents.csproj": __vite_glob_0_2,"/examples/competing-consumers/dotnet/Program.cs": __vite_glob_0_3,"/examples/competing-consumers/nodejs/consumer.js": __vite_glob_0_4,"/examples/competing-consumers/nodejs/package.json": __vite_glob_0_5,"/examples/competing-consumers/nodejs/producer.js": __vite_glob_0_6,"/examples/competing-consumers/springboot/pom.xml": __vite_glob_0_7,"/examples/competing-consumers/springboot/src/main/java/com/example/orders/OrderEvent.java": __vite_glob_0_8,"/examples/competing-consumers/springboot/src/main/java/com/example/orders/OrderEventConsumer.java": __vite_glob_0_9,"/examples/competing-consumers/springboot/src/main/java/com/example/orders/OrderEventPublisher.java": __vite_glob_0_10,"/examples/competing-consumers/springboot/src/main/java/com/example/orders/OrderEventsApplication.java": __vite_glob_0_11,"/examples/competing-consumers/springboot/src/main/java/com/example/orders/OrderProjection.java": __vite_glob_0_12,"/examples/competing-consumers/springboot/src/main/resources/application.yml": __vite_glob_0_13


});
const ROOT = "/examples/competing-consumers/";
const languageByExtension = {
  java: "java",
  xml: "xml",
  csproj: "xml",
  yml: "yaml",
  yaml: "yaml",
  cs: "csharp",
  json: "json",
  js: "javascript",
  properties: "properties"
};
function filesIn(folder, strip = "") {
  const prefix = folder ? `${ROOT}${folder}/` : ROOT;
  return Object.entries(sources).filter(([path]) => path.startsWith(prefix)).map(([path, code]) => {
    const relative = path.slice(prefix.length);
    const ext = relative.split(".").pop()?.toLowerCase() ?? "";
    const name = strip && relative.startsWith(strip) ? relative.slice(strip.length) : relative;
    return { name, code, lang: languageByExtension[ext] ?? "text" };
  }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}
const competingConsumersExamples = [
  {
    label: "Java (Spring Boot)",
    language: "java",
    files: filesIn("springboot"),
    notes: [
      "**Spring Kafka.** `OrderEventPublisher` sends every event with the order ID as the record key. That one line is what keeps an order's events in one partition. `spring.kafka.listener.concurrency: 3` starts three consumers in the `order-processors` group, so the three partitions are shared out one per consumer.",
      "`OrderProjection` applies an event only when its version is newer than the last one applied. A redelivered or out-of-date event is then harmless. The map is in memory to keep the example short. In production, store the version in the same database row as the order.",
      "Run it with JDK 21 and Maven, against the Kafka broker from the Docker Compose file: `mvn spring-boot:run`. The demo publishes four events when it starts, and each consumer logs the partition and offset it read from."
    ]
  },
  {
    label: "JavaScript (Node.js)",
    language: "javascript",
    files: filesIn("nodejs"),
    notes: [
      "**kafkajs.** `producer.send` is awaited for each event, so the events for one order are published in order. Sending them concurrently can reorder them when a send is retried.",
      "`eachMessage` is called one record at a time for each partition. kafkajs commits an offset only after the handler's promise resolves, so a crash in `handle` means the record is read again. Run it with Node.js 18 or newer: `npm install`, then `npm run publish` and, in one or more other terminals, `npm run consume`."
    ]
  },
  {
    label: "C# (.NET)",
    language: "csharp",
    files: filesIn("dotnet"),
    notes: [
      "**Confluent.Kafka.** The producer sets `Partitioner.Murmur2Random`. The Java client uses murmur2 by default, and librdkafka, the engine under Confluent.Kafka, defaults to a different hash. Without this line, the same order ID could land in a different partition from the Java service.",
      "`EnableAutoCommit = false` with `consumer.Commit(result)` after the handler means the offset moves forward only when the event has been handled. Run the demo with `dotnet run`, and start a consumer with `dotnet run -- consume`. Start more consumers in other terminals to watch the partitions move between them."
    ]
  }
];
const competingConsumersInfrastructure = [
  {
    label: "Docker Compose",
    language: "yaml",
    files: filesIn("").filter((file) => file.name === "docker-compose.yml")
  }
];

const frontmatter = {
  "title": "Competing Consumers: Scaling Message Processing with Partitions and Keys",
  "description": "How competing consumers scale message processing, how Kafka partitions work, and why the partition key decides ordering, parallelism and hot spots. Diagrams and working examples in Spring Boot, Node.js and .NET.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Competing Consumers", "Kafka"],
  "category": ["Architecture", "Microservices", "System Design", "Event Driven"],
  "draft": false,
  "featured": false,
  "readingTime": "20 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "the-problem-one-consumer-is-a-bottleneck",
    "text": "The problem: one consumer is a bottleneck"
  }, {
    "depth": 2,
    "slug": "the-pattern",
    "text": "The pattern"
  }, {
    "depth": 2,
    "slug": "how-partitions-work",
    "text": "How partitions work"
  }, {
    "depth": 2,
    "slug": "why-the-partition-key-matters",
    "text": "Why the partition key matters"
  }, {
    "depth": 3,
    "slug": "what-goes-wrong-without-a-key",
    "text": "What goes wrong without a key"
  }, {
    "depth": 3,
    "slug": "choosing-a-key",
    "text": "Choosing a key"
  }, {
    "depth": 3,
    "slug": "hot-partitions",
    "text": "Hot partitions"
  }, {
    "depth": 3,
    "slug": "changing-the-partition-count",
    "text": "Changing the partition count"
  }, {
    "depth": 3,
    "slug": "keys-across-services",
    "text": "Keys across services"
  }, {
    "depth": 2,
    "slug": "delivery-failures-and-retries",
    "text": "Delivery, failures and retries"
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
    "slug": "start-the-broker",
    "text": "Start the broker"
  }, {
    "depth": 3,
    "slug": "see-partitions-and-keys-in-action",
    "text": "See partitions and keys in action"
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
        src: "/blog/competing-consumers/hero.svg",
        alt: "Diagram: the Order API publishes events keyed by order ID to a topic with three partitions. P0 holds order 1002, P1 holds order 1001, and P2 holds order 1003. Consumers C1, C2 and C3 in one group each own one partition.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "The key picks the partition, and each partition has exactly one consumer in the group."
      })]
    }), "\n", createVNode(_components.p, {
      children: "An order service publishes an event for every change to an order: placed, paid, shipped, cancelled. At 500 events a second, with each event taking 40 ms to handle, one consumer needs 20 seconds of work for every second of traffic. The backlog grows without limit, and customers get their confirmation emails hours late."
    }), "\n", createVNode(_components.p, {
      children: ["Competing consumers fix this by running several consumers against the same stream of messages. Each message goes to one of them, and adding consumers adds throughput. The hard part is not running more consumers. It is deciding which consumer gets which message, because that decision controls the order in which events are processed. In a partitioned log such as Kafka, the ", createVNode(_components.strong, {
        children: "partition key"
      }), " makes that decision."]
    }), "\n", createVNode(_components.p, {
      children: "This article covers the pattern, how partitions work, why the key matters so much, how to choose one, and working examples in Spring Boot, Node.js and .NET."
    }), "\n", createVNode(_components.h2, {
      id: "the-problem-one-consumer-is-a-bottleneck",
      children: "The problem: one consumer is a bottleneck"
    }), "\n", createVNode(_components.p, {
      children: "The number of handlers you need is roughly the arrival rate multiplied by the time each message takes:"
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
            children: createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "500 events/s × 0.040 s per event = 20 handlers busy at all times"
                })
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
            "data-code": "500 events/s × 0.040 s per event = 20 handlers busy at all times",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "A single consumer, even one with a thread pool, has three limits:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Backlog grows."
        }), " When events arrive faster than they are handled, the queue lengthens and every event waits longer than the one before it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A faster machine has a ceiling."
        }), " Vertical scaling helps for a while. It does not change the shape of the problem."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "One crash stops everything."
        }), " The whole flow depends on one process being healthy."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "Scaling out means several consumers, each doing part of the work. The question is how to divide the work without breaking the business rules."
    }), "\n", createVNode(_components.h2, {
      id: "the-pattern",
      children: "The pattern"
    }), "\n", createVNode(_components.p, {
      children: ["In the ", createVNode(_components.strong, {
        children: "competing consumers"
      }), " pattern, several consumers read from one channel. Each message is delivered to exactly one of them. You add consumers to add throughput, remove them to save cost, and when one fails, its messages go to the others."]
    }), "\n", createVNode(_components.p, {
      children: "Messaging systems implement this in two families:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {}), createVNode(_components.th, {
            children: "Queue (Amazon SQS, RabbitMQ, Azure Service Bus queues)"
          }), createVNode(_components.th, {
            children: "Partitioned log (Kafka, Amazon Kinesis, Azure Event Hubs)"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "How a message leaves"
          }), createVNode(_components.td, {
            children: "The consumer acknowledges it, and it is deleted"
          }), createVNode(_components.td, {
            children: "The consumer commits an offset, and the event stays until retention ends"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Who gets a message"
          }), createVNode(_components.td, {
            children: "Any free consumer"
          }), createVNode(_components.td, {
            children: "One consumer in the group, fixed for each partition"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Ordering"
          }), createVNode(_components.td, {
            children: "None in a standard queue. FIFO queues order messages within a message group"
          }), createVNode(_components.td, {
            children: "Order within each partition"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Parallelism limit"
          }), createVNode(_components.td, {
            children: "The number of consumers"
          }), createVNode(_components.td, {
            children: "The number of partitions"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Replay"
          }), createVNode(_components.td, {
            children: "Not normally"
          }), createVNode(_components.td, {
            children: "Yes: move the offset back and read again"
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "This article focuses on the partitioned log, because the partition key is where most of the design decisions live. The same reasoning applies to a queue with a message group ID (SQS FIFO) or a session ID (Azure Service Bus) in place of the key."
    }), "\n", createVNode(_components.h2, {
      id: "how-partitions-work",
      children: "How partitions work"
    }), "\n", createVNode(_components.p, {
      children: ["A Kafka topic is split into a fixed number of ", createVNode(_components.strong, {
        children: "partitions"
      }), ". Each partition is an ordered, append-only log."]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/competing-consumers/partition-log.svg",
        alt: "A row of seven boxes, numbered by offset 0 to 6, holding order events. Offsets 0 to 3 are processed and committed. Offset 4 is being read. Offsets 5 and 6 are not read yet. New events are appended to the right.",
        width: "960",
        height: "420",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Each event gets the next offset. The consumer group records how far it has read, and that position is what survives a restart."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Five rules describe how the pieces fit together."
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A partition is ordered."
        }), " Each event gets the next offset in its partition. Events are never inserted in the middle or changed in place. Order is guaranteed within a partition, and nowhere else."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The producer chooses the partition."
        }), " It can name one explicitly, hash a key, or send without a key. With no key, the client spreads records across partitions, so related events may end up anywhere. The key is the normal choice, and the rest of this article assumes it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Each partition has one owner per group."
        }), " A consumer group assigns every partition to exactly one consumer in the group. A consumer can own several partitions, but no two consumers in the same group read the same partition at once. This is the “competing” part: different consumers get different partitions."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Offsets are tracked per group and per partition."
        }), " The group commits “I have finished everything up to offset 41 in partition 2.” If the owner crashes, the new owner starts from the last committed offset. Some events may be processed twice, so handlers have to tolerate repeats."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Membership changes trigger a rebalance."
        }), " When a consumer joins, leaves or crashes, Kafka reassigns the partitions. The affected partitions pause while this happens. The cooperative sticky assignor moves only the partitions that must move, which keeps the pause short."]
      }), "\n"]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/competing-consumers/consumer-group.svg",
        alt: "Two panels. Left: four consumers and three partitions, where C1, C2 and C3 each own one partition and C4 is idle. Right: C2 has crashed, and Kafka assigns its partition P1 to C4.",
        width: "960",
        height: "540",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Parallelism is capped by the partition count. The fourth consumer is idle until a partition frees up, and when C2 fails, C4 takes over its partition."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["The consequence is simple. ", createVNode(_components.strong, {
        children: "A topic with three partitions can be processed by at most three consumers in a group at a time."
      }), " Adding a fourth consumer does nothing for throughput, and it only becomes useful as a standby."]
    }), "\n", createVNode(_components.p, {
      children: "Plan the partition count for the consumers you expect over the life of the topic, not for today. Partitions can be added later, but they cannot be removed, and adding them changes how keys map to partitions, as described below."
    }), "\n", createVNode(_components.h2, {
      id: "why-the-partition-key-matters",
      children: "Why the partition key matters"
    }), "\n", createVNode(_components.p, {
      children: "Kafka guarantees order only within one partition. The partition key decides which events share a partition. So one choice answers two questions at once:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Which events must be processed in order?"
        }), " Events with the same key always share a partition, so they are processed in order."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Which events can run in parallel?"
        }), " Events with different keys may land on different partitions and run at the same time."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: ["The rule for choosing a key follows from that: ", createVNode(_components.strong, {
        children: "use the identifier of the thing whose state changes and whose events must be applied in order."
      }), " For orders, that is the order ID. For bank transactions, the account ID. For sensor readings, the device ID."]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/competing-consumers/key-routing.svg",
        alt: "Six incoming events for orders 1001, 1002 and 1003 pass through a hash box that takes the key modulo 3. All events for order 1001 go to partition P1, all events for order 1002 go to P0, and all events for order 1003 go to P2.",
        width: "960",
        height: "580",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The client hashes the key and takes it modulo the partition count. The same key always maps to the same partition, so an order’s events stay in order."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["Follow order 1001 through the diagram. All three of its events land in P1. Only one consumer, C2, reads P1, so C2 applies ", createVNode(_components.code, {
        children: "OrderPlaced"
      }), ", then ", createVNode(_components.code, {
        children: "OrderPaid"
      }), ", then ", createVNode(_components.code, {
        children: "OrderShipped"
      }), ". Meanwhile C1 and C3 process the events for orders 1002 and 1003 at the same time. You get parallelism across orders and order within each order, which is the trade the key buys."]
    }), "\n", createVNode(_components.p, {
      children: "The exact partition is decided by the hash function, not by you. The diagram shows one plausible result. What matters is that the mapping is stable, so every event for an order keeps going to the same place."
    }), "\n", createVNode(_components.h3, {
      id: "what-goes-wrong-without-a-key",
      children: "What goes wrong without a key"
    }), "\n", createVNode(_components.p, {
      children: "Here is the failure that the key prevents. Suppose the producer sends events without a key, and the client spreads them across partitions."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/competing-consumers/ordering-problem.svg",
        alt: "Top panel: without a key, OrderPlaced goes to P0 and OrderCancelled goes to P1. The consumer on P1 applies the cancellation at 0.5 seconds, and the consumer on P0 applies the placement at 2.0 seconds, so the final state is Placed, which is wrong. Bottom panel: with the order ID as key, both events go to P1, one consumer applies them in order, and the final state is Cancelled, which is correct.",
        width: "960",
        height: "520",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "The same two events give different results. The key puts both events on one partition, so one consumer applies them in order."
      })]
    }), "\n", createVNode(_components.p, {
      children: "Nothing errors and no alarm fires. The order simply shows as placed when the customer cancelled it, and the cancellation is gone from the system. This bug only appears under load, when the two consumers run at different speeds, so it is easy to miss in testing."
    }), "\n", createVNode(_components.h3, {
      id: "choosing-a-key",
      children: "Choosing a key"
    }), "\n", createVNode(_components.p, {
      children: "Four criteria matter."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Ordering scope."
        }), " The key must include everything whose events must stay in order. Key by customer if you need order per customer. Key by order if order per order is enough. A coarser key gives stronger ordering and less parallelism. A finer key gives more parallelism and weaker ordering."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Cardinality."
        }), " You need many distinct key values, far more than the partition count. Thousands of order IDs spread evenly over twelve partitions. Three tenant IDs cannot use twelve partitions at all."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Stability."
        }), " The key must not change during the life of the entity. Keying by a customer’s email breaks the moment the customer changes it, because the old and new events land in different partitions and can be applied out of order."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "No random or time-based values."
        }), " A random ID or a timestamp per event turns every event into its own key, which is the same as having no key. The ordering is gone."]
      }), "\n"]
    }), "\n", createVNode(_components.h3, {
      id: "hot-partitions",
      children: "Hot partitions"
    }), "\n", createVNode(_components.p, {
      children: "Real keys are rarely evenly spread. If one tenant produces 74% of the events and you key by tenant ID, that tenant’s partition gets 74% of the traffic."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/competing-consumers/hot-partition.svg",
        alt: "Two bar charts of traffic per partition. Left, keyed by tenant ID: P1 holds 74 percent of events while P0 and P2 hold 12 and 14 percent, and the consumer for P1 falls behind. Right, keyed by order ID: each of the three partitions holds about a third of the events.",
        width: "960",
        height: "500",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Keyed by tenant, one partition and one consumer do most of the work. Keyed by order, the same traffic spreads evenly."
      })]
    }), "\n", createVNode(_components.p, {
      children: "This is the trap of a key with too few values. The consumer for the hot partition falls behind, its lag grows, and adding consumers does not help, because the hot partition still has only one owner."
    }), "\n", createVNode(_components.p, {
      children: "You have four options, in order of preference."
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Use a finer key."
        }), " A composite such as ", createVNode(_components.code, {
          children: "tenantId:orderId"
        }), " spreads the load while keeping each order in order. This works only when you do not need ordering across the whole tenant."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Accept the skew if one consumer can handle it."
        }), " Measure the rate for the hot key against what one consumer can process, and alert when lag grows."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Split the work, not the key."
        }), " If part of the handler is independent of ordering, such as sending a notification or writing an audit record, move it to a separate topic or a separate consumer group."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Salt the key."
        }), " Add a random suffix to spread one key over several partitions. You lose ordering for that key, and you need a step that merges the results. Use it only when the events really are independent."]
      }), "\n"]
    }), "\n", createVNode(_components.h3, {
      id: "changing-the-partition-count",
      children: "Changing the partition count"
    }), "\n", createVNode(_components.p, {
      children: ["Kafka’s default partitioner maps a key to ", createVNode(_components.code, {
        children: "hash(key) mod partitionCount"
      }), ". If you change the count, most keys change partition. Going from three partitions to four moves about three in four keys."]
    }), "\n", createVNode(_components.p, {
      children: "That breaks ordering during the change. Old events for an order may still be in the old partition, while new events go to the new one, and two consumers may process them at the same time. The safe approach is to choose a generous count up front. If you must change it, either wait until the consumers have drained the old partitions before producing again, or create a new topic with the new count and move producers and consumers over."
    }), "\n", createVNode(_components.h3, {
      id: "keys-across-services",
      children: "Keys across services"
    }), "\n", createVNode(_components.p, {
      children: "Two details cause problems when several services produce to one topic."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Use the same hash everywhere."
        }), " The Java client hashes keys with murmur2. Some other clients default to a different hash. The librdkafka library, which sits under Confluent.Kafka for .NET, defaults to a CRC32-based hash. Without a matching setting, a .NET service and a Java service can send the same order ID to different partitions. The .NET example sets ", createVNode(_components.code, {
          children: "Partitioner.Murmur2Random"
        }), " for this reason."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Join topics on the same key and count."
        }), " To join two topics by key, both need the same key and the same partition count, so that matching keys land in matching partitions."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "delivery-failures-and-retries",
      children: "Delivery, failures and retries"
    }), "\n", createVNode(_components.p, {
      children: "Partition ownership and offset commits decide what happens when things go wrong."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Commit after processing."
        }), " Committing before the work is done gives at-most-once delivery: a crash after the commit loses the event. Committing after gives at-least-once delivery: a crash before the commit repeats the event. Choose at-least-once, and make the handler idempotent. The ", createVNode(_components.a, {
          href: "/blog/idempotent-consumer/",
          children: "idempotent consumer article"
        }), " covers how."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A poison message blocks its partition."
        }), " An event that always fails stops the offset from moving past it, so every later event on that partition waits. Retry a few times with backoff. After that, move the event to a dead-letter topic so the partition can continue."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Retries can reorder a key."
        }), " Moving a failed event to a retry topic lets the later events for the same key run first. If that breaks your rules, hold the whole key until the failed event succeeds, or accept that its later events may be applied first."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "when-to-use-it-and-when-not-to",
      children: "When to use it, and when not to"
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Use competing consumers when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "One consumer cannot keep up with the arrival rate, or latency grows under load."
      }), "\n", createVNode(_components.li, {
        children: "Messages are independent, or they are ordered by a key you can name."
      }), "\n", createVNode(_components.li, {
        children: "The handler can be made idempotent, so repeated delivery is safe."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: createVNode(_components.strong, {
        children: "Avoid it when:"
      })
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "Every message must be processed in one global order. A single partition and a single consumer are the only safe answer, and you get no parallelism."
      }), "\n", createVNode(_components.li, {
        children: "Work per message is tiny and throughput is not a concern."
      }), "\n", createVNode(_components.li, {
        children: "The key is so skewed that one partition carries most of the traffic, and the work cannot be split."
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-examples",
      children: "The examples"
    }), "\n", createVNode(_components.p, {
      children: "The three examples implement the same design. They publish order events keyed by order ID, consume them as a group of three, and ignore repeated or older versions of an order. They use the same topic, message format and group name, so you can compare them directly. They run against a single-node Kafka broker, started with Docker Compose."
    }), "\n", createVNode(_components.h3, {
      id: "start-the-broker",
      children: "Start the broker"
    }), "\n", createVNode(_components.p, {
      children: ["The example files are in the ", createVNode(_components.code, {
        children: "examples/competing-consumers"
      }), " folder of this site’s repository. Start the broker from there:"]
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
            "data-code": "docker compose up -d",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "This starts Kafka 3.9 in KRaft mode, with three partitions as the default for new topics."
    }), "\n", createVNode($$CodeTabs, {
      examples: competingConsumersInfrastructure
    }), "\n", createVNode(_components.h3, {
      id: "see-partitions-and-keys-in-action",
      children: "See partitions and keys in action"
    }), "\n", createVNode(_components.p, {
      children: "Create the topic with three partitions, then send keyed events. Everything before the colon is the key."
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
                  children: "# 1. Create the topic with three partitions"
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
                  children: "/opt/kafka/bin/kafka-topics.sh"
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
                  children: "localhost:9092"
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
                  children: "--create"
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
                  children: "--partitions"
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
                  children: "3"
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
                  children: "--replication-factor"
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
                  children: "1"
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
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# 2. Produce keyed events. The text before the colon is the key."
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
                  children: "'%s\\n'"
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
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'order-1001:{\"type\":\"OrderPlaced\",\"version\":1}'"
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
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'order-1002:{\"type\":\"OrderPlaced\",\"version\":1}'"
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
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'order-1001:{\"type\":\"OrderPaid\",\"version\":2}'"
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
                  children: "      "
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
                  children: "localhost:9092"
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
                  children: "      "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "--property"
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
                  children: "parse.key="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "true"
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
                  children: "--property"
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
                  children: "key.separator=:"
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
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "# 3. Read them back, with the partition and offset of each record"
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
                  children: "/opt/kafka/bin/kafka-console-consumer.sh"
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
                  children: "localhost:9092"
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
                  children: "--from-beginning"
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
                  children: "--max-messages"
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
                  children: "3"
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
                  children: "--property"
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
                  children: "print.partition="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "true"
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
                  children: "--property"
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
                  children: "print.offset="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "true"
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
                  children: "--property"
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
                  children: "print.key="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "true"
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
            "data-code": "docker compose exec kafka /opt/kafka/bin/kafka-topics.sh \\  --bootstrap-server localhost:9092 --create --topic orders --partitions 3 --replication-factor 1printf '%s\\n' \\  'order-1001:{\"type\":\"OrderPlaced\",\"version\":1}' \\  'order-1002:{\"type\":\"OrderPlaced\",\"version\":1}' \\  'order-1001:{\"type\":\"OrderPaid\",\"version\":2}' \\  | docker compose exec -T kafka /opt/kafka/bin/kafka-console-producer.sh \\      --bootstrap-server localhost:9092 --topic orders \\      --property parse.key=true --property key.separator=:docker compose exec kafka /opt/kafka/bin/kafka-console-consumer.sh \\  --bootstrap-server localhost:9092 --topic orders --from-beginning --max-messages 3 \\  --property print.partition=true --property print.offset=true --property print.key=true",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: ["The two ", createVNode(_components.code, {
        children: "order-1001"
      }), " records print the same partition number. The ", createVNode(_components.code, {
        children: "order-1002"
      }), " record may be in another partition, depending on the hash."]
    }), "\n", createVNode(_components.p, {
      children: "Next, run one of the consumers from the tabs below, and in another terminal check how the group shares out the partitions:"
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
                  children: "/opt/kafka/bin/kafka-consumer-groups.sh"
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
                  children: "localhost:9092"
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
                  children: "--describe"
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
                  children: "--group"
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
                  children: "order-processors"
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
            "data-code": "docker compose exec kafka /opt/kafka/bin/kafka-consumer-groups.sh \\  --bootstrap-server localhost:9092 --describe --group order-processors",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The output lists each partition with its current offset, its end offset, its lag, and the consumer that owns it. Start a second consumer and run the command again to watch partitions move to it."
    }), "\n", createVNode(_components.h3, {
      id: "the-code-by-language",
      children: "The code, by language"
    }), "\n", createVNode(_components.p, {
      children: "Each tab is a complete project. Pick a language, then a file in the list. All three use the same key, group name and version check."
    }), "\n", createVNode($$CodeTabs, {
      examples: competingConsumersExamples,
      syncKey: "competing-consumers-stack"
    }), "\n", createVNode(_components.h2, {
      id: "common-mistakes",
      children: "Common mistakes"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Keying by something random or time-based."
        }), " Every event gets its own partition, and the ordering is gone."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Keying by a value that changes."
        }), " An email address, a status, or a name can change mid-life, and the events split across partitions."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Adding consumers beyond the partition count and expecting more throughput."
        }), " The extra consumers sit idle."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Changing the partition count on a live topic."
        }), " Most keys move, and events for one order can be processed out of order during the change."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Mixing hash functions across services."
        }), " The same order ID lands in different partitions depending on which service sent it."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Committing before processing."
        }), " A crash after the commit loses the event."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "No dead-letter path."
        }), " One poison message stops its partition for good."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "A skewed key with no monitoring."
        }), " The hot partition’s lag grows quietly until customers notice."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.p, {
      children: "Competing consumers scale processing by letting several consumers share one stream. In a partitioned log, the sharing happens by partition, not by message. Each partition has one owner in the group, and each partition is ordered."
    }), "\n", createVNode(_components.p, {
      children: "That makes the partition key the most important decision in the design. It sets which events are ordered, how much work can run in parallel, and whether one partition becomes a hot spot. Choose the identifier of the entity whose events must stay in order, make sure it is stable and varied, and use the same hash in every producer. Keep the partition count generous, and monitor lag per partition so that a hot key shows up before it hurts."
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

const url = "src/content/blog/competing-consumers.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/competing-consumers.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/competing-consumers.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
