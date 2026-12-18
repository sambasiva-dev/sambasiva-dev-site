// Source files for the Temporal saga examples in examples/saga/temporal.
// Read at build time, so the blog always shows the code that is in the repository.

const sources = import.meta.glob(
  '/examples/saga/temporal/**/*.{java,cs,csproj,ts,json,xml,yml,yaml}',
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const ROOT = '/examples/saga/temporal/';

const languageByExtension: Record<string, string> = {
  java: 'java', cs: 'csharp', csproj: 'xml', ts: 'typescript',
  json: 'json', xml: 'xml', yml: 'yaml', yaml: 'yaml',
};

export interface ExampleFile {
  name: string;
  code: string;
  lang: string;
}

// Every file in one folder, sorted by name.
function filesIn(folder: string): ExampleFile[] {
  const prefix = `${ROOT}${folder}/`;
  return Object.entries(sources)
    .filter(([path]) => path.startsWith(prefix))
    .map(([path, code]) => {
      const name = path.slice(prefix.length);
      const ext = name.split('.').pop()?.toLowerCase() ?? '';
      return { name, code, lang: languageByExtension[ext] ?? 'text' };
    })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

// Files the WebFlux tab replaces with its own version from the webflux folder.
const webfluxReplaces = ['pom.xml', 'src/main/java/com/example/order/CheckoutController.java'];

// One tab per stack. The WebFlux tab reuses the workflow, activities, worker and configuration
// from the Spring Boot tab and replaces only the controller and the Maven build file.
export const sagaTemporalExamples = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    files: filesIn('springboot'),
    notes: [
      '`pom.xml` declares Java 21, Spring Boot 3.3 and the Temporal Java SDK. `application.yml` sets the Temporal address, which defaults to `127.0.0.1:7233`, and `TEMPORAL_TARGET` overrides it.',
      'Run the worker and the web app in the same process, or split them as two Spring Boot applications. Start a local Temporal server with `temporal server start-dev`, then run `mvn spring-boot:run`.',
    ],
  },
  {
    label: 'Spring WebFlux (Java)',
    language: 'java',
    files: [
      ...filesIn('springboot').filter(file => !webfluxReplaces.includes(file.name)),
      ...filesIn('webflux'),
    ],
    notes: [
      'Only the controller and the build file differ. The workflow, activities, worker and `application.yml` are the same as the Spring Boot tab. `pom.xml` uses `spring-boot-starter-webflux` instead of `spring-boot-starter-web`.',
    ],
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    files: filesIn('dotnet'),
    notes: [
      '`OrderSaga.csproj` targets .NET 8 and references the `Temporalio` package. `appsettings.json` sets the Temporal address and task queue. Environment variables such as `Temporal__Address` override them.',
      'Run the API with `dotnet run`. Start the worker from a second process or a hosted service, with `await OrderWorker.RunAsync(builder.Configuration);`.',
    ],
  },
  {
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    files: filesIn('nodejs'),
    notes: [
      '`package.json` lists the Temporal SDK packages and Express. `tsconfig.json` compiles to CommonJS, to match the `require.resolve` call in `worker.ts`.',
      'Set `TEMPORAL_ADDRESS` (default `localhost:7233`), `TEMPORAL_TASK_QUEUE` (default `orders`) and `PORT` (default `3000`). Then run `npm install`, `npm run worker` and `npm run api`.',
    ],
  },
];
