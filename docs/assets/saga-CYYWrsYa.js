import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-B6hKCiiE.js';
import { $ as $$CodeTabs } from './CodeTabs-B3-jYTFp.js';
import 'clsx';

const __vite_glob_0_0 = "using Temporalio.Activities;\nusing OrderSaga.Models;\n\nnamespace OrderSaga.Activities;\n\n// Each activity calls one service over its API. Temporal retries them, so they must be idempotent.\npublic class OrderActivities\n{\n    [Activity] public virtual Task ReserveStockAsync(Order order) { /* call inventory API */ return Task.CompletedTask; }\n    [Activity] public virtual Task ReleaseStockAsync(Order order) { /* call inventory API */ return Task.CompletedTask; }\n    [Activity] public virtual Task ChargePaymentAsync(Order order) { /* call payment API */ return Task.CompletedTask; }\n    [Activity] public virtual Task RefundPaymentAsync(Order order) { /* call payment API */ return Task.CompletedTask; }\n    [Activity] public virtual Task ScheduleShippingAsync(Order order) { /* call shipping API */ return Task.CompletedTask; }\n}\n";

const __vite_glob_0_1 = "namespace OrderSaga.Models;\n\npublic record Order(string Id, decimal Amount, string Address);\n";

const __vite_glob_0_2 = "<Project Sdk=\"Microsoft.NET.Sdk.Web\">\n\n  <PropertyGroup>\n    <TargetFramework>net8.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n  </PropertyGroup>\n\n  <ItemGroup>\n    <!-- Temporal .NET SDK: client, workflows, activities and worker. Pin the version you tested with. -->\n    <PackageReference Include=\"Temporalio\" Version=\"1.*\" />\n  </ItemGroup>\n\n</Project>\n";

const __vite_glob_0_3 = "using Temporalio.Client;\nusing OrderSaga.Models;\nusing OrderSaga.Workflows;\n\n// Checkout endpoint (ASP.NET minimal API): starts the workflow and returns immediately.\n// Address and task queue come from appsettings.json, or from environment variables such as Temporal__Address.\nvar builder = WebApplication.CreateBuilder(args);\nvar address = builder.Configuration[\"Temporal:Address\"] ?? \"localhost:7233\";\nvar taskQueue = builder.Configuration[\"Temporal:TaskQueue\"] ?? \"orders\";\n\nvar temporal = await TemporalClient.ConnectAsync(new(address));\nvar app = builder.Build();\n\napp.MapPost(\"/checkout\", async (Order order) =>\n{\n    // The workflow ID is the business key, so a duplicate checkout reuses the same saga.\n    var workflowId = $\"order-{order.Id}\";\n    await temporal.StartWorkflowAsync(\n        (OrderSagaWorkflow wf) => wf.PlaceOrderAsync(order),\n        new(id: workflowId, taskQueue: taskQueue));\n    return Results.Accepted($\"/orders/{order.Id}\", new { workflowId });\n});\n\napp.Run();\n";

const __vite_glob_0_4 = "using Microsoft.Extensions.Configuration;\nusing Temporalio.Client;\nusing Temporalio.Worker;\nusing OrderSaga.Activities;\nusing OrderSaga.Workflows;\n\nnamespace OrderSaga.Worker;\n\n// Runs the saga and its activities on the task queue from configuration.\n// Run it as a hosted service or a second process, separate from the web API.\npublic static class OrderWorker\n{\n    public static async Task RunAsync(IConfiguration config)\n    {\n        var address = config[\"Temporal:Address\"] ?? \"localhost:7233\";\n        var taskQueue = config[\"Temporal:TaskQueue\"] ?? \"orders\";\n\n        var client = await TemporalClient.ConnectAsync(new(address));\n        using var worker = new TemporalWorker(client, new TemporalWorkerOptions(taskQueue)\n            .AddWorkflow<OrderSagaWorkflow>()\n            .AddAllActivities(new OrderActivities()));\n        await worker.ExecuteAsync();\n    }\n}\n";

const __vite_glob_0_5 = "using Temporalio.Exceptions;\nusing Temporalio.Workflows;\nusing OrderSaga.Activities;\nusing OrderSaga.Models;\n\nnamespace OrderSaga.Workflows;\n\n[Workflow]\npublic class OrderSagaWorkflow\n{\n    [WorkflowRun]\n    public async Task PlaceOrderAsync(Order order)\n    {\n        var options = new ActivityOptions { StartToCloseTimeout = TimeSpan.FromSeconds(30) };\n\n        // Each successful step adds its undo. Undo runs in reverse if a later step fails.\n        var compensations = new List<Func<Task>>();\n        try\n        {\n            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ReserveStockAsync(order), options);\n            compensations.Add(() => Workflow.ExecuteActivityAsync((OrderActivities a) => a.ReleaseStockAsync(order), options));\n\n            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ChargePaymentAsync(order), options);\n            compensations.Add(() => Workflow.ExecuteActivityAsync((OrderActivities a) => a.RefundPaymentAsync(order), options));\n\n            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ScheduleShippingAsync(order), options);\n        }\n        catch (ActivityFailureException)\n        {\n            compensations.Reverse();\n            foreach (var undo in compensations) await undo();\n            throw;\n        }\n    }\n}\n";

const __vite_glob_0_6 = "{\n  \"Logging\": {\n    \"LogLevel\": {\n      \"Default\": \"Information\",\n      \"Microsoft.AspNetCore\": \"Warning\"\n    }\n  },\n  \"AllowedHosts\": \"*\",\n  \"Temporal\": {\n    \"Address\": \"localhost:7233\",\n    \"TaskQueue\": \"orders\"\n  }\n}\n";

const __vite_glob_0_7 = "{\n  \"name\": \"order-saga-temporal\",\n  \"version\": \"1.0.0\",\n  \"private\": true,\n  \"description\": \"Order saga on Temporal: checkout API and saga worker\",\n  \"scripts\": {\n    \"api\": \"tsx src/checkout.ts\",\n    \"worker\": \"tsx src/worker.ts\",\n    \"build\": \"tsc\"\n  },\n  \"dependencies\": {\n    \"@temporalio/client\": \"^1.11.0\",\n    \"@temporalio/worker\": \"^1.11.0\",\n    \"@temporalio/workflow\": \"^1.11.0\",\n    \"express\": \"^4.21.0\"\n  },\n  \"devDependencies\": {\n    \"@types/express\": \"^4.17.21\",\n    \"@types/node\": \"^20.14.0\",\n    \"tsx\": \"^4.19.0\",\n    \"typescript\": \"^5.5.0\"\n  },\n  \"engines\": {\n    \"node\": \">=18\"\n  }\n}\n";

const __vite_glob_0_8 = "export interface Order {\n  id: string;\n  amount: number;\n  address: string;\n}\n\n// Each function calls one service API. Temporal retries them, so they must be idempotent.\nexport async function reserveStock(order: Order): Promise<void> { /* call inventory API */ }\nexport async function releaseStock(order: Order): Promise<void> { /* call inventory API */ }\nexport async function chargePayment(order: Order): Promise<void> { /* call payment API */ }\nexport async function refundPayment(order: Order): Promise<void> { /* call payment API */ }\nexport async function scheduleShipping(order: Order): Promise<void> { /* call shipping API */ }\n";

const __vite_glob_0_9 = "import express from 'express';\nimport { Connection, Client } from '@temporalio/client';\nimport { placeOrder } from './workflows';\n\n// Checkout endpoint (Express): starts the workflow and returns immediately.\n// Settings come from the environment: TEMPORAL_ADDRESS, TEMPORAL_TASK_QUEUE and PORT.\nasync function main(): Promise<void> {\n  const connection = await Connection.connect({\n    address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',\n  });\n  const client = new Client({ connection });\n  const taskQueue = process.env.TEMPORAL_TASK_QUEUE ?? 'orders';\n\n  const app = express();\n  app.use(express.json());\n\n  app.post('/checkout', async (req, res) => {\n    const order = req.body;\n    // The workflow ID is the business key, so a duplicate checkout reuses the same saga.\n    const handle = await client.workflow.start(placeOrder, {\n      taskQueue,\n      workflowId: `order-${order.id}`,\n      args: [order],\n    });\n    res.status(202).json({ workflowId: handle.workflowId });\n  });\n\n  app.listen(Number(process.env.PORT ?? 3000));\n}\n\nmain().catch((err) => {\n  console.error(err);\n  process.exit(1);\n});\n";

const __vite_glob_0_10 = "import { NativeConnection, Worker } from '@temporalio/worker';\nimport * as activities from './activities';\n\n// Runs the saga and its activities on the task queue from the environment.\n// TEMPORAL_ADDRESS defaults to localhost:7233. Start with: npm run worker\nasync function run(): Promise<void> {\n  const connection = await NativeConnection.connect({\n    address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',\n  });\n  const worker = await Worker.create({\n    connection,\n    workflowsPath: require.resolve('./workflows'),\n    activities,\n    taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? 'orders',\n  });\n  await worker.run();\n}\n\nrun().catch((err) => {\n  console.error(err);\n  process.exit(1);\n});\n";

const __vite_glob_0_11 = "import { proxyActivities, CancellationScope } from '@temporalio/workflow';\nimport type * as activities from './activities';\nimport type { Order } from './activities';\n\nconst act = proxyActivities<typeof activities>({\n  startToCloseTimeout: '30 seconds',\n  retry: { maximumAttempts: 5 },\n});\n\nexport async function placeOrder(order: Order): Promise<void> {\n  // Each successful step adds its undo. Undo runs in reverse if a later step fails.\n  const compensations: Array<() => Promise<void>> = [];\n  try {\n    await act.reserveStock(order);\n    compensations.unshift(() => act.releaseStock(order));\n\n    await act.chargePayment(order);\n    compensations.unshift(() => act.refundPayment(order));\n\n    await act.scheduleShipping(order);\n  } catch (err) {\n    // Run compensations even if the workflow is cancelled.\n    await CancellationScope.nonCancellable(async () => {\n      for (const undo of compensations) await undo();\n    });\n    throw err;\n  }\n}\n";

const __vite_glob_0_12 = "{\n  \"compilerOptions\": {\n    \"target\": \"ES2022\",\n    \"module\": \"commonjs\",\n    \"moduleResolution\": \"node\",\n    \"strict\": true,\n    \"esModuleInterop\": true,\n    \"skipLibCheck\": true,\n    \"rootDir\": \"src\",\n    \"outDir\": \"dist\"\n  },\n  \"include\": [\"src/**/*.ts\"]\n}\n";

const __vite_glob_0_13 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n    <modelVersion>4.0.0</modelVersion>\n\n    <parent>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-starter-parent</artifactId>\n        <version>3.3.5</version>\n        <relativePath/>\n    </parent>\n\n    <groupId>com.example</groupId>\n    <artifactId>order-saga</artifactId>\n    <version>1.0.0</version>\n\n    <properties>\n        <java.version>21</java.version>\n        <temporal.version>1.26.0</temporal.version>\n    </properties>\n\n    <dependencies>\n        <!-- REST endpoint for checkout (Spring MVC) -->\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-web</artifactId>\n        </dependency>\n\n        <!-- Temporal Java SDK: workflows, activities, client and worker -->\n        <dependency>\n            <groupId>io.temporal</groupId>\n            <artifactId>temporal-sdk</artifactId>\n            <version>${temporal.version}</version>\n        </dependency>\n\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-test</artifactId>\n            <scope>test</scope>\n        </dependency>\n    </dependencies>\n\n    <build>\n        <plugins>\n            <plugin>\n                <groupId>org.springframework.boot</groupId>\n                <artifactId>spring-boot-maven-plugin</artifactId>\n            </plugin>\n        </plugins>\n    </build>\n</project>\n";

const __vite_glob_0_14 = "package com.example.order;\n\nimport io.temporal.client.WorkflowClient;\nimport io.temporal.client.WorkflowOptions;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RequestBody;\nimport org.springframework.web.bind.annotation.RestController;\n\n// Checkout endpoint (Spring MVC): starts the workflow and returns immediately.\n@RestController\npublic class CheckoutController {\n\n    private final WorkflowClient client;\n\n    public CheckoutController(WorkflowClient client) { this.client = client; }\n\n    @PostMapping(\"/checkout\")\n    public ResponseEntity<String> checkout(@RequestBody Order order) {\n        // The workflow ID is the business key, so a duplicate checkout reuses the same saga.\n        String workflowId = \"order-\" + order.id();\n        OrderSagaWorkflow wf = client.newWorkflowStub(OrderSagaWorkflow.class,\n                WorkflowOptions.newBuilder()\n                        .setWorkflowId(workflowId)\n                        .setTaskQueue(WorkerConfig.TASK_QUEUE)\n                        .build());\n        WorkflowClient.start(wf::placeOrder, order);\n        return ResponseEntity.accepted().body(workflowId);\n    }\n}\n";

const __vite_glob_0_15 = "package com.example.order;\n\nimport java.math.BigDecimal;\n\npublic record Order(String id, BigDecimal amount, String address) {}\n";

const __vite_glob_0_16 = "package com.example.order;\n\nimport io.temporal.activity.ActivityInterface;\n\n// Each activity calls one service over its API. Temporal retries them, so they must be idempotent.\n@ActivityInterface\npublic interface OrderActivities {\n    void reserveStock(Order order);\n    void releaseStock(Order order);\n    void chargePayment(Order order);\n    void refundPayment(Order order);\n    void scheduleShipping(Order order);\n}\n";

const __vite_glob_0_17 = "package com.example.order;\n\nimport org.springframework.stereotype.Component;\n\n// Runs inside the worker. Replace the comments with calls to the real services.\n@Component\npublic class OrderActivitiesImpl implements OrderActivities {\n\n    @Override\n    public void reserveStock(Order order) { /* call inventory API */ }\n\n    @Override\n    public void releaseStock(Order order) { /* call inventory API */ }\n\n    @Override\n    public void chargePayment(Order order) { /* call payment API */ }\n\n    @Override\n    public void refundPayment(Order order) { /* call payment API */ }\n\n    @Override\n    public void scheduleShipping(Order order) { /* call shipping API */ }\n}\n";

const __vite_glob_0_18 = "package com.example.order;\n\nimport io.temporal.workflow.WorkflowInterface;\nimport io.temporal.workflow.WorkflowMethod;\n\n// Started by the checkout endpoint, one workflow per order.\n@WorkflowInterface\npublic interface OrderSagaWorkflow {\n    @WorkflowMethod\n    void placeOrder(Order order);\n}\n";

const __vite_glob_0_19 = "package com.example.order;\n\nimport io.temporal.activity.ActivityOptions;\nimport io.temporal.common.RetryOptions;\nimport io.temporal.failure.ActivityFailure;\nimport io.temporal.workflow.Workflow;\nimport java.time.Duration;\nimport java.util.ArrayList;\nimport java.util.Collections;\nimport java.util.List;\n\npublic class OrderSagaWorkflowImpl implements OrderSagaWorkflow {\n\n    private final OrderActivities activities = Workflow.newActivityStub(\n            OrderActivities.class,\n            ActivityOptions.newBuilder()\n                    .setStartToCloseTimeout(Duration.ofSeconds(30))\n                    .setRetryOptions(RetryOptions.newBuilder().setMaximumAttempts(5).build())\n                    .build());\n\n    @Override\n    public void placeOrder(Order order) {\n        // Each successful step adds its undo. Undo runs in reverse if a later step fails.\n        List<Runnable> compensations = new ArrayList<>();\n        try {\n            activities.reserveStock(order);\n            compensations.add(() -> activities.releaseStock(order));\n\n            activities.chargePayment(order);\n            compensations.add(() -> activities.refundPayment(order));\n\n            activities.scheduleShipping(order);\n        } catch (ActivityFailure failure) {\n            Collections.reverse(compensations);\n            compensations.forEach(Runnable::run);\n            throw failure;\n        }\n    }\n}\n";

const __vite_glob_0_20 = "package com.example.order;\n\nimport io.temporal.client.WorkflowClient;\nimport io.temporal.serviceclient.WorkflowServiceStubs;\nimport io.temporal.serviceclient.WorkflowServiceStubsOptions;\nimport io.temporal.worker.Worker;\nimport io.temporal.worker.WorkerFactory;\nimport org.springframework.beans.factory.annotation.Value;\nimport org.springframework.context.annotation.Bean;\nimport org.springframework.context.annotation.Configuration;\n\n// Connects to the Temporal server and starts a worker that runs the saga and its activities.\n@Configuration\npublic class WorkerConfig {\n\n    public static final String TASK_QUEUE = \"ORDERS\";\n\n    @Bean\n    public WorkflowClient workflowClient(@Value(\"${temporal.target}\") String target) {\n        WorkflowServiceStubs stubs = WorkflowServiceStubs.newServiceStubs(\n                WorkflowServiceStubsOptions.newBuilder().setTarget(target).build());\n        return WorkflowClient.newInstance(stubs);\n    }\n\n    @Bean\n    public WorkerFactory workerFactory(WorkflowClient client, OrderActivities activities) {\n        WorkerFactory factory = WorkerFactory.newInstance(client);\n        Worker worker = factory.newWorker(TASK_QUEUE);\n        worker.registerWorkflowImplementationTypes(OrderSagaWorkflowImpl.class);\n        worker.registerActivitiesImplementations(activities);\n        factory.start();\n        return factory;\n    }\n}\n";

const __vite_glob_0_21 = "server:\n  port: 8080\n\nspring:\n  application:\n    name: order-saga\n\n# Where the Temporal server listens. Override with the TEMPORAL_TARGET environment variable.\n# Local development: run `temporal server start-dev`, which listens on 127.0.0.1:7233.\ntemporal:\n  target: ${TEMPORAL_TARGET:127.0.0.1:7233}\n";

const __vite_glob_0_22 = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<project xmlns=\"http://maven.apache.org/POM/4.0.0\"\n         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n         xsi:schemaLocation=\"http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd\">\n    <modelVersion>4.0.0</modelVersion>\n\n    <parent>\n        <groupId>org.springframework.boot</groupId>\n        <artifactId>spring-boot-starter-parent</artifactId>\n        <version>3.3.5</version>\n        <relativePath/>\n    </parent>\n\n    <groupId>com.example</groupId>\n    <artifactId>order-saga-webflux</artifactId>\n    <version>1.0.0</version>\n\n    <properties>\n        <java.version>21</java.version>\n        <temporal.version>1.26.0</temporal.version>\n    </properties>\n\n    <dependencies>\n        <!-- Reactive REST endpoint for checkout (WebFlux replaces Spring MVC) -->\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-webflux</artifactId>\n        </dependency>\n\n        <!-- Temporal Java SDK: workflows, activities, client and worker -->\n        <dependency>\n            <groupId>io.temporal</groupId>\n            <artifactId>temporal-sdk</artifactId>\n            <version>${temporal.version}</version>\n        </dependency>\n\n        <dependency>\n            <groupId>org.springframework.boot</groupId>\n            <artifactId>spring-boot-starter-test</artifactId>\n            <scope>test</scope>\n        </dependency>\n    </dependencies>\n\n    <build>\n        <plugins>\n            <plugin>\n                <groupId>org.springframework.boot</groupId>\n                <artifactId>spring-boot-maven-plugin</artifactId>\n            </plugin>\n        </plugins>\n    </build>\n</project>\n";

const __vite_glob_0_23 = "package com.example.order;\n\nimport io.temporal.client.WorkflowClient;\nimport io.temporal.client.WorkflowOptions;\nimport org.springframework.http.ResponseEntity;\nimport org.springframework.web.bind.annotation.PostMapping;\nimport org.springframework.web.bind.annotation.RequestBody;\nimport org.springframework.web.bind.annotation.RestController;\nimport reactor.core.publisher.Mono;\nimport reactor.core.scheduler.Schedulers;\n\n// Checkout endpoint (WebFlux). The Temporal Java client is blocking, so the start call\n// runs on a scheduler meant for blocking work. The workflow, activities and worker are\n// the same as in the Spring Boot tab.\n@RestController\npublic class CheckoutController {\n\n    private final WorkflowClient client;\n\n    public CheckoutController(WorkflowClient client) { this.client = client; }\n\n    @PostMapping(\"/checkout\")\n    public Mono<ResponseEntity<String>> checkout(@RequestBody Order order) {\n        return Mono.fromCallable(() -> {\n                    String workflowId = \"order-\" + order.id();\n                    OrderSagaWorkflow wf = client.newWorkflowStub(OrderSagaWorkflow.class,\n                            WorkflowOptions.newBuilder()\n                                    .setWorkflowId(workflowId)\n                                    .setTaskQueue(WorkerConfig.TASK_QUEUE)\n                                    .build());\n                    WorkflowClient.start(wf::placeOrder, order);\n                    return workflowId;\n                })\n                .subscribeOn(Schedulers.boundedElastic())\n                .map(id -> ResponseEntity.accepted().body(id));\n    }\n}\n";

const sources = /* #__PURE__ */ Object.assign({"/examples/saga/temporal/dotnet/Activities/OrderActivities.cs": __vite_glob_0_0,"/examples/saga/temporal/dotnet/Models/Order.cs": __vite_glob_0_1,"/examples/saga/temporal/dotnet/OrderSaga.csproj": __vite_glob_0_2,"/examples/saga/temporal/dotnet/Program.cs": __vite_glob_0_3,"/examples/saga/temporal/dotnet/Worker/OrderWorker.cs": __vite_glob_0_4,"/examples/saga/temporal/dotnet/Workflows/OrderSagaWorkflow.cs": __vite_glob_0_5,"/examples/saga/temporal/dotnet/appsettings.json": __vite_glob_0_6,"/examples/saga/temporal/nodejs/package.json": __vite_glob_0_7,"/examples/saga/temporal/nodejs/src/activities.ts": __vite_glob_0_8,"/examples/saga/temporal/nodejs/src/checkout.ts": __vite_glob_0_9,"/examples/saga/temporal/nodejs/src/worker.ts": __vite_glob_0_10,"/examples/saga/temporal/nodejs/src/workflows.ts": __vite_glob_0_11,"/examples/saga/temporal/nodejs/tsconfig.json": __vite_glob_0_12,"/examples/saga/temporal/springboot/pom.xml": __vite_glob_0_13,"/examples/saga/temporal/springboot/src/main/java/com/example/order/CheckoutController.java": __vite_glob_0_14,"/examples/saga/temporal/springboot/src/main/java/com/example/order/Order.java": __vite_glob_0_15,"/examples/saga/temporal/springboot/src/main/java/com/example/order/OrderActivities.java": __vite_glob_0_16,"/examples/saga/temporal/springboot/src/main/java/com/example/order/OrderActivitiesImpl.java": __vite_glob_0_17,"/examples/saga/temporal/springboot/src/main/java/com/example/order/OrderSagaWorkflow.java": __vite_glob_0_18,"/examples/saga/temporal/springboot/src/main/java/com/example/order/OrderSagaWorkflowImpl.java": __vite_glob_0_19,"/examples/saga/temporal/springboot/src/main/java/com/example/order/WorkerConfig.java": __vite_glob_0_20,"/examples/saga/temporal/springboot/src/main/resources/application.yml": __vite_glob_0_21,"/examples/saga/temporal/webflux/pom.xml": __vite_glob_0_22,"/examples/saga/temporal/webflux/src/main/java/com/example/order/CheckoutController.java": __vite_glob_0_23


});
const ROOT = "/examples/saga/temporal/";
const languageByExtension = {
  java: "java",
  cs: "csharp",
  csproj: "xml",
  ts: "typescript",
  json: "json",
  xml: "xml",
  yml: "yaml",
  yaml: "yaml"
};
function filesIn(folder) {
  const prefix = `${ROOT}${folder}/`;
  return Object.entries(sources).filter(([path]) => path.startsWith(prefix)).map(([path, code]) => {
    const name = path.slice(prefix.length);
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    return { name, code, lang: languageByExtension[ext] ?? "text" };
  }).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}
const webfluxReplaces = ["pom.xml", "src/main/java/com/example/order/CheckoutController.java"];
const sagaTemporalExamples = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    files: filesIn("springboot"),
    notes: [
      "`pom.xml` declares Java 21, Spring Boot 3.3 and the Temporal Java SDK. `application.yml` sets the Temporal address, which defaults to `127.0.0.1:7233`, and `TEMPORAL_TARGET` overrides it.",
      "Run the worker and the web app in the same process, or split them as two Spring Boot applications. Start a local Temporal server with `temporal server start-dev`, then run `mvn spring-boot:run`."
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    files: [
      ...filesIn("springboot").filter((file) => !webfluxReplaces.includes(file.name)),
      ...filesIn("webflux")
    ],
    notes: [
      "Only the controller and the build file differ. The workflow, activities, worker and `application.yml` are the same as the Spring Boot tab. `pom.xml` uses `spring-boot-starter-webflux` instead of `spring-boot-starter-web`."
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    files: filesIn("dotnet"),
    notes: [
      "`OrderSaga.csproj` targets .NET 8 and references the `Temporalio` package. `appsettings.json` sets the Temporal address and task queue. Environment variables such as `Temporal__Address` override them.",
      "Run the API with `dotnet run`. Start the worker from a second process or a hosted service, with `await OrderWorker.RunAsync(builder.Configuration);`."
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    files: filesIn("nodejs"),
    notes: [
      "`package.json` lists the Temporal SDK packages and Express. `tsconfig.json` compiles to CommonJS, to match the `require.resolve` call in `worker.ts`.",
      "Set `TEMPORAL_ADDRESS` (default `localhost:7233`), `TEMPORAL_TASK_QUEUE` (default `orders`) and `PORT` (default `3000`). Then run `npm install`, `npm run worker` and `npm run api`."
    ]
  }
];

const frontmatter = {
  "title": "Saga",
  "description": "Run a business process as a chain of local transactions, and undo the finished steps with compensating actions when a later step fails.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Data Consistency", "Saga"],
  "category": ["Architecture", "Microservices", "System Design", "Data Consistency"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "frameworks-that-support-sagas",
    "text": "Frameworks that support sagas"
  }, {
    "depth": 3,
    "slug": "saga-libraries",
    "text": "Saga libraries"
  }, {
    "depth": 3,
    "slug": "workflow-engines",
    "text": "Workflow engines"
  }, {
    "depth": 2,
    "slug": "temporal-examples",
    "text": "Temporal examples"
  }];
}
function _createMdxContent(props) {
  const _components = {
    code: "code",
    h2: "h2",
    h3: "h3",
    li: "li",
    p: "p",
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
    children: [createVNode($$PatternArticle, {
      slug: "saga"
    }), "\n", createVNode(_components.h2, {
      id: "frameworks-that-support-sagas",
      children: "Frameworks that support sagas"
    }), "\n", createVNode(_components.p, {
      children: "Some frameworks provide saga support out of the box, with saved saga state and compensation handling. Others run the saga as a durable workflow, where you write the compensations yourself."
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "Recommended pick: Temporal."
      }), " It is the best default when you have many long-running sagas or several languages. Temporal stores the workflow state, so retries, timeouts and crash recovery come built in, and you write only the steps and their compensations. Its SDKs cover most mainstream languages. The trade-off is running the Temporal server, or using Temporal Cloud. For a small system in one framework, a library such as MassTransit (.NET) or Eventuate Tram Saga (Java) keeps infrastructure smaller."]
    }), "\n", createVNode(_components.h3, {
      id: "saga-libraries",
      children: "Saga libraries"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Framework"
          }), createVNode(_components.th, {
            children: "Saga support"
          }), createVNode(_components.th, {
            children: "Languages"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Eventuate Tram Saga"
          }), createVNode(_components.td, {
            children: "Orchestrated sagas with a saga definition, persisted state, and compensating commands over messaging"
          }), createVNode(_components.td, {
            children: "Java (Spring Boot)"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Axon Framework"
          }), createVNode(_components.td, {
            children: [createVNode(_components.code, {
              children: "@Saga"
            }), " classes that handle events and call compensations, with saga state stored by the framework"]
          }), createVNode(_components.td, {
            children: "Java, Kotlin"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "MassTransit"
          }), createVNode(_components.td, {
            children: "Saga state machines with persistence (EF Core, MongoDB, Redis and others)"
          }), createVNode(_components.td, {
            children: "C# / .NET (F# works too)"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "NServiceBus"
          }), createVNode(_components.td, {
            children: "Saga feature with persisted state and timeouts"
          }), createVNode(_components.td, {
            children: "C# / .NET"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Apache Camel"
          }), createVNode(_components.td, {
            children: "Saga EIP with compensation steps in routes"
          }), createVNode(_components.td, {
            children: "Java (Java DSL, XML or YAML routes)"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Seata"
          }), createVNode(_components.td, {
            children: "Saga mode using a JSON state-machine definition, plus AT and TCC modes"
          }), createVNode(_components.td, {
            children: "Java, with other languages via its server and client setup"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h3, {
      id: "workflow-engines",
      children: "Workflow engines"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Framework"
          }), createVNode(_components.th, {
            children: "Languages"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Temporal"
          }), createVNode(_components.td, {
            children: "Go, Java, TypeScript, Python, .NET (C#), and a PHP community SDK"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Camunda 8 (Zeebe)"
          }), createVNode(_components.td, {
            children: "Java, plus client SDKs for Go, JavaScript/TypeScript, C#, Python and others"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Dapr Workflow"
          }), createVNode(_components.td, {
            children: ".NET, Java, Go, Python, JavaScript/TypeScript"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Restate"
          }), createVNode(_components.td, {
            children: "TypeScript, Java/Kotlin, Go, Python"
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Netflix Conductor"
          }), createVNode(_components.td, {
            children: "Java server, with client SDKs for Python, Go, JavaScript and C#"
          })]
        })]
      })]
    }), "\n", createVNode(_components.h2, {
      id: "temporal-examples",
      children: "Temporal examples"
    }), "\n", createVNode(_components.p, {
      children: "The examples run the same order saga in four stacks: reserve stock, charge payment and schedule shipping, with compensations in reverse order if a step fails. Each checkout starts one workflow, and the Temporal worker runs the steps as activities."
    }), "\n", createVNode($$CodeTabs, {
      examples: sagaTemporalExamples,
      syncKey: "saga-temporal-stack"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Workflow code must be deterministic."
        }), " It should only call activities and read workflow state. Anything that touches the network, clock or randomness belongs in an activity."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Activities and compensations must be idempotent."
        }), " Temporal retries them, so the same refund or release can run more than once."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Keep the workflow ID tied to the business key"
        }), ", such as ", createVNode(_components.code, {
          children: "order-{id}"
        }), ". A duplicate checkout then reuses the same workflow instead of starting a second saga."]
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

const url = "src/content/blog/saga.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/saga.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/saga.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
