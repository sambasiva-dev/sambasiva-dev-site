// Source files for the event-driven payloads examples in examples/event-driven-payloads.
// Read at build time, so the blog always shows the code that is in the repository.

const sources = import.meta.glob(
  '/examples/event-driven-payloads/**/*.{java,xml,yml,yaml,cs,csproj,json,js,md,sh,properties}',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ROOT = '/examples/event-driven-payloads/';

const languageByExtension: Record<string, string> = {
  java: 'java', xml: 'xml', csproj: 'xml', yml: 'yaml', yaml: 'yaml', cs: 'csharp',
  json: 'json', js: 'javascript', md: 'markdown', sh: 'bash', properties: 'properties',
};

export interface ExampleFile {
  name: string;
  code: string;
  lang: string;
}

// Files under one folder, README first, then by path. `strip` removes a leading folder from the shown name.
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
    .sort((a, b) => {
      const readmeA = a.name.toLowerCase().startsWith('readme') ? 0 : 1;
      const readmeB = b.name.toLowerCase().startsWith('readme') ? 0 : 1;
      if (readmeA !== readmeB) return readmeA - readmeB;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
}

// One tab per language, like the other code blocks on the site.
// `notes` are shown inside the same tab, below the code (same format as the outbox post).
export const eventPayloadExamples = [
  {
    label: 'Java (Spring Boot)',
    language: 'java',
    files: filesIn('springboot-webflux', 'src/main/java/com/example/payloads/'),
    notes: [
      "**Spring Boot WebFlux.** `PublishController` reads the body as `Mono<JsonNode>` and maps a Kafka \"record too large\" error to HTTP 413. `PublishService` stores the blob first, then sends the envelope. The producer is `reactor-kafka`, so the whole path stays non-blocking.",
      "`PayloadStore` wraps every S3 call in `Mono.defer`, so nothing runs until the pipeline subscribes. `ConsumerService` resolves the claim, verifies the checksum, processes the document, deletes the blob, and only then acknowledges the record.",
      "WebFlux buffers request bodies in memory with a default limit of 256 KB. `application.yml` raises `spring.codec.max-in-memory-size` so the 3 MB demo document is accepted. Run it with JDK 21 and Maven: `mvn spring-boot:run`.",
    ],
  },
  {
    label: 'C# (.NET)',
    language: 'csharp',
    files: filesIn('dotnet'),
    notes: [
      "**ASP.NET Core.** The `/publish` endpoint binds the body as `JsonElement`, so the document is kept exactly as sent. The producer is `Confluent.Kafka` with idempotence turned on.",
      "`ClaimStore` returns `null` for a missing blob, so the consumer can tell \"already processed\" apart from a real failure. `ConsumerService` is a `BackgroundService`. Confluent's `Consume` call blocks, so the loop runs on a worker thread.",
      "A plain `bool` query parameter is required in minimal APIs. The example uses `bool?`, so `forceInline` stays optional. Run it with the .NET 10 SDK: `dotnet run`.",
    ],
  },
  {
    label: 'JavaScript (Node.js)',
    language: 'javascript',
    files: filesIn('nodejs'),
    notes: [
      "**Node.js.** `express.json({ limit: '16mb' })` raises Express's default 100 KB body limit so the demo document can be received. `createEnvelope` computes the SHA-256 that the consumer verifies.",
      "kafkajs commits an offset when the message handler resolves, so a record is acknowledged only after it has been handled. The S3 client uses path-style addressing and the checksum setting that MinIO expects. Run it with Node.js 22 or newer: `npm install`, then `npm start`.",
    ],
  },
];

export const eventPayloadInfrastructure = [
  {
    label: 'Docker Compose',
    language: 'yaml',
    files: filesIn('').filter(file => file.name === 'docker-compose.yml'),
  },
];
