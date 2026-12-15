// Source files for the competing consumers examples in examples/competing-consumers.
// Read at build time, so the blog always shows the code that is in the repository.

const sources = import.meta.glob(
  '/examples/competing-consumers/**/*.{java,xml,yml,yaml,cs,csproj,json,js,properties}',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ROOT = '/examples/competing-consumers/';

const languageByExtension: Record<string, string> = {
  java: 'java', xml: 'xml', csproj: 'xml', yml: 'yaml', yaml: 'yaml', cs: 'csharp',
  json: 'json', js: 'javascript', properties: 'properties',
};

export interface ExampleFile {
  name: string;
  code: string;
  lang: string;
}

// Every file under one folder, sorted by path. `strip` removes a leading folder from the shown name.
function filesIn(folder: string, strip = ''): ExampleFile[] {
  const prefix = folder ? `${ROOT}${folder}/` : ROOT;
  return Object.entries(sources)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, code]) => {
      const relative = path.slice(prefix.length);
      const ext = relative.split('.').pop()?.toLowerCase() ?? '';
      const name = strip && relative.startsWith(strip) ? relative.slice(strip.length) : relative;
      return { name, code, lang: languageByExtension[ext] ?? 'text' };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// One tab per language, like the other code blocks on the site.
// `notes` are shown inside the same tab, below the code.
export const competingConsumersExamples = [
  {
    label: 'Java (Spring Boot)',
    language: 'java',
    files: filesIn('springboot'),
    notes: [
      "**Spring Kafka.** `OrderEventPublisher` sends every event with the order ID as the record key. That one line is what keeps an order's events in one partition. `spring.kafka.listener.concurrency: 3` starts three consumers in the `order-processors` group, so the three partitions are shared out one per consumer.",
      "`OrderProjection` applies an event only when its version is newer than the last one applied. A redelivered or out-of-date event is then harmless. The map is in memory to keep the example short. In production, store the version in the same database row as the order.",
      "Run it with JDK 21 and Maven, against the Kafka broker from the Docker Compose file: `mvn spring-boot:run`. The demo publishes four events when it starts, and each consumer logs the partition and offset it read from.",
    ],
  },
  {
    label: 'JavaScript (Node.js)',
    language: 'javascript',
    files: filesIn('nodejs'),
    notes: [
      "**kafkajs.** `producer.send` is awaited for each event, so the events for one order are published in order. Sending them concurrently can reorder them when a send is retried.",
      "`eachMessage` is called one record at a time for each partition. kafkajs commits an offset only after the handler's promise resolves, so a crash in `handle` means the record is read again. Run it with Node.js 18 or newer: `npm install`, then `npm run publish` and, in one or more other terminals, `npm run consume`.",
    ],
  },
  {
    label: 'C# (.NET)',
    language: 'csharp',
    files: filesIn('dotnet'),
    notes: [
      "**Confluent.Kafka.** The producer sets `Partitioner.Murmur2Random`. The Java client uses murmur2 by default, and librdkafka, the engine under Confluent.Kafka, defaults to a different hash. Without this line, the same order ID could land in a different partition from the Java service.",
      "`EnableAutoCommit = false` with `consumer.Commit(result)` after the handler means the offset moves forward only when the event has been handled. Run the demo with `dotnet run`, and start a consumer with `dotnet run -- consume`. Start more consumers in other terminals to watch the partitions move between them.",
    ],
  },
];

export const competingConsumersInfrastructure = [
  {
    label: 'Docker Compose',
    language: 'yaml',
    files: filesIn('').filter(file => file.name === 'docker-compose.yml'),
  },
];
