import type { PatternCode } from '../system-design-patterns';

export const groupCCode: Record<string, PatternCode[]> = {
  'cqrs': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `// Write side: the command enforces the rule and stores the event in the same transaction.
@Service
public class OrderCommandService {

    private final OrderRepository orders;
    private final OutboxRepository outbox;

    public OrderCommandService(OrderRepository orders, OutboxRepository outbox) {
        this.orders = orders;
        this.outbox = outbox;
    }

    @Transactional
    public Mono<Void> markPaid(String orderId) {
        return orders.findById(orderId)
            .switchIfEmpty(Mono.error(new OrderNotFoundException(orderId)))
            .map(order -> {
                order.markPaid();                      // domain rule lives in the model
                return order;
            })
            .flatMap(orders::save)
            .flatMap(order -> outbox.save(OutboxEvent.of(OrderPaid.from(order))))
            .then();
    }
}

// Read side: a projector updates the view, and queries read it directly.
@Service
public class OrderViewProjector {

    private final OrderViewRepository views;

    public OrderViewProjector(OrderViewRepository views) {
        this.views = views;
    }

    // Called by a reactive Kafka listener for each OrderPaid event.
    public Mono<Void> onOrderPaid(OrderPaid event) {
        return views.updateStatus(event.orderId(), "PAID").then();
    }

    public Flux<OrderView> recent(String status) {
        return views.findByStatusOrderByPlacedAtDesc(status).take(100);
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `// Write side: the command enforces the rule and stores the event in the same transaction.
public class MarkOrderPaidHandler(OrdersDbContext db)
{
    public async Task HandleAsync(string orderId, CancellationToken ct)
    {
        var order = await db.Orders.FindAsync(new object[] { orderId }, ct)
            ?? throw new KeyNotFoundException(orderId);
        order.MarkPaid();                           // domain rule: throws if already paid
        db.Outbox.Add(OutboxEvent.From(new OrderPaid(order.Id)));
        await db.SaveChangesAsync(ct);              // order change and event commit together
    }
}

// Read side: a projector keeps the view current from events.
public class OrderViewProjector(OrderViewDbContext views)
{
    public Task OnOrderPaidAsync(OrderPaid e, CancellationToken ct) =>
        views.OrderViews.Where(v => v.OrderId == e.OrderId)
             .ExecuteUpdateAsync(s => s.SetProperty(v => v.Status, "PAID"), ct);
}

// Query side: endpoints read the view, never the write model.
app.MapGet("/support/orders", (string status, OrderViewDbContext views) =>
    views.OrderViews
         .Where(v => v.Status == status)
         .OrderByDescending(v => v.PlacedAt)
         .Take(100)
         .ToListAsync());`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = Fastify();

// Command side: check the rule, change state and write the event in one transaction.
app.post('/orders/:id/pay', async (request, reply) => {
  const { id } = request.params as { id: string };
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query('SELECT status FROM orders WHERE id = $1 FOR UPDATE', [id]);
    const order = rows[0];
    if (!order || order.status === 'PAID') {
      await client.query('ROLLBACK');
      return reply.code(409).send({ error: 'order not found or already paid' });
    }
    await client.query("UPDATE orders SET status = 'PAID' WHERE id = $1", [id]);
    await client.query("INSERT INTO outbox (type, payload) VALUES ('OrderPaid', $1)", [JSON.stringify({ orderId: id })]);
    await client.query('COMMIT');
    return reply.code(202).send({ accepted: true });
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

// Read side: the projector keeps order_view current from OrderPaid events.
export async function projectOrderPaid(event: { orderId: string }) {
  await pool.query("UPDATE order_view SET status = 'PAID' WHERE order_id = $1", [event.orderId]);
}

// Query side: reads the denormalised view directly, never the write tables.
app.get('/support/orders', async (request) => {
  const { status } = request.query as { status: string };
  const { rows } = await pool.query(
    'SELECT order_id, customer_name, status, placed_at FROM order_view WHERE status = $1 ORDER BY placed_at DESC LIMIT 100',
    [status]
  );
  return rows;
});`
    }
  ],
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
  'load-shedding': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component
public class LoadSheddingWebFilter implements WebFilter {

    private static final int CAPACITY = 200;
    private static final int RESERVED_FOR_CRITICAL = 50;
    private final AtomicInteger inFlight = new AtomicInteger();

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        boolean critical = exchange.getRequest().getPath().value().startsWith("/checkout");
        int current = inFlight.incrementAndGet();

        // Non-critical requests stop 50 permits early, so checkout always has room.
        int limit = critical ? CAPACITY : CAPACITY - RESERVED_FOR_CRITICAL;
        if (current > limit) {
            inFlight.decrementAndGet();
            exchange.getResponse().setStatusCode(HttpStatus.SERVICE_UNAVAILABLE);
            exchange.getResponse().getHeaders().set(HttpHeaders.RETRY_AFTER, "5");
            return exchange.getResponse().setComplete();
        }
        // Release the permit when the response finishes, whether it succeeded or failed.
        return chain.filter(exchange).doFinally(signal -> inFlight.decrementAndGet());
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using Microsoft.AspNetCore.RateLimiting;

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status503ServiceUnavailable;
    options.OnRejected = (context, token) =>
    {
        context.HttpContext.Response.Headers["Retry-After"] = "5";
        return ValueTask.CompletedTask;
    };

    // Each class of traffic gets its own budget and no queue, so overload is refused at once.
    // Browsing has the smaller budget, so it is shed first.
    options.AddConcurrencyLimiter("browse", o => { o.PermitLimit = 150; o.QueueLimit = 0; });
    options.AddConcurrencyLimiter("checkout", o => { o.PermitLimit = 250; o.QueueLimit = 0; });
});

var app = builder.Build();
app.UseRateLimiter();

app.MapGet("/browse/{**path}", () => Results.Ok("catalog")).RequireRateLimiting("browse");
app.MapPost("/checkout", () => Results.Accepted()).RequireRateLimiting("checkout");

app.Run();`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';

const app = Fastify();
const CAPACITY = 200;
const RESERVED_FOR_CRITICAL = 50;   // kept free for checkout
let inFlight = 0;
const admitted = new WeakSet<object>();

app.addHook('onRequest', async (request, reply) => {
  const critical = request.url.startsWith('/checkout');
  const limit = critical ? CAPACITY : CAPACITY - RESERVED_FOR_CRITICAL;

  if (inFlight >= limit) {
    // Refuse before any handler, database or upstream call runs.
    reply.header('Retry-After', '5').code(503).send({ error: 'overloaded' });
    return reply;
  }
  inFlight++;
  admitted.add(request);
});

// Only admitted requests hold a permit, so shed responses must not release one.
app.addHook('onResponse', async (request) => {
  if (admitted.has(request)) {
    inFlight--;
  }
});

app.get('/browse/*', async () => ({ items: [] }));
app.post('/checkout', async () => ({ accepted: true }));

await app.listen({ port: 3000 });`
    }
  ],
  'canary-release': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@RestController
public class CheckoutCanaryController {

    private static final int CANARY_PERCENT = 5;   // set to 0 to roll back in seconds
    private final RestClient stable = RestClient.create("http://checkout-v1:8080");
    private final RestClient canary = RestClient.create("http://checkout-v2:8080");

    @PostMapping("/checkout")
    public ResponseEntity<String> checkout(@RequestBody String body,
                                           @RequestHeader(value = "X-User-Id", defaultValue = "anonymous") String userId) {
        // Hash the user, so the same user always lands on the same version.
        RestClient target = Math.floorMod(userId.hashCode(), 100) < CANARY_PERCENT ? canary : stable;

        return target.post()
            .uri("/checkout")
            .contentType(MediaType.APPLICATION_JSON)
            .body(body)
            .retrieve()
            .toEntity(String.class);
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@RestController
public class CheckoutCanaryController {

    private static final int CANARY_PERCENT = 5;   // set to 0 to roll back
    private final WebClient stable = WebClient.create("http://checkout-v1:8080");
    private final WebClient canary = WebClient.create("http://checkout-v2:8080");

    @PostMapping("/checkout")
    public Mono<ResponseEntity<String>> checkout(@RequestBody Mono<String> body,
                                                 @RequestHeader(value = "X-User-Id", defaultValue = "anonymous") String userId) {
        // The same user always gets the same version, so their experience stays consistent.
        WebClient target = bucket(userId) < CANARY_PERCENT ? canary : stable;

        return target.post()
            .uri("/checkout")
            .contentType(MediaType.APPLICATION_JSON)
            .body(body, String.class)
            .retrieve()
            .toEntity(String.class);
    }

    private int bucket(String userId) {
        return Math.floorMod(userId.hashCode(), 100);
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using System.Security.Cryptography;
using System.Text;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient("stable", c => c.BaseAddress = new Uri("http://checkout-v1:8080"));
builder.Services.AddHttpClient("canary", c => c.BaseAddress = new Uri("http://checkout-v2:8080"));

var app = builder.Build();
var canaryPercent = 5;                          // lower to 0 to roll back without a redeploy

app.MapPost("/checkout", async (HttpContext ctx, IHttpClientFactory clients) =>
{
    var userId = ctx.Request.Headers["X-User-Id"].FirstOrDefault() ?? "anonymous";
    var useCanary = StableBucket(userId) < canaryPercent;

    var client = clients.CreateClient(useCanary ? "canary" : "stable");
    var body = await new StreamReader(ctx.Request.Body).ReadToEndAsync();
    using var response = await client.PostAsync("/checkout",
        new StringContent(body, Encoding.UTF8, "application/json"));

    var payload = await response.Content.ReadAsStringAsync();
    ctx.Response.Headers["X-Served-By"] = useCanary ? "canary" : "stable";
    return Results.Content(payload, "application/json", statusCode: (int)response.StatusCode);
});

// SHA-256 gives the same bucket in every process, so each user keeps the same version.
static int StableBucket(string key)
{
    var digest = SHA256.HashData(Encoding.UTF8.GetBytes(key));
    return (int)(BitConverter.ToUInt32(digest, 0) % 100);
}

app.Run();`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';
import { createHash } from 'node:crypto';

const app = Fastify();
const targets = {
  stable: 'http://checkout-v1:8080',
  canary: 'http://checkout-v2:8080'
};
let canaryPercent = 5;                          // lower to 0 to roll back

// SHA-256 gives the same bucket in every process, so each user keeps the same version.
function bucket(key: string): number {
  return createHash('sha256').update(key).digest().readUInt32BE(0) % 100;
}

app.post('/checkout', async (request, reply) => {
  const userId = String(request.headers['x-user-id'] ?? 'anonymous');
  const version: 'stable' | 'canary' = bucket(userId) < canaryPercent ? 'canary' : 'stable';

  const upstream = await fetch(targets[version] + '/checkout', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request.body)
  });

  reply
    .code(upstream.status)
    .type(upstream.headers.get('content-type') ?? 'application/json')
    .header('x-served-by', version);
  return upstream.text();
});

await app.listen({ port: 3000 });`
    }
  ],
  'sharding': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Service
public class OrderLookupService {

    private final List<JdbcTemplate> shards;

    // Spring injects every shard DataSource bean. Order them with @Order, so the index matches the shard number.
    public OrderLookupService(List<DataSource> shardDataSources) {
        this.shards = shardDataSources.stream().map(JdbcTemplate::new).toList();
    }

    public List<Map<String, Object>> findOrder(String customerId, long orderId) {
        // Math.floorMod keeps the index non-negative even when hashCode is negative.
        JdbcTemplate shard = shards.get(Math.floorMod(customerId.hashCode(), shards.size()));
        return shard.queryForList(
            "SELECT id, status FROM orders WHERE customer_id = ? AND id = ?",
            customerId, orderId);
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Service
public class OrderLookupService {

    private final List<DatabaseClient> shards;

    // One R2DBC connection factory per shard database.
    public OrderLookupService(List<ConnectionFactory> connectionFactories) {
        this.shards = connectionFactories.stream().map(DatabaseClient::create).toList();
    }

    public Mono<Map<String, Object>> findOrder(String customerId, long orderId) {
        DatabaseClient shard = shards.get(Math.floorMod(customerId.hashCode(), shards.size()));

        // The query runs only on the shard that owns the customer, so it never fans out.
        return shard.sql("SELECT id, status FROM orders WHERE customer_id = :customerId AND id = :id")
            .bind("customerId", customerId)
            .bind("id", orderId)
            .fetch()
            .one();
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;

public sealed class ShardRouter(IReadOnlyList<IDbContextFactory<OrdersDbContext>> shards)
{
    public OrdersDbContext ShardFor(string customerId)
    {
        // SHA-256 is stable across processes, unlike string.GetHashCode, which is randomised per run.
        var digest = SHA256.HashData(Encoding.UTF8.GetBytes(customerId));
        var index = (int)(BitConverter.ToUInt32(digest, 0) % (uint)shards.Count);
        return shards[index].CreateDbContext();
    }
}

// Usage: the query goes to the one shard that holds this customer's orders.
public async Task<Order?> FindOrderAsync(ShardRouter router, string customerId, long orderId, CancellationToken ct)
{
    await using var db = router.ShardFor(customerId);
    return await db.Orders.FirstOrDefaultAsync(
        o => o.CustomerId == customerId && o.Id == orderId, ct);
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import { createHash } from 'node:crypto';
import { Pool } from 'pg';

// One pool per shard database. The list order defines the shard number, so keep it stable.
const shards = [
  new Pool({ connectionString: process.env.SHARD_0_URL }),
  new Pool({ connectionString: process.env.SHARD_1_URL })
];

// SHA-256 gives the same answer in every process, unlike a per-run seeded hash.
function shardFor(customerId: string): Pool {
  const digest = createHash('sha256').update(customerId).digest();
  return shards[digest.readUInt32BE(0) % shards.length];
}

export async function findOrder(customerId: string, orderId: number) {
  const { rows } = await shardFor(customerId).query(
    'SELECT id, status FROM orders WHERE customer_id = $1 AND id = $2',
    [customerId, orderId]
  );
  return rows[0] ?? null;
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
