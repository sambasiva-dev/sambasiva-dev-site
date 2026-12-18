import type { PatternCode } from '../system-design-patterns';

export const groupCCode: Record<string, PatternCode[]> = {
  'competing-consumers': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component
public class ConfirmationEmailConsumer {

    private final KafkaReceiver<String, OrderPlaced> receiver;
    private final EmailSender emailSender;

    public ConfirmationEmailConsumer(KafkaReceiver<String, OrderPlaced> receiver, EmailSender emailSender) {
        this.receiver = receiver;
        this.emailSender = emailSender;
    }

    // Every instance runs this loop with the same group.id, so Kafka splits the partitions between them.
    @PostConstruct
    void start() {
        receiver.receive()
            .flatMap(record -> emailSender.sendConfirmation(record.value().orderId())
                    .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge())),
                3)                                  // at most 3 emails in flight per instance
            .subscribe();                           // add a retry policy before production use
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using Confluent.Kafka;

// Each instance runs one worker. All instances share the group.id, so Kafka splits the partitions.
public class ConfirmationEmailWorker(IConfiguration config, IEmailSender emails) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var consumer = new ConsumerBuilder<string, string>(new ConsumerConfig
        {
            BootstrapServers = config["Kafka:Bootstrap"],
            GroupId = "confirmation-emails",        // same group on every instance = shared work
            EnableAutoCommit = false,
            AutoOffsetReset = AutoOffsetReset.Earliest
        }).Build();

        consumer.Subscribe("orders.events");
        try
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                var result = consumer.Consume(stoppingToken);
                await emails.SendConfirmationAsync(result.Message.Key, stoppingToken);
                consumer.Commit(result);            // commit only after the email is sent
            }
        }
        catch (OperationCanceledException)
        {
            consumer.Close();                       // leave the group cleanly on shutdown
        }
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import { Kafka } from 'kafkajs';

const kafka = new Kafka({ clientId: 'confirmation-emails', brokers: ['kafka:9092'] });

// Every instance joins the same groupId, so Kafka splits the partitions between them.
const consumer = kafka.consumer({ groupId: 'confirmation-emails' });

export async function startConfirmationWorker(
  sendConfirmation: (orderId: string) => Promise<void>
) {
  await consumer.connect();
  await consumer.subscribe({ topic: 'orders.events', fromBeginning: false });

  await consumer.run({
    partitionsConsumedConcurrently: 3,          // up to 3 partitions handled in parallel per instance
    eachMessage: async ({ message }) => {
      const event = JSON.parse(message.value!.toString());
      await sendConfirmation(event.orderId);    // resolving commits the offset
    }
  });
}`
    }
  ],
  'strangler-fig': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Configuration
public class StranglerFacadeConfig {

    private final WebClient.Builder builder;

    public StranglerFacadeConfig(WebClient.Builder builder) {
        this.builder = builder;
    }

    @Bean
    RouterFunction<ServerResponse> facade() {
        WebClient invoices = builder.baseUrl("http://invoices-service:8080").build();
        WebClient legacy = builder.baseUrl("http://monolith:8080").build();

        // Slices already moved go to the new service. Everything else still goes to the monolith.
        return RouterFunctions.route()
            .route(RequestPredicates.path("/invoices/**"), req -> forward(invoices, req))
            .route(RequestPredicates.path("/**"), req -> forward(legacy, req))
            .build();
    }

    private Mono<ServerResponse> forward(WebClient target, ServerRequest req) {
        String pathAndQuery = req.uri().getRawPath()
            + (req.uri().getRawQuery() == null ? "" : "?" + req.uri().getRawQuery());

        return target.method(req.method())
            .uri(pathAndQuery)
            .exchangeToMono(resp -> ServerResponse.status(resp.statusCode())
                .headers(h -> h.putAll(resp.headers().asHttpHeaders()))
                .body(resp.bodyToMono(byte[].class), byte[].class));
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using Yarp.ReverseProxy.Configuration;

var builder = WebApplication.CreateBuilder(args);

// The facade routes by path. Moving a slice means adding one route, and rolling it back means removing it.
builder.Services.AddReverseProxy().LoadFromMemory(
    routes:
    [
        new RouteConfig
        {
            RouteId = "invoices",
            ClusterId = "invoices",
            Match = new RouteMatch { Path = "/invoices/{**rest}" }
        },
        new RouteConfig
        {
            RouteId = "legacy",
            ClusterId = "monolith",
            Match = new RouteMatch { Path = "/{**catch-all}" }   // everything not yet migrated
        }
    ],
    clusters:
    [
        new ClusterConfig
        {
            ClusterId = "invoices",
            Destinations = new Dictionary<string, DestinationConfig>
            {
                ["new"] = new() { Address = "http://invoices-service:8080/" }
            }
        },
        new ClusterConfig
        {
            ClusterId = "monolith",
            Destinations = new Dictionary<string, DestinationConfig>
            {
                ["legacy"] = new() { Address = "http://monolith:8080/" }
            }
        }
    ]);

var app = builder.Build();
app.MapReverseProxy();
app.Run();`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';
import proxy from '@fastify/http-proxy';

const app = Fastify();

// Slices already moved: their paths go to the new service.
await app.register(proxy, {
  upstream: 'http://invoices-service:8080',
  prefix: '/invoices',
  rewritePrefix: '/invoices'
});

// Everything else still goes to the legacy monolith. Static routes win over this catch-all.
await app.register(proxy, {
  upstream: 'http://monolith:8080',
  prefix: '/'
});

await app.listen({ port: 3000 });`
    }
  ]
};
