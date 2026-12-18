// Source files for the read-replica examples in examples/read-replicas.
// Read at build time, so the blog always shows the code that is in the repository.

const sources = import.meta.glob(
  '/examples/read-replicas/**/*.{java,xml,yml,yaml,cs,csproj,json,js,md,sh,sql,properties}',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ROOT = '/examples/read-replicas/';

const languageByExtension: Record<string, string> = {
  java: 'java', xml: 'xml', csproj: 'xml', yml: 'yaml', yaml: 'yaml', cs: 'csharp',
  json: 'json', js: 'javascript', md: 'markdown', sh: 'bash', sql: 'sql', properties: 'properties',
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
// `notes` are shown inside the same tab, below the code.
export const readReplicaExamples = [
  {
    label: 'Java (Spring Boot)',
    language: 'java',
    files: filesIn('springboot-webflux', 'src/main/java/com/example/replicas/'),
    notes: [
      "**Spring Boot WebFlux with R2DBC.** `DatabaseConfig` builds two connection pools, one per database, and wraps each in a `DatabaseClient`. `PrimaryOrderStore` and `ReplicaOrderStore` each take one client, so the class decides where a query runs.",
      "`OrderController` reads from the replica unless the request sends `X-Consistency: strong`. Every call returns a `Mono` or `Flux`, so no thread waits on the database. The auto-configuration for R2DBC is excluded in `ReadReplicasApplication`, because it expects a single connection factory.",
      "Run it with JDK 21 and Maven after `docker compose up -d --wait`: `mvn spring-boot:run`. The app listens on port 8080.",
    ],
  },
  {
    label: 'C# (.NET)',
    language: 'csharp',
    files: filesIn('dotnet'),
    notes: [
      "**ASP.NET Core minimal API with Npgsql.** `Program.cs` registers two `NpgsqlDataSource` objects under the keys `primary` and `replica`. Each store asks for its own key with `[FromKeyedServices]`, so a store cannot receive the wrong database.",
      "The replica connection string sets `default_transaction_read_only=on`, so a write sent to the replica by mistake fails at the database. `PrimaryOrderStore` and `ReplicaOrderStore` read rows through the same `OrderRow` helper, so the column order is written once.",
      "Run it with the .NET 10 SDK after `docker compose up -d --wait`: `dotnet run`. The app listens on `http://localhost:5000` by default. Set `ASPNETCORE_URLS` to change it.",
    ],
  },
  {
    label: 'JavaScript (Node.js)',
    language: 'javascript',
    files: filesIn('nodejs'),
    notes: [
      "**Node.js with Express 5 and node-postgres.** `db.js` creates two `pg.Pool` objects, `primary` and `replica`. `orders.js` imports the pool it needs, so the database is visible in each function.",
      "`pg` returns `BIGINT` and `numeric` values as strings, so `toOrder` and `replicationLagSeconds` convert them with `Number()`. Each pool has an `error` listener, so an idle connection that fails does not crash the process.",
      "Run it with Node.js 22 or newer after `docker compose up -d --wait`: `npm install`, then `npm start`. The app listens on port 3000.",
    ],
  },
];

export const readReplicaInfrastructure = [
  {
    label: 'Docker Compose',
    language: 'yaml',
    files: filesIn('').filter(file => file.name === 'docker-compose.yml'),
  },
  {
    label: 'Database setup',
    language: 'sql',
    files: filesIn('db'),
  },
];
