// Source files for the dead-letter queue examples in examples/dead-letter-queue.
// Read at build time, so the blog always shows the code that is in the repository.

const sources = import.meta.glob(
  '/examples/dead-letter-queue/**/*.{java,xml,yml,yaml,cs,csproj,json,js,md,sh,properties}',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ROOT = '/examples/dead-letter-queue/';

const languageByExtension: Record<string, string> = {
  java: 'java', xml: 'xml', csproj: 'xml', yml: 'yaml', yaml: 'yaml', cs: 'csharp',
  json: 'json', js: 'javascript', md: 'markdown', sh: 'bash', properties: 'properties',
};

export interface ExampleFile {
  name: string;
  code: string;
  lang: string;
}

// Build output and installed packages never belong in the blog, even when they exist on disk.
const isBuildOutput = (path: string) => /\/(node_modules|bin|obj|target)\//.test(path);

// Files under one folder, README first, then by path. `strip` removes a leading folder from the shown name.
function filesIn(folder: string, strip = ''): ExampleFile[] {
  const prefix = folder ? `${ROOT}${folder}/` : ROOT;
  return Object.entries(sources)
    .filter(([path]) => path.startsWith(prefix) && !isBuildOutput(path))
    .map(([path, code]) => {
      const relative = path.slice(prefix.length);
      const ext = relative.split('.').pop()?.toLowerCase() ?? '';
      const name = strip && relative.startsWith(strip) ? relative.slice(strip.length) : relative;
      return { name, code, lang: languageByExtension[ext] ?? 'text' };
    })
    .sort((a, b) => {
      const readmeA = a.name.toLowerCase().startsWith('readme') ? 0 : 1;
      const readmeB = b.name.toLowerCase().startsWith('readme') ? 0 : 1;
      if (readmeA !== readmeB) return readmeA - readmeB;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
}

// One tab per stack, like the other code blocks on the site. `notes` are shown inside the same tab, below the code.
export const deadLetterQueueExamples = [
  {
    label: 'Spring Boot',
    language: 'java',
    files: filesIn('springboot', 'src/main/java/com/example/dlq/'),
    notes: [
      "**Spring Boot.** `KafkaErrorConfig` builds a `DefaultErrorHandler`. It retries a failing record with `FixedBackOff`, then `DeadLetterPublishingRecoverer` parks it. `addNotRetryableExceptions` sends invalid input straight to the dead-letter topic, with no retries.",
      "`OrderConsumer` is a plain `@KafkaListener`. Any exception it throws goes to the error handler, so the listener stays free of retry code. `ReplayService` takes its snapshot with an `AdminClient`, then reads the dead-letter topic with a `ConsumerFactory` consumer and commits each record after the send succeeds.",
      "Spring writes its own header names, such as `kafka_dlt-original-topic`. The other stacks use `dlq.*` names with the same meaning. Run it with JDK 21 or newer and Maven: `mvn spring-boot:run`.",
    ],
  },
  {
    label: 'Spring WebFlux',
    language: 'java',
    files: filesIn('springboot-webflux', 'src/main/java/com/example/dlq/'),
    notes: [
      "**Spring WebFlux with Reactor Kafka.** The retry is part of the reactive chain: `Retry.fixedDelay` retries the `Mono` from `OrderProjector.apply`, and `filter` keeps invalid input out of the retries. `onRetryExhaustedThrow` passes the original error on, so `DeadLetterQueue.park` receives the real cause.",
      "`KafkaPublisher` checks each `SenderResult`. Reactor Kafka reports a failed send in the result rather than as an error, so an unchecked send would lose a record silently. `ReplayService` uses `takeWhile` to stop at the snapshot, and it acknowledges each record only after its send completes.",
      "The receiver commits each acknowledged offset straight away, which keeps the replay progress exact. Run it with JDK 21 or newer and Maven: `mvn spring-boot:run`.",
    ],
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    files: filesIn('dotnet'),
    notes: [
      "**ASP.NET Core with Confluent.Kafka.** `OrderConsumer` is a `BackgroundService`. Confluent's `Consume` blocks, so the loop runs on a worker thread. Offsets are committed by hand, after each record is applied or parked.",
      "`DeadLetterWriter` keeps the raw value and adds the `dlq.*` headers. `Handle` retries a `TransientFailureException` while attempts remain, sleeping for the fixed backoff, and parks everything else at once. `ReplayService` reads the high-water mark of each partition first, so records parked during the replay wait for the next run.",
      "`KafkaPublisher` uses one idempotent producer for the whole app, with `Acks.All`. Run it with the .NET 10 SDK: `dotnet run`.",
    ],
  },
  {
    label: 'Node.js',
    language: 'javascript',
    files: filesIn('nodejs'),
    notes: [
      "**Node.js with kafkajs.** `consumer.js` handles each message inside `eachMessage`. kafkajs commits the offset when the handler resolves, so a record counts as done only after it is applied or parked. If parking itself fails, the error propagates and kafkajs redelivers the record rather than skipping it.",
      "`parkRecord` writes the key and raw value unchanged, with the `dlq.*` headers. `replay.js` reads the snapshot with `admin.fetchTopicOffsets`, sends each record to its original topic, and commits its offset with `autoCommit` turned off. `index.js` serves `POST /replay` with the built-in `node:http` module, so there are no web framework dependencies.",
      "Run it with Node.js 22 or newer: `npm install`, then `npm start`.",
    ],
  },
];

export const deadLetterQueueInfrastructure = [
  {
    label: 'Docker Compose',
    language: 'yaml',
    files: filesIn('').filter(file => file.name === 'docker-compose.yml'),
  },
];
