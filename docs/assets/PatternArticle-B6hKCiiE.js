import { c as createComponent, r as renderComponent, a as renderTemplate, m as maybeRenderHead, u as unescapeHTML, F as Fragment, d as createAstro, b as addAttribute } from './astro/server-BgoR1PYK.js';
import 'piccolore';
import { $ as $$CodeTabs } from './CodeTabs-B3-jYTFp.js';
import { $ as $$PatternScene } from './PatternScene-CqIsFGle.js';
/* empty css                                                                          */
/* empty css                                                                            */
/* empty css                                                                    */
/* empty css                                                                               */
/* empty css                                                                */
/* empty css                                                                              */
/* empty css                                                                      */
/* empty css                                                                       */
import { $ as $$DeadLetterQueueScene } from './DeadLetterQueueScene-rqHD8RaF.js';
/* empty css                                                                      */
/* empty css                                                                              */
/* empty css                                                                              */
/* empty css                                                                */
/* empty css                                                                              */
/* empty css                                                                        */
/* empty css                                                                         */
/* empty css                                                                    */
/* empty css                                                                        */
/* empty css                                                                            */
/* empty css                                                                              */
/* empty css                                                                          */
/* empty css                                                                         */
import { $ as $$ReadReplicasScene } from './ReadReplicasScene-BGEG5_Gx.js';
/* empty css                                                                      */
/* empty css                                                                          */
/* empty css                                                                        */
/* empty css                                                                              */
/* empty css                                                                          */
/* empty css                                                                          */
/* empty css                                                                             */
/* empty css                                                                        */
/* empty css                                                                      */
/* empty css                                                                     */
/* empty css                                                                     */

const groupACode = {
  "circuit-breaker": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Service
public class PaymentClient {

    private final WebClient webClient;
    private final CircuitBreaker circuitBreaker;

    public PaymentClient(WebClient.Builder builder, CircuitBreakerRegistry registry) {
        this.webClient = builder.baseUrl("http://payments").build();
        this.circuitBreaker = registry.circuitBreaker("payment");
    }

    public Mono<PaymentResponse> charge(PaymentRequest request) {
        return webClient.post()
                .uri("/payments")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(PaymentResponse.class)
                // Open circuit or failed call: fail fast and return a fallback.
                .transform(CircuitBreakerOperator.of(circuitBreaker))
                .onErrorResume(ex -> Mono.just(PaymentResponse.pending(request.orderId())));
    }
}`, `# file: application.yml
resilience4j:
  circuitbreaker:
    instances:
      payment:                                   # matches registry.circuitBreaker("payment")
        slidingWindowSize: 20                    # judge the last 20 calls
        failureRateThreshold: 50                 # open when 50% of them fail
        waitDurationInOpenState: 30s             # stay open 30 seconds before trying again
        permittedNumberOfCallsInHalfOpenState: 3 # allow 3 trial calls when half-open`],
      notes: [
        '**How it works here:** `registry.circuitBreaker("payment")` gets the breaker configured in application.yml. `CircuitBreakerOperator` attaches it to the reactive `Mono`, so each charge is recorded as a success or failure.',
        "**Closed:** the request goes to the payment service. Results are recorded in the last 20 calls.",
        "**Open:** when 50% of those calls fail, the breaker opens. For 30 seconds, the operator fails the `Mono` at once with `CallNotPermittedException`, and no HTTP request is sent.",
        "**Fallback:** `onErrorResume` turns that error, or any failed call, into `PaymentResponse.pending(...)`. The caller gets a normal response instead of an error.",
        "**Half-open:** after 30 seconds, 3 trial calls are let through. If at least half fail, the breaker opens again; otherwise it closes."
      ]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `using Polly;
using Polly.CircuitBreaker;

public sealed class PaymentClient
{
    // Registered with AddHttpClient, so HttpClient comes from IHttpClientFactory.
    private readonly HttpClient _http;
    private readonly ResiliencePipeline<HttpResponseMessage> _pipeline;

    public PaymentClient(HttpClient http)
    {
        _http = http;
        _pipeline = new ResiliencePipelineBuilder<HttpResponseMessage>()
            .AddCircuitBreaker(new CircuitBreakerStrategyOptions<HttpResponseMessage>
            {
                FailureRatio = 0.5,
                SamplingDuration = TimeSpan.FromSeconds(30),
                MinimumThroughput = 20,
                BreakDuration = TimeSpan.FromSeconds(30),
                ShouldHandle = new PredicateBuilder<HttpResponseMessage>()
                    .Handle<HttpRequestException>()
                    .Handle<TaskCanceledException>()
                    .HandleResult(r => (int)r.StatusCode >= 500)
            })
            .Build();
    }

    public async Task<PaymentResponse> ChargeAsync(PaymentRequest request, CancellationToken ct)
    {
        try
        {
            var response = await _pipeline.ExecuteAsync(
                async token => await _http.PostAsJsonAsync("/payments", request, token), ct);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<PaymentResponse>(ct);
        }
        catch (Exception ex) when (ex is BrokenCircuitException || ex is HttpRequestException)
        {
            // Circuit open or the call failed: return a fallback instead of an error.
            return PaymentResponse.Pending(request.OrderId);
        }
    }
}`,
      notes: [
        "**How it works here:** `AddCircuitBreaker` builds the breaker inside a Polly resilience pipeline. Every `_pipeline.ExecuteAsync` call goes through it, so there is no separate config file. The values are set in code.",
        "**Closed:** calls go to `/payments`. Polly counts results over a 30-second sampling window (`SamplingDuration`).",
        "**Open:** the breaker opens when 50% of calls fail (`FailureRatio = 0.5`), but only after at least 20 calls (`MinimumThroughput = 20`), so a few early errors cannot trip it. While open, `ExecuteAsync` throws `BrokenCircuitException` without calling the payment service.",
        "**What counts as a failure:** `ShouldHandle` counts network errors, timeouts and HTTP 5xx responses. A 4xx response is not counted, because the payment service is working; the request itself was wrong.",
        "**Half-open:** after `BreakDuration` (30 seconds), a trial call is let through. Success closes the breaker. Failure opens it again for another 30 seconds.",
        "**Fallback:** the `catch` returns `PaymentResponse.Pending` when the breaker is open or the call fails, so checkout continues."
      ]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import CircuitBreaker from 'opossum';

async function chargePayment(request: PaymentRequest): Promise<PaymentResponse> {
  const response = await fetch('http://payments/payments', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request)
  });
  if (!response.ok) throw new Error('payment failed: HTTP ' + response.status);
  return (await response.json()) as PaymentResponse;
}

const breaker = new CircuitBreaker(chargePayment, {
  timeout: 3000,                // a call slower than 3 s counts as a failure
  errorThresholdPercentage: 50, // open when half the recent calls fail
  volumeThreshold: 20,          // ignore the window until 20 calls have run
  resetTimeout: 30000           // half-open trial after 30 s
});

// Runs when the breaker is open or the call fails.
breaker.fallback((request: PaymentRequest) => ({ status: 'pending', orderId: request.orderId }));

export function charge(request: PaymentRequest) {
  return breaker.fire(request);
}`,
      notes: [
        "**How it works here:** `new CircuitBreaker(chargePayment, options)` wraps the function. Callers use `breaker.fire(request)`, never `chargePayment` directly, so every call is tracked.",
        "**Slow calls count as failures:** `timeout: 3000` fails any call that takes longer than 3 seconds. A hung payment service trips the breaker just like an error does.",
        "**Closed:** calls go through and opossum records each success or failure.",
        "**Open:** once at least 20 calls have run (`volumeThreshold`) and 50% of them failed (`errorThresholdPercentage`), the breaker opens. `fire()` then skips `chargePayment` and runs the fallback at once, returning `{ status: 'pending' }`.",
        "**Half-open:** after `resetTimeout` (30 seconds), one trial call is let through. If it succeeds, the breaker closes. If it fails, the breaker opens again."
      ]
    }
  ],
  "transactional-outbox": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OutboxRepository outboxRepository;
    private final TransactionalOperator transactionalOperator;
    private final ObjectMapper objectMapper;

    public OrderService(OrderRepository orderRepository,
                        OutboxRepository outboxRepository,
                        TransactionalOperator transactionalOperator,
                        ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.outboxRepository = outboxRepository;
        this.transactionalOperator = transactionalOperator;
        this.objectMapper = objectMapper;
    }

    public Mono<Order> placeOrder(OrderRequest request) {
        return orderRepository.save(Order.from(request))
                .flatMap(order -> Mono.fromCallable(() -> objectMapper.writeValueAsString(OrderPlaced.from(order)))
                        .flatMap(payload -> outboxRepository.save(
                                new OutboxEvent("Order", order.getId(), "OrderPlaced", payload)))
                        .thenReturn(order))
                // Both inserts commit in one R2DBC transaction, or neither does.
                // A separate relay publishes pending rows and marks them after the broker ack.
                .as(transactionalOperator::transactional);
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `public sealed class OrderService(OrdersDbContext db)
{
    public async Task<Order> PlaceOrderAsync(OrderRequest request, CancellationToken ct)
    {
        var order = Order.From(request);
        db.Orders.Add(order);
        db.OutboxEvents.Add(new OutboxEvent
        {
            AggregateType = "Order",
            AggregateId = order.Id.ToString(),
            EventType = "OrderPlaced",
            Payload = JsonSerializer.Serialize(OrderPlaced.From(order))
        });
        // One SaveChanges call runs in one transaction: both rows commit, or neither does.
        await db.SaveChangesAsync(ct);
        return order;
    }
}

public sealed class OutboxRelay(IServiceScopeFactory scopes, IProducer<string, string> producer)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<OrdersDbContext>();
            var pending = await db.OutboxEvents
                .Where(e => e.PublishedAt == null)
                .OrderBy(e => e.Id)
                .Take(100)
                .ToListAsync(stoppingToken);

            foreach (var evt in pending)
            {
                // ProduceAsync completes only after the broker acknowledges the write.
                await producer.ProduceAsync("orders.events",
                    new Message<string, string> { Key = evt.AggregateId, Value = evt.Payload },
                    stoppingToken);
                evt.PublishedAt = DateTimeOffset.UtcNow;
            }
            await db.SaveChangesAsync(stoppingToken);
            await Task.Delay(TimeSpan.FromMilliseconds(500), stoppingToken);
        }
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { Pool } from 'pg';
import { Kafka } from 'kafkajs';

const pool = new Pool();                       // created once at startup
const producer = new Kafka({ clientId: 'orders', brokers: ['kafka:9092'] }).producer();

export async function placeOrder(request: OrderRequest) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO orders (customer_id, total) VALUES ($1, $2) RETURNING id',
      [request.customerId, request.total]
    );
    const orderId = rows[0].id;
    await client.query(
      'INSERT INTO outbox (aggregate_id, event_type, payload) VALUES ($1, $2, $3)',
      [String(orderId), 'OrderPlaced', JSON.stringify({ orderId, total: request.total })]
    );
    await client.query('COMMIT');   // order and outbox row commit together
    return orderId;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// Relay: run on a timer. Marks a row only after the broker acknowledges it.
export async function publishPending(): Promise<void> {
  const { rows } = await pool.query(
    'SELECT id, aggregate_id, payload FROM outbox WHERE published_at IS NULL ORDER BY id LIMIT 100'
  );
  for (const row of rows) {
    await producer.send({
      topic: 'orders.events',
      messages: [{ key: row.aggregate_id, value: row.payload }]
    });
    await pool.query('UPDATE outbox SET published_at = now() WHERE id = $1', [row.id]);
  }
}`
    }
  ],
  "idempotent-consumer": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class PaymentRequestedHandler {

    private final R2dbcEntityTemplate template;
    private final LedgerService ledger;
    private final TransactionalOperator transactionalOperator;

    public PaymentRequestedHandler(R2dbcEntityTemplate template,
                                   LedgerService ledger,
                                   TransactionalOperator transactionalOperator) {
        this.template = template;
        this.ledger = ledger;
        this.transactionalOperator = transactionalOperator;
    }

    public Mono<Void> handle(PaymentRequested event) {
        return template.exists(
                        query(where("messageId").is(event.messageId())), ProcessedMessage.class)
                .flatMap(seen -> seen
                        ? Mono.<Void>empty()   // already applied; the broker redelivered it
                        : ledger.post(event.accountId(), event.amount())
                                // The primary key rejects a concurrent duplicate and rolls back the post.
                                .then(template.insert(new ProcessedMessage(event.messageId())))
                                .then())
                .as(transactionalOperator::transactional);
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `public sealed class PaymentRequestedHandler(LedgerDbContext db)
{
    public async Task HandleAsync(PaymentRequested message, CancellationToken ct)
    {
        if (await db.ProcessedMessages.AnyAsync(m => m.MessageId == message.MessageId, ct))
        {
            return; // already applied; the broker redelivered it
        }

        // The processed row and the ledger entry are saved in one SaveChanges call,
        // so they commit together. A concurrent duplicate fails on the primary key,
        // rolls back, and the retry finds the row above.
        db.ProcessedMessages.Add(new ProcessedMessage { MessageId = message.MessageId });
        db.LedgerEntries.Add(new LedgerEntry
        {
            AccountId = message.AccountId,
            Amount = message.Amount
        });
        await db.SaveChangesAsync(ct);
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { pool } from './db';   // a pg Pool created once at startup

export async function handlePaymentRequested(event: PaymentRequested): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Claim the message ID. A conflict means an earlier delivery already ran.
    const claimed = await client.query(
      'INSERT INTO processed_messages (message_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [event.messageId]
    );
    if (claimed.rowCount === 0) {
      await client.query('ROLLBACK');
      return; // duplicate delivery: no side effects
    }

    await client.query(
      'INSERT INTO ledger_entries (account_id, amount) VALUES ($1, $2)',
      [event.accountId, event.amount]
    );
    await client.query('COMMIT');   // ID claim and ledger post commit together
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}`
    }
  ]
};

const groupBCode = {
  "cache-aside": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Service
public class ProductCacheService {

    private static final Duration TTL = Duration.ofMinutes(10);

    private final ProductRepository repository;  // R2DBC repository
    private final ReactiveRedisTemplate<String, Product> redis;

    public ProductCacheService(ProductRepository repository,
                               ReactiveRedisTemplate<String, Product> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    public Mono<Product> getProduct(String id) {
        String key = "product:" + id;
        Mono<Product> cached = redis.opsForValue().get(key)
                .timeout(Duration.ofMillis(50))
                .onErrorResume(ex -> Mono.empty());  // a slow cache falls back to the database

        return cached.switchIfEmpty(
                repository.findById(id)
                        .flatMap(p -> redis.opsForValue().set(key, p, TTL).thenReturn(p)));
    }

    public Mono<Product> updateProduct(Product product) {
        return repository.save(product)
                .flatMap(saved -> redis.delete("product:" + saved.getId()).thenReturn(saved));
    }
}`, `# file: application.yml
spring:
  data:
    redis:
      host: localhost
      port: 6379
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop                 # password comes from the environment or a secrets store
# The 10-minute TTL is set in code (Duration.ofMinutes(10)), not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-catalog-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-catalog-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductRepository (R2DBC, non-blocking SQL) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- ReactiveRedisTemplate -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: [`public class ProductService(AppDbContext db, IConnectionMultiplexer redis)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    private readonly IDatabase _cache = redis.GetDatabase();

    public async Task<Product?> GetProductAsync(string id)
    {
        string key = "product:" + id;
        RedisValue cached = await _cache.StringGetAsync(key);
        if (cached.HasValue)
            return JsonSerializer.Deserialize<Product>(cached.ToString());

        Product? product = await db.Products.FindAsync(id);
        if (product is not null)
            await _cache.StringSetAsync(key, JsonSerializer.Serialize(product), Ttl);
        return product;
    }

    public async Task<Product> UpdateProductAsync(Product product)
    {
        db.Products.Update(product);
        await db.SaveChangesAsync();
        await _cache.KeyDeleteAsync("product:" + product.Id);  // the next read reloads it
        return product;
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />

    <!-- IConnectionMultiplexer from StackExchange.Redis -->
    <PackageReference Include="StackExchange.Redis" Version="2.8.16" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets",
    "Redis": "localhost:6379"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ["**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`."]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: [`import Redis from 'ioredis';
import { Pool } from 'pg';

interface Product { id: string; name: string; price: number; }

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TTL_SECONDS = 600;

export async function getProduct(id: string): Promise<Product | null> {
  const key = 'product:' + id;
  const cached = await redis.get(key);
  if (cached !== null) {
    return JSON.parse(cached) as Product;  // hit
  }

  // Miss: load from the database, then store with a TTL.
  const { rows } = await db.query('SELECT id, name, price FROM products WHERE id = $1', [id]);
  const product: Product | null = rows[0] ?? null;
  if (product !== null) {
    await redis.set(key, JSON.stringify(product), 'EX', TTL_SECONDS);
  }
  return product;
}

export async function updateProduct(product: Product): Promise<void> {
  await db.query('UPDATE products SET name = $2, price = $3 WHERE id = $1',
    [product.id, product.name, product.price]);
  await redis.del('product:' + product.id);  // the next read reloads the new value
}`, `// file: package.json
{
  "name": "product-cache",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-cache.js"
  },
  "dependencies": {
    "ioredis": "^5.4.1",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`, `# file: .env
REDIS_URL=redis://localhost:6379
DATABASE_URL=postgres://shop:change-me@localhost:5432/shop`],
      notes: ["**Do not commit:** `.env` holds local connection strings. Keep it out of source control."]
    }
  ],
  "rate-limiter": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Component
public class ApiKeyRateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        if (!request.getRequestURI().startsWith("/search")) {
            chain.doFilter(request, response);
            return;
        }

        String apiKey = Objects.toString(request.getHeader("X-Api-Key"), "anonymous");
        Bucket bucket = buckets.computeIfAbsent(apiKey, key -> newBucket());

        if (bucket.tryConsume(1)) {
            chain.doFilter(request, response);
        } else {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "1");
        }
    }

    private Bucket newBucket() {
        return Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(20).refillGreedy(10, Duration.ofSeconds(1)).build())
                .build();
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@RestController
@RequestMapping("/search")
public class SearchController {

    private final SearchClient search;  // reactive client for the search backend
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    public SearchController(SearchClient search) {
        this.search = search;
    }

    @GetMapping
    public Mono<ResponseEntity<SearchResults>> search(@RequestHeader("X-Api-Key") String apiKey,
                                                      @RequestParam String query) {
        Bucket bucket = buckets.computeIfAbsent(apiKey, key -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(20).refillGreedy(10, Duration.ofSeconds(1)).build())
                .build());

        // Take a token without blocking the event loop, then call the backend only if allowed.
        return Mono.fromFuture(bucket.asAsync().tryConsume(1))
                .flatMap(allowed -> allowed
                        ? search.find(query).map(results -> ResponseEntity.ok(results))
                        : Mono.just(ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                                .header("Retry-After", "1")
                                .<SearchResults>build()));
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = (context, token) =>
    {
        context.HttpContext.Response.Headers["Retry-After"] = "1";
        return ValueTask.CompletedTask;
    };

    // One token bucket per API key: 20 tokens of burst, refilled at 10 per second.
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
        RateLimitPartition.GetTokenBucketLimiter(
            partitionKey: http.Request.Headers["X-Api-Key"].ToString(),
            factory: _ => new TokenBucketRateLimiterOptions
            {
                TokenLimit = 20,
                TokensPerPeriod = 10,
                ReplenishmentPeriod = TimeSpan.FromSeconds(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});

var app = builder.Build();
app.UseRateLimiter();

app.MapGet("/search", (string query, SearchService search) => search.FindAsync(query));

app.Run();`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import Fastify, { FastifyReply, FastifyRequest } from 'fastify';

const CAPACITY = 20;
const REFILL_PER_SECOND = 10;

interface Bucket { tokens: number; updatedAt: number; }
const buckets = new Map<string, Bucket>();  // grows per client: evict idle keys in production

function tryConsume(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { tokens: CAPACITY, updatedAt: now };
  const refilled = ((now - bucket.updatedAt) / 1000) * REFILL_PER_SECOND;
  bucket.tokens = Math.min(CAPACITY, bucket.tokens + refilled);
  bucket.updatedAt = now;
  buckets.set(key, bucket);

  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

async function rateLimit(request: FastifyRequest, reply: FastifyReply) {
  const apiKey = String(request.headers['x-api-key'] ?? request.ip);
  if (!tryConsume(apiKey)) {
    reply.header('Retry-After', '1');
    return reply.code(429).send({ error: 'Too Many Requests' });
  }
}

const app = Fastify();

app.get('/search', { preHandler: rateLimit }, async (request) => {
  const { q } = request.query as { q: string };
  return { query: q, results: [] };  // call the search backend here
});

await app.listen({ port: 3000 });`
    }
  ],
  "database-per-service": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class InvoiceService {

    private final WebClient ordersClient;      // HTTP client for orders-service
    private final InvoiceRepository invoices;  // R2DBC repository on billing's own database

    public InvoiceService(WebClient.Builder builder, InvoiceRepository invoices) {
        this.ordersClient = builder.baseUrl("http://orders-service").build();
        this.invoices = invoices;
    }

    // Billing never reads the orders database. It asks the owner's API, then writes its own table.
    public Mono<Invoice> createInvoice(String orderId) {
        return ordersClient.get()
                .uri("/api/orders/{id}/summary", orderId)
                .retrieve()
                .bodyToMono(OrderSummary.class)
                .timeout(Duration.ofSeconds(2))
                .map(Invoice::from)
                .flatMap(invoices::save);
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `// Program.cs: billing registers its own context and a client for the orders API.
builder.Services.AddDbContext<BillingDbContext>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Billing")));
builder.Services.AddHttpClient("orders", c => c.BaseAddress = new Uri("http://orders-service"));

public class BillingDbContext(DbContextOptions<BillingDbContext> options) : DbContext(options)
{
    public DbSet<Invoice> Invoices => Set<Invoice>();
}

public class InvoiceService(BillingDbContext db, IHttpClientFactory factory)
{
    public async Task<Invoice> CreateInvoiceAsync(string orderId, CancellationToken ct)
    {
        // The owner's API, never its tables.
        HttpClient orders = factory.CreateClient("orders");
        OrderSummary order = await orders.GetFromJsonAsync<OrderSummary>(
            "/api/orders/" + orderId + "/summary", ct)
            ?? throw new InvalidOperationException("Unknown order " + orderId);

        var invoice = Invoice.From(order);
        db.Invoices.Add(invoice);  // billing's own table
        await db.SaveChangesAsync(ct);
        return invoice;
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { Pool } from 'pg';

// Billing owns this database. It never connects to the orders database.
const billingDb = new Pool({ connectionString: process.env.BILLING_DATABASE_URL });
const ORDERS_API = process.env.ORDERS_API_URL || 'http://orders-service';

interface OrderSummary { id: string; customerId: string; totalCents: number; }

export async function createInvoice(orderId: string) {
  // Ask the owner's API for the order summary.
  const res = await fetch(ORDERS_API + '/api/orders/' + encodeURIComponent(orderId) + '/summary', {
    signal: AbortSignal.timeout(2000)
  });
  if (!res.ok) throw new Error('orders-service returned ' + res.status);
  const order = (await res.json()) as OrderSummary;

  // Write to billing's own table.
  const { rows } = await billingDb.query(
    'INSERT INTO invoices (order_id, customer_id, amount_cents) VALUES ($1, $2, $3) RETURNING id, order_id, amount_cents',
    [order.id, order.customerId, order.totalCents]
  );
  return rows[0];
}`
    }
  ]
};

const groupCCode = {
  "competing-consumers": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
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
      label: ".NET (C#)",
      language: "csharp",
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
      label: "Node.js (TypeScript)",
      language: "typescript",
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
  "strangler-fig": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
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
      label: ".NET (C#)",
      language: "csharp",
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
      label: "Node.js (TypeScript)",
      language: "typescript",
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

const groupDCode = {
  "service-discovery": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `// Enable scheduling with @EnableScheduling on the application class.
@Service
public class OrderLocator {

    private final DiscoveryClient discovery;
    private final AtomicInteger cursor = new AtomicInteger();
    private volatile List<URI> instances = List.of();

    public OrderLocator(DiscoveryClient discovery) {
        this.discovery = discovery;
    }

    // Refresh the live list every 10 seconds. Keep the last good list if the registry fails.
    @Scheduled(fixedDelayString = "PT10S")
    public void refresh() {
        try {
            List<URI> latest = discovery.getInstances("orders").stream()
                    .map(ServiceInstance::getUri)
                    .toList();
            if (!latest.isEmpty()) {
                instances = latest;
            }
        } catch (RuntimeException ex) {
            // Registry unreachable: callers keep using the cached addresses.
        }
    }

    // Round-robin over the cached list. Requests never wait on the registry.
    public URI next() {
        List<URI> current = instances;
        if (current.isEmpty()) {
            throw new IllegalStateException("no orders instances");
        }
        return current.get(Math.floorMod(cursor.getAndIncrement(), current.size()));
    }

    public Order fetchOrder(long id) {
        return RestClient.create()
                .get()
                .uri(next() + "/orders/" + id)
                .retrieve()
                .body(Order.class);
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class OrderEndpoints {

    private final WebClient webClient;
    private final Mono<List<URI>> instances;

    public OrderEndpoints(ReactiveDiscoveryClient discovery, WebClient.Builder builder) {
        this.webClient = builder.build();
        // Cache the lookup for 10 seconds, so a registry blip does not stop every call.
        this.instances = discovery.getInstances("orders")
                .map(ServiceInstance::getUri)
                .collectList()
                .cache(Duration.ofSeconds(10));
    }

    public Mono<Order> fetchOrder(long id) {
        return instances
                .filter(uris -> !uris.isEmpty())
                .map(uris -> uris.get(ThreadLocalRandom.current().nextInt(uris.size())))
                .switchIfEmpty(Mono.error(new IllegalStateException("no orders instances")))
                .flatMap(base -> webClient.get()
                        .uri(base + "/orders/{id}", id)
                        .retrieve()
                        .bodyToMono(Order.class))
                .timeout(Duration.ofMillis(800));
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `var builder = WebApplication.CreateBuilder(args);

builder.Services.AddServiceDiscovery();
builder.Services.ConfigureHttpClientDefaults(http =>
{
    http.AddStandardResilienceHandler();
    http.AddServiceDiscovery();
});

// "orders" is a logical name. Service discovery resolves it to live endpoints.
builder.Services.AddHttpClient<OrdersClient>(client =>
{
    client.BaseAddress = new Uri("http://orders");
});

var app = builder.Build();
app.MapGet("/checkout/{id:long}", async (long id, OrdersClient orders) =>
    await orders.GetOrderAsync(id) is { } order ? Results.Ok(order) : Results.NotFound());
app.Run();

public sealed class OrdersClient(HttpClient http)
{
    public Task<Order?> GetOrderAsync(long id) =>
        http.GetFromJsonAsync<Order>("/orders/" + id);
}

public sealed record Order(long Id, string Status);`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import Fastify from 'fastify';

interface Registry {
  lookup(name: string): Promise<string[]>;
}

declare const registry: Registry; // e.g. a Consul, etcd or Eureka client

const cache = new Map<string, { urls: string[]; expires: number }>();
let cursor = 0;

// Returns one live address for the service, refreshing the list every 10 seconds.
async function pickInstance(name: string): Promise<string> {
  let entry = cache.get(name);
  if (!entry || entry.expires < Date.now()) {
    try {
      const urls = await registry.lookup(name);
      if (urls.length > 0) {
        entry = { urls, expires: Date.now() + 10000 };
        cache.set(name, entry);
      }
    } catch (err) {
      // Registry is down: keep routing to the last known addresses.
      if (!entry) throw err;
    }
  }
  if (!entry || entry.urls.length === 0) {
    throw new Error('no live instances of ' + name);
  }
  cursor = (cursor + 1) % entry.urls.length;
  return entry.urls[cursor];
}

const app = Fastify();

app.get('/checkout/:id', async (req) => {
  const { id } = req.params as { id: string };
  const base = await pickInstance('orders');
  const res = await fetch(base + '/orders/' + id, { signal: AbortSignal.timeout(800) });
  return res.json();
});

app.listen({ port: 3000 });`
    }
  ],
  "service-mesh-sidecar": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Configuration
public class OrdersClientConfig {

    // Timeouts the sidecar would otherwise enforce. mTLS comes from
    // spring.ssl.bundle.pem.orders in application.yml (client cert and CA).
    @Bean
    RestClient orders(RestClient.Builder builder) {
        ClientHttpRequestFactory factory = ClientHttpRequestFactories.get(
                ClientHttpRequestFactorySettings.DEFAULTS
                        .withConnectTimeout(Duration.ofSeconds(1))
                        .withReadTimeout(Duration.ofSeconds(2)));
        return builder.baseUrl("https://orders").requestFactory(factory).build();
    }
}

@Service
public class OrderClient {

    private final RestClient orders;

    public OrderClient(RestClient orders) {
        this.orders = orders;
    }

    // Bounded retries with Resilience4j (max-attempts: 3). Retry only on
    // HttpServerErrorException (5xx) and ResourceAccessException (connect failures).
    @Retry(name = "orders")
    public Order fetchOrder(long id) {
        return orders.get()
                .uri("/orders/{id}", id)
                .retrieve()
                .body(Order.class);
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Configuration
public class OrdersWebClientConfig {

    @Bean
    WebClient ordersWebClient(SslContext clientSslContext) {
        HttpClient http = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 1000)
                .responseTimeout(Duration.ofSeconds(2))
                .secure(spec -> spec.sslContext(clientSslContext));
        return WebClient.builder()
                .baseUrl("https://orders")
                .clientConnector(new ReactorClientHttpConnector(http))
                .build();
    }
}

@Service
public class OrderClient {

    private final WebClient orders;

    public OrderClient(WebClient ordersWebClient) {
        this.orders = ordersWebClient;
    }

    // Retry only connection failures and 5xx responses, with exponential backoff.
    public Mono<Order> fetchOrder(long id) {
        return orders.get()
                .uri("/orders/{id}", id)
                .retrieve()
                .bodyToMono(Order.class)
                .retryWhen(Retry.backoff(2, Duration.ofMillis(200))
                        .filter(ex -> ex instanceof WebClientRequestException
                                || (ex instanceof WebClientResponseException w
                                        && w.getStatusCode().is5xxServerError())));
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `builder.Services.AddHttpClient("orders", client =>
{
    client.BaseAddress = new Uri("https://orders");
    client.Timeout = Timeout.InfiniteTimeSpan; // the resilience pipeline sets the timeouts
})
.ConfigurePrimaryHttpMessageHandler(() =>
{
    // mTLS: present a client certificate issued by the internal CA.
    var handler = new SocketsHttpHandler();
    handler.SslOptions.ClientCertificates = new X509CertificateCollection
    {
        new X509Certificate2("orders-client.pfx", "change-me")
    };
    return handler;
})
.AddStandardResilienceHandler(options =>
{
    options.Retry.MaxRetryAttempts = 3;                       // bounded retries
    options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(2); // per try
    options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(8);
});

public sealed class OrdersClient(IHttpClientFactory factory)
{
    public Task<Order?> GetOrderAsync(long id) =>
        factory.CreateClient("orders").GetFromJsonAsync<Order>("/orders/" + id);
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { readFileSync } from 'node:fs';
import Fastify from 'fastify';
import { Agent, request } from 'undici';

// mTLS identity the sidecar would normally hold for this service.
const mtls = new Agent({
  connect: {
    cert: readFileSync('/etc/certs/tls.crt'),
    key: readFileSync('/etc/certs/tls.key'),
    ca: readFileSync('/etc/certs/ca.crt'),
    timeout: 1000
  }
});

// Bounded retries: only connection errors and 5xx responses are retried.
async function getOrder(id: string): Promise<unknown> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await request('https://orders/orders/' + id, {
        dispatcher: mtls,
        headersTimeout: 2000,
        bodyTimeout: 2000
      });
      if (res.statusCode < 500) return await res.body.json();
      await res.body.dump();
    } catch (err) {
      if (attempt === 3) throw err;
    }
    await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** attempt));
  }
  throw new Error('orders unavailable');
}

const app = Fastify();

app.get('/checkout/:id', async (req) => {
  const { id } = req.params as { id: string };
  return getOrder(id);
});

app.listen({ port: 3000 });`
    }
  ],
  "api-composition": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `// Composer endpoint: one request in, one view out.
@GetMapping("/order-view/{id}")
public Mono<OrderView> orderView(@PathVariable long id) {
    // Order and customer are required. Shipment is optional and may be missing.
    Mono<Order> order = orders.get(id);

    // Shipment is non-essential: after 300 ms, return the view without it.
    Mono<Shipment> shipment = shipments.forOrder(id)
            .timeout(Duration.ofMillis(300))
            .onErrorReturn(Shipment.unavailable());

    // Order and shipment subscribe together. The customer lookup needs the order, so it runs next.
    return Mono.zip(order, shipment)
            .flatMap(pair -> customers.get(pair.getT1().customerId())
                    .map(customer -> new OrderView(pair.getT1(), customer, pair.getT2())));
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `app.MapGet("/order-view/{id:long}", async (long id, OrdersClient orders,
    CustomersClient customers, ShipmentsClient shipments, CancellationToken ct) =>
{
    // Order and shipment start together. Shipment is optional, so it gets a short deadline.
    var orderTask = orders.GetOrderAsync(id, ct);
    var shipmentTask = ShipmentOrUnavailableAsync(shipments, id, ct);

    var order = await orderTask;
    // The customer lookup needs the order, so it starts after the order arrives.
    var customer = await customers.GetCustomerAsync(order.CustomerId, ct);
    var shipment = await shipmentTask;

    return Results.Ok(new OrderView(order, customer, shipment));
});

static async Task<Shipment> ShipmentOrUnavailableAsync(ShipmentsClient shipments, long id, CancellationToken ct)
{
    using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
    deadline.CancelAfter(TimeSpan.FromMilliseconds(300));
    try
    {
        return await shipments.GetShipmentAsync(id, deadline.Token);
    }
    catch (Exception) when (!ct.IsCancellationRequested)
    {
        return Shipment.Unavailable;
    }
}

public sealed record Shipment(string Status)
{
    public static readonly Shipment Unavailable = new("UNAVAILABLE");
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import Fastify from 'fastify';

const ORDERS = 'http://orders:3000';
const CUSTOMERS = 'http://customers:3000';
const SHIPPING = 'http://shipping:3000';

interface Order { id: string; customerId: string; }
interface Customer { id: string; name: string; }
interface Shipment { status: string; }

async function getJson<T>(url: string, timeoutMs = 800): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(url + ' returned ' + res.status);
  return (await res.json()) as T;
}

const app = Fastify();

app.get('/order-view/:id', async (req) => {
  const { id } = req.params as { id: string };

  // Order and shipment run in parallel. Shipment is optional, so a failure becomes null.
  const [order, shipment] = await Promise.all([
    getJson<Order>(ORDERS + '/orders/' + id),
    getJson<Shipment>(SHIPPING + '/shipments/' + id, 300).catch(() => null)
  ]);

  // The customer lookup needs the order, so it runs after the order arrives.
  const customer = await getJson<Customer>(CUSTOMERS + '/customers/' + order.customerId);
  return { order, customer, shipment };
});

app.listen({ port: 3000 });`
    }
  ],
  "event-sourcing": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Repository
public class OrderEventStore {

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public OrderEventStore(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    // Append-only. The primary key (order_id, version) rejects a writer that saw older history.
    public void append(long orderId, long expectedVersion, List<OrderEvent> events) {
        for (int i = 0; i < events.size(); i++) {
            jdbc.update("insert into order_events (order_id, version, type, payload) values (?, ?, ?, ?)",
                    orderId, expectedVersion + i + 1, events.get(i).getClass().getSimpleName(), json(events.get(i)));
        }
    }

    // Callers fold the history with Order.replay(history) and pass history.size() as expectedVersion.
    public List<OrderEvent> history(long orderId) {
        return jdbc.query("select type, payload from order_events where order_id = ? order by version",
                (rs, row) -> read(rs.getString("type"), rs.getString("payload")), orderId);
    }

    private OrderEvent read(String type, String payload) {
        try {
            return switch (type) {
                case "OrderPlaced" -> mapper.readValue(payload, OrderPlaced.class);
                case "PaymentReceived" -> mapper.readValue(payload, PaymentReceived.class);
                case "Shipped" -> mapper.readValue(payload, Shipped.class);
                default -> throw new IllegalArgumentException("unknown event " + type);
            };
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private String json(Object event) {
        try { return mapper.writeValueAsString(event); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Repository
public class OrderEventStore {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private final DatabaseClient db;

    public OrderEventStore(DatabaseClient db) {
        this.db = db;
    }

    // Append-only and in order. The primary key (order_id, version) rejects a stale writer.
    public Mono<Void> append(long orderId, long expectedVersion, List<OrderEvent> events) {
        return Flux.fromIterable(events).index()
                .concatMap(t -> db.sql("insert into order_events (order_id, version, type, payload) values (:id, :version, :type, :payload)")
                        .bind("id", orderId)
                        .bind("version", expectedVersion + t.getT1() + 1)
                        .bind("type", t.getT2().getClass().getSimpleName())
                        .bind("payload", json(t.getT2()))
                        .fetch().rowsUpdated())
                .then();
    }

    public Mono<Order> load(long orderId) {
        return db.sql("select type, payload from order_events where order_id = :id order by version")
                .bind("id", orderId)
                .map((row, meta) -> read(row.get("type", String.class), row.get("payload", String.class)))
                .all().collectList()
                .map(Order::replay);
    }

    private OrderEvent read(String type, String payload) {
        try {
            return switch (type) {
                case "OrderPlaced" -> MAPPER.readValue(payload, OrderPlaced.class);
                case "PaymentReceived" -> MAPPER.readValue(payload, PaymentReceived.class);
                default -> MAPPER.readValue(payload, Shipped.class);
            };
        } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }

    private static String json(Object event) {
        try { return MAPPER.writeValueAsString(event); }
        catch (JsonProcessingException e) { throw new IllegalStateException(e); }
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `// OrderEvent is a record hierarchy: OrderPlaced, PaymentReceived, Shipped.
// OnModelCreating: b.HasIndex(x => new { x.StreamId, x.Version }).IsUnique();
public sealed class EventStore(AppDbContext db)
{
    // Append-only. The unique index on (StreamId, Version) rejects a concurrent writer.
    public async Task AppendAsync(string streamId, int expectedVersion,
        IEnumerable<OrderEvent> events, CancellationToken ct = default)
    {
        var version = expectedVersion;
        foreach (var e in events)
        {
            db.Events.Add(new StoredEvent
            {
                StreamId = streamId,
                Version = ++version,
                Type = e.GetType().Name,
                Payload = JsonSerializer.Serialize(e, e.GetType())
            });
        }
        await db.SaveChangesAsync(ct); // DbUpdateException on a duplicate version
    }

    // Current state is a fold over the events, applied in order.
    public async Task<Order> LoadAsync(string streamId, CancellationToken ct = default)
    {
        var rows = await db.Events
            .Where(x => x.StreamId == streamId)
            .OrderBy(x => x.Version)
            .ToListAsync(ct);

        var order = new Order();
        foreach (var row in rows)
            order.Apply(Deserialize(row));
        return order;
    }

    private static OrderEvent Deserialize(StoredEvent row) => row.Type switch
    {
        "OrderPlaced" => JsonSerializer.Deserialize<OrderPlaced>(row.Payload)!,
        "PaymentReceived" => JsonSerializer.Deserialize<PaymentReceived>(row.Payload)!,
        "Shipped" => JsonSerializer.Deserialize<Shipped>(row.Payload)!,
        _ => throw new InvalidOperationException("unknown event " + row.Type)
    };
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { Pool } from 'pg';

type OrderEvent =
  | { type: 'OrderPlaced'; orderId: string; total: number }
  | { type: 'PaymentReceived'; orderId: string; amount: number }
  | { type: 'Shipped'; orderId: string };

// Current state is a fold over the events, applied in order.
function replay(events: OrderEvent[]): { status: string; total: number } {
  return events.reduce<{ status: string; total: number }>((state, e) => {
    switch (e.type) {
      case 'OrderPlaced': return { status: 'PENDING', total: e.total };
      case 'PaymentReceived': return { ...state, status: 'PAID' };
      case 'Shipped': return { ...state, status: 'SHIPPED' };
    }
  }, { status: 'NEW', total: 0 });
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Append-only in one transaction. The primary key (order_id, version) rejects a stale writer.
async function append(orderId: string, expectedVersion: number, events: OrderEvent[]): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (let i = 0; i < events.length; i++) {
      await client.query(
        'insert into order_events (order_id, version, type, payload) values ($1, $2, $3, $4)',
        [orderId, expectedVersion + i + 1, events[i].type, JSON.stringify(events[i])]
      );
    }
    await client.query('commit');
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}

async function history(orderId: string): Promise<OrderEvent[]> {
  const { rows } = await pool.query('select payload from order_events where order_id = $1 order by version', [orderId]);
  return rows.map((r) => JSON.parse(r.payload) as OrderEvent);
}`
    }
  ],
  "read-replicas": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `// Routes each connection by transaction type: read-only goes to the replica.
public class ReadWriteRoutingDataSource extends AbstractRoutingDataSource {

    @Override
    protected Object determineCurrentLookupKey() {
        return TransactionSynchronizationManager.isCurrentTransactionReadOnly() ? "replica" : "primary";
    }
}

@Configuration
public class DataSourceConfig {

    @Bean
    @ConfigurationProperties("app.datasource.primary")
    DataSource primary() {
        return DataSourceBuilder.create().build();
    }

    @Bean
    @ConfigurationProperties("app.datasource.replica")
    DataSource replica() {
        return DataSourceBuilder.create().build();
    }

    @Bean
    @Primary
    DataSource dataSource(@Qualifier("primary") DataSource primary,
                          @Qualifier("replica") DataSource replica) {
        var routing = new ReadWriteRoutingDataSource();
        routing.setTargetDataSources(Map.of("primary", primary, "replica", replica));
        routing.setDefaultTargetDataSource(primary);
        // Choose the pool when the first connection is needed, so the read-only flag is already set.
        return new LazyConnectionDataSourceProxy(routing);
    }
}

@Service
public class CatalogService {

    @Transactional(readOnly = true)
    public List<Product> search(String term) {
        return productRepository.findByNameContaining(term);
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class CatalogService {

    private final DatabaseClient primary; // writes, and reads that must be current
    private final DatabaseClient replica; // catalogue reads

    public CatalogService(@Qualifier("primaryDb") DatabaseClient primary,
                          @Qualifier("replicaDb") DatabaseClient replica) {
        this.primary = primary;
        this.replica = replica;
    }

    // A user who saved recently reads from the primary, so they never miss their own change.
    public Flux<Product> search(String term, boolean recentlyWrote) {
        DatabaseClient reader = recentlyWrote ? primary : replica;
        return reader.sql("select id, name, price from products where name ilike :term")
                .bind("term", "%" + term + "%")
                .map((row, meta) -> new Product(row.get("id", Long.class),
                        row.get("name", String.class), row.get("price", BigDecimal.class)))
                .all();
    }

    public Mono<Long> rename(long id, String name) {
        return primary.sql("update products set name = :name where id = :id")
                .bind("name", name)
                .bind("id", id)
                .fetch()
                .rowsUpdated();
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `var replicaOptions = new DbContextOptionsBuilder<CatalogDb>()
    .UseNpgsql(builder.Configuration.GetConnectionString("Replica"))
    .Options;
builder.Services.AddSingleton(replicaOptions);
builder.Services.AddDbContextFactory<CatalogDb>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Primary")));
builder.Services.AddMemoryCache();

public sealed class CatalogDb(DbContextOptions<CatalogDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}

public sealed class CatalogService(
    IDbContextFactory<CatalogDb> primary,
    DbContextOptions<CatalogDb> replicaOptions,
    IMemoryCache recentWrites)
{
    public async Task<List<Product>> SearchAsync(string term, string userId, CancellationToken ct)
    {
        // Users who saved in the last few seconds read from the primary, so they see their own change.
        await using var db = recentWrites.TryGetValue(userId, out _)
            ? await primary.CreateDbContextAsync(ct)
            : new CatalogDb(replicaOptions);

        return await db.Products.AsNoTracking()
            .Where(p => EF.Functions.ILike(p.Name, "%" + term + "%"))
            .ToListAsync(ct);
    }

    public async Task RenameAsync(int id, string name, string userId, CancellationToken ct)
    {
        await using var db = await primary.CreateDbContextAsync(ct);
        await db.Products.Where(p => p.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Name, name), ct);
        recentWrites.Set(userId, true, TimeSpan.FromSeconds(5));
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { Pool } from 'pg';

const primary = new Pool({ connectionString: process.env.PRIMARY_URL });
const replica = new Pool({ connectionString: process.env.REPLICA_URL });

// Recent writes per user. Their reads go to the primary for a short window.
const recentWrites = new Map<string, number>();
const WINDOW_MS = 5000;

function readerFor(userId: string): Pool {
  const wroteAt = recentWrites.get(userId);
  if (wroteAt === undefined) return replica;
  if (Date.now() - wroteAt < WINDOW_MS) return primary;
  recentWrites.delete(userId); // window passed: forget the entry
  return replica;
}

export async function searchProducts(userId: string, term: string) {
  const { rows } = await readerFor(userId).query(
    'select id, name, price from products where name ilike $1',
    ['%' + term + '%']
  );
  return rows;
}

export async function renameProduct(userId: string, id: number, name: string) {
  // Writes always go to the primary.
  await primary.query('update products set name = $1 where id = $2', [name, id]);
  recentWrites.set(userId, Date.now());
}`
    }
  ]
};

const groupECode = {
  "claim-check": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Service
public class ReportPublisher {

    private static final String BUCKET = "report-payloads";
    private final S3Client s3;
    private final KafkaTemplate<String, ReportClaim> kafka;

    public ReportPublisher(S3Client s3, KafkaTemplate<String, ReportClaim> kafka) {
        this.s3 = s3;
        this.kafka = kafka;
    }

    public void publish(String reportId, byte[] document) {
        String key = "claims/" + UUID.randomUUID();
        s3.putObject(PutObjectRequest.builder().bucket(BUCKET).key(key).build(),
                RequestBody.fromBytes(document));
        kafka.send("reports-out", reportId, new ReportClaim(reportId, key));
    }
}

@Component
public class ReportConsumer {

    private final S3Client s3;

    public ReportConsumer(S3Client s3) {
        this.s3 = s3;
    }

    @KafkaListener(topics = "reports-out", groupId = "report-workers")
    public void onClaim(ReportClaim claim) {
        byte[] document;
        try {
            document = s3.getObjectAsBytes(GetObjectRequest.builder()
                    .bucket(BUCKET).key(claim.key()).build()).asByteArray();
        } catch (NoSuchKeyException e) {
            // Throwing lets the Kafka error handler retry or send the claim to a dead-letter topic.
            throw new IllegalStateException("Payload missing for claim " + claim.key(), e);
        }
        process(document);
        s3.deleteObject(DeleteObjectRequest.builder().bucket(BUCKET).key(claim.key()).build());
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class ReportPublisher {

    private static final String BUCKET = "report-payloads";
    private final S3AsyncClient s3;
    private final ReactiveKafkaProducerTemplate<String, ReportClaim> kafka;

    public Mono<Void> publish(String reportId, byte[] document) {
        String key = "claims/" + UUID.randomUUID();
        PutObjectRequest put = PutObjectRequest.builder().bucket(BUCKET).key(key).build();
        return Mono.fromFuture(() -> s3.putObject(put, AsyncRequestBody.fromBytes(document)))
                .then(Mono.defer(() -> kafka.send("reports-out", reportId, new ReportClaim(reportId, key))))
                .then();
    }
}

@Component
public class ReportConsumer {

    private final S3AsyncClient s3;

    public Mono<Void> handle(ReportClaim claim) {
        GetObjectRequest get = GetObjectRequest.builder().bucket(BUCKET).key(claim.key()).build();
        DeleteObjectRequest delete = DeleteObjectRequest.builder().bucket(BUCKET).key(claim.key()).build();
        return Mono.fromFuture(() -> s3.getObject(get, AsyncResponseTransformer.toBytes()))
                .onErrorMap(NoSuchKeyException.class,
                        ex -> new IllegalStateException("Payload missing for claim " + claim.key(), ex))
                .map(ResponseBytes::asByteArray)
                .flatMap(this::process)
                .then(Mono.fromFuture(() -> s3.deleteObject(delete)))
                .then();
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `public sealed class ReportPublisher(IAmazonS3 s3, IPublishEndpoint publish)
{
    private const string Bucket = "report-payloads";

    public async Task PublishAsync(string reportId, byte[] document, CancellationToken ct)
    {
        var key = "claims/" + Guid.NewGuid();
        using var stream = new MemoryStream(document);
        await s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = Bucket,
            Key = key,
            InputStream = stream
        }, ct);

        await publish.Publish(new ReportClaim(reportId, key), ct);
    }
}

public sealed class ReportConsumer(IAmazonS3 s3) : IConsumer<ReportClaim>
{
    public async Task Consume(ConsumeContext<ReportClaim> context)
    {
        var claim = context.Message;
        byte[] document;
        try
        {
            using var response = await s3.GetObjectAsync("report-payloads", claim.Key, context.CancellationToken);
            using var buffer = new MemoryStream();
            await response.ResponseStream.CopyToAsync(buffer, context.CancellationToken);
            document = buffer.ToArray();
        }
        catch (AmazonS3Exception ex) when (ex.ErrorCode == "NoSuchKey")
        {
            // Throwing lets MassTransit's retry and fault handling take over.
            throw new InvalidOperationException("Payload missing for claim " + claim.Key, ex);
        }

        await ProcessAsync(document, context.CancellationToken);
        await s3.DeleteObjectAsync("report-payloads", claim.Key, context.CancellationToken);
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { Kafka } from 'kafkajs';
import { randomUUID } from 'node:crypto';

const BUCKET = 'report-payloads';
const s3 = new S3Client({});
const kafka = new Kafka({ clientId: 'reports', brokers: ['kafka:9092'] });
const producer = kafka.producer();
const producerReady = producer.connect();

export async function publishReport(reportId: string, document: Buffer): Promise<void> {
  const key = 'claims/' + randomUUID();
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: document }));
  await producerReady;
  await producer.send({
    topic: 'reports-out',
    messages: [{ key: reportId, value: JSON.stringify({ reportId, key }) }]
  });
}

const consumer = kafka.consumer({ groupId: 'report-workers' });

export async function startReportWorker(): Promise<void> {
  await consumer.connect();
  await consumer.subscribe({ topic: 'reports-out' });
  await consumer.run({
    eachMessage: async ({ message }) => {
      const claim = JSON.parse(message.value!.toString()) as { reportId: string; key: string };
      let document: Buffer;
      try {
        const res = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: claim.key }));
        document = Buffer.from(await res.Body!.transformToByteArray());
      } catch (err) {
        // Throwing makes KafkaJS redeliver the message; route it to a dead-letter topic after N attempts.
        if ((err as Error).name === 'NoSuchKey') {
          throw new Error('payload missing for claim ' + claim.key);
        }
        throw err;
      }
      await processDocument(document);
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: claim.key }));
    }
  });
}`
    }
  ],
  "hedged-requests": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Service
public class PriceService {

    private final RestClient replicaA;
    private final RestClient replicaB;
    private final ScheduledExecutorService scheduler;
    private static final long HEDGE_DELAY_MS = 50;

    public PriceService(@Qualifier("replicaA") RestClient replicaA,
                        @Qualifier("replicaB") RestClient replicaB,
                        ScheduledExecutorService scheduler) {
        this.replicaA = replicaA;
        this.replicaB = replicaB;
        this.scheduler = scheduler;
    }

    public Price fetchPrice(String sku) {
        CompletableFuture<Price> primary = CompletableFuture.supplyAsync(() -> get(replicaA, sku));
        CompletableFuture<Price> hedge = new CompletableFuture<>();

        // Sends the second copy only if the primary has not finished within the hedge delay.
        ScheduledFuture<?> timer = scheduler.schedule(() -> {
            hedge.completeAsync(() -> get(replicaB, sku));
        }, HEDGE_DELAY_MS, TimeUnit.MILLISECONDS);
        primary.whenComplete((p, e) -> timer.cancel(false));

        // The first reply wins. Cancelling the other future stops waiting on it.
        return (Price) CompletableFuture.anyOf(primary, hedge)
                .whenComplete((winner, e) -> {
                    primary.cancel(true);
                    hedge.cancel(true);
                })
                .join();
    }

    private Price get(RestClient client, String sku) {
        return client.get().uri("/prices/{sku}", sku).retrieve().body(Price.class);
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class PriceService {

    private static final Duration HEDGE_DELAY = Duration.ofMillis(50);
    private final WebClient replicaA;
    private final WebClient replicaB;

    public Mono<Price> fetchPrice(String sku) {
        // Only safe for reads. The primary starts now, and the hedge subscribes after the delay.
        Mono<Price> primary = get(replicaA, sku);
        Mono<Price> hedge = get(replicaB, sku).delaySubscription(HEDGE_DELAY);

        // firstWithValue keeps the first emitted value and cancels the other subscription.
        return Mono.firstWithValue(primary, hedge);
    }

    private Mono<Price> get(WebClient client, String sku) {
        return client.get()
                .uri("/prices/{sku}", sku)
                .retrieve()
                .bodyToMono(Price.class)
                .timeout(Duration.ofSeconds(2));
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `public sealed class PriceClient(IHttpClientFactory factory)
{
    private static readonly TimeSpan HedgeDelay = TimeSpan.FromMilliseconds(50);

    public async Task<decimal> GetPriceAsync(string sku, CancellationToken ct)
    {
        using var primaryCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
        using var hedgeCts = CancellationTokenSource.CreateLinkedTokenSource(ct);

        var primary = FetchAsync("https://replica-a", sku, primaryCts.Token);
        var first = await Task.WhenAny(primary, Task.Delay(HedgeDelay, ct));
        if (first == primary)
        {
            return await primary;   // answered within the hedge delay, so no second copy is sent
        }

        var hedge = FetchAsync("https://replica-b", sku, hedgeCts.Token);
        var winner = await Task.WhenAny(primary, hedge);

        // Cancel the loser so it stops consuming capacity.
        if (winner == primary) hedgeCts.Cancel();
        else primaryCts.Cancel();

        return await winner;
    }

    private async Task<decimal> FetchAsync(string baseUrl, string sku, CancellationToken ct)
    {
        var client = factory.CreateClient();
        var price = await client.GetFromJsonAsync<PriceDto>(baseUrl + "/prices/" + sku, ct);
        return price!.Amount;
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `interface Price {
  sku: string;
  amount: number;
}

const REPLICA_A = 'http://replica-a:8080';
const REPLICA_B = 'http://replica-b:8080';
const HEDGE_DELAY_MS = 50;

const sleep = (ms: number) => new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), ms));

export async function getPrice(sku: string): Promise<Price> {
  const primaryAbort = new AbortController();
  const backupAbort = new AbortController();
  const primary = fetchPrice(REPLICA_A, sku, primaryAbort.signal);

  const settled = await Promise.race([
    primary.then(() => 'settled' as const, () => 'settled' as const),
    sleep(HEDGE_DELAY_MS)
  ]);
  if (settled === 'settled') return primary;

  // Each copy aborts the other once it wins, so the slower request stops early.
  const backup = fetchPrice(REPLICA_B, sku, backupAbort.signal);
  return Promise.any([
    primary.then((price) => { backupAbort.abort(); return price; }),
    backup.then((price) => { primaryAbort.abort(); return price; })
  ]);
}

async function fetchPrice(base: string, sku: string, signal: AbortSignal): Promise<Price> {
  const res = await fetch(base + '/prices/' + encodeURIComponent(sku), { signal });
  if (!res.ok) throw new Error('price lookup failed: ' + res.status);
  return (await res.json()) as Price;
}`
    }
  ],
  "feature-toggles": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Configuration
public class FlagConfig {

    @Bean
    Unleash unleash() {
        return new DefaultUnleash(UnleashConfig.builder()
                .appName("checkout")
                .unleashAPI(System.getenv("UNLEASH_URL"))
                .apiKey(System.getenv("UNLEASH_API_KEY"))
                .build());
    }
}

@Service
public class CheckoutRouter {

    private final Unleash flags;
    private final CheckoutFlow newCheckout;
    private final CheckoutFlow legacyCheckout;

    public CheckoutRouter(Unleash flags, CheckoutFlow newCheckout, CheckoutFlow legacyCheckout) {
        this.flags = flags;
        this.newCheckout = newCheckout;
        this.legacyCheckout = legacyCheckout;
    }

    public Receipt checkout(Cart cart, User user) {
        // The userId keeps a percentage rollout sticky. The last argument is the safe default
        // used when the flag service is unreachable.
        UnleashContext context = UnleashContext.builder().userId(user.id()).build();
        return flags.isEnabled("new-checkout", context, false)
                ? newCheckout.run(cart)
                : legacyCheckout.run(cart);
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class CheckoutRouter {

    private final Unleash flags;
    private final CheckoutFlow newCheckout;
    private final CheckoutFlow legacyCheckout;

    public Mono<Receipt> checkout(Cart cart, User user) {
        return isNewCheckoutEnabled(user)
                .flatMap(enabled -> enabled ? newCheckout.run(cart) : legacyCheckout.run(cart));
    }

    private Mono<Boolean> isNewCheckoutEnabled(User user) {
        UnleashContext context = UnleashContext.builder().userId(user.id()).build();
        // Flag lookups are local and cached, but the SDK call is blocking, so it runs on
        // the boundedElastic scheduler. A slow lookup falls back to the legacy path.
        return Mono.fromCallable(() -> flags.isEnabled("new-checkout", context, false))
                .subscribeOn(Schedulers.boundedElastic())
                .timeout(Duration.ofMillis(50))
                .onErrorReturn(false);
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `// Program.cs: flags come from appsettings or a flag service. A flag that is missing is off.
// "NewCheckout": { "EnabledFor": [ { "Name": "Microsoft.Percentage", "Parameters": { "Value": 10 } } ] }
builder.Services.AddFeatureManagement();
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<ITargetingContextAccessor, UserTargetingAccessor>();

// Gives the targeting filter a stable user ID, so the same user always gets the same answer.
public sealed class UserTargetingAccessor(IHttpContextAccessor http) : ITargetingContextAccessor
{
    public ValueTask<TargetingContext> GetContextAsync()
    {
        var userId = http.HttpContext?.User.FindFirst("sub")?.Value ?? string.Empty;
        return ValueTask.FromResult(new TargetingContext { UserId = userId });
    }
}

public sealed class CheckoutRouter(IFeatureManager features, NewCheckout newFlow, LegacyCheckout legacyFlow)
{
    public async Task<Receipt> CheckoutAsync(Cart cart)
    {
        return await features.IsEnabledAsync("NewCheckout")
            ? await newFlow.RunAsync(cart)
            : await legacyFlow.RunAsync(cart);
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import { createHash } from 'node:crypto';

interface Flag {
  enabled: boolean;        // the kill switch: false turns the feature off everywhere
  rolloutPercent: number;  // 0 to 100
}

// Refreshed periodically from the flag service. Missing flags are treated as off.
const flags = new Map<string, Flag>();

// The same user and flag always hash to the same bucket, so the rollout is sticky.
function bucket(flag: string, userId: string): number {
  const digest = createHash('sha256').update(flag + ':' + userId).digest();
  return digest.readUInt32BE(0) % 100;
}

export function isEnabled(name: string, userId: string): boolean {
  const flag = flags.get(name);
  if (!flag || !flag.enabled) return false;
  return bucket(name, userId) < flag.rolloutPercent;
}

export async function checkout(cart: Cart, userId: string): Promise<Receipt> {
  return isEnabled('new-checkout', userId) ? newCheckout(cart) : legacyCheckout(cart);
}`
    }
  ],
  "leader-election": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      notes: [
        "**How the leader is picked:** every instance runs a `LockRegistryLeaderInitiator` that keeps trying to take the lock for this role. The database grants the lock to one instance, and Spring publishes `OnGrantedEvent` on that instance only. The others stay followers and keep retrying in the background.",
        "**Who runs the job:** the scheduled method runs on every node at 02:00, but it returns at once unless this node holds the leader flag.",
        "**Failover:** if the leader crashes, its lock is released and another instance is granted leadership. A leader that loses the lock while still running gets `OnRevokedEvent`. The timing depends on the lock repository settings.",
        "**Not guaranteed:** a leader paused for longer than the lock allows can still act after another node has taken over. Use a fencing token on the writes if that can happen."
      ],
      code: `// pom.xml: spring-boot-starter-jdbc, spring-integration-jdbc, spring-integration-core
// Create the INT_LOCK table once. spring-integration-jdbc ships the DDL for your database.

package com.example.billing;

import java.util.concurrent.atomic.AtomicBoolean;
import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.integration.jdbc.lock.DefaultLockRepository;
import org.springframework.integration.jdbc.lock.JdbcLockRegistry;
import org.springframework.integration.leader.event.OnGrantedEvent;
import org.springframework.integration.leader.event.OnRevokedEvent;
import org.springframework.integration.support.leader.LockRegistryLeaderInitiator;
import org.springframework.integration.support.locks.LockRegistry;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Configuration
@EnableScheduling
public class LeaderConfig {

    // The lock lives in the INT_LOCK table, so every instance that shares the database competes for it.
    @Bean
    LockRegistry lockRegistry(DataSource dataSource) {
        return new JdbcLockRegistry(new DefaultLockRepository(dataSource));
    }

    // Starts the election. Spring publishes OnGrantedEvent and OnRevokedEvent as leadership changes.
    @Bean
    LockRegistryLeaderInitiator leaderInitiator(LockRegistry lockRegistry) {
        return new LockRegistryLeaderInitiator(lockRegistry);
    }
}

@Component
public class NightlyInvoiceJob {

    private final InvoiceService invoices;
    private final AtomicBoolean leader = new AtomicBoolean(false);

    public NightlyInvoiceJob(InvoiceService invoices) {
        this.invoices = invoices;
    }

    @EventListener
    public void onGranted(OnGrantedEvent event) {
        leader.set(true);
    }

    @EventListener
    public void onRevoked(OnRevokedEvent event) {
        leader.set(false);
    }

    // Every instance fires at 02:00. Only the current leader does the work.
    // If the leader dies, its lock is released and another instance is granted leadership.
    @Scheduled(cron = "0 0 2 * * *")
    public void run() {
        if (!leader.get()) {
            return;
        }
        invoices.runNightly();
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      notes: [
        "**How the leader is picked:** every instance runs `tryLead()` every 5 seconds. Each call sends `SET leader:billing-nightly <own UUID> NX PX 15000`. Redis accepts only one, so the first instance to succeed is the leader.",
        "**Followers:** when `SET NX` fails, the instance runs the Lua renew script. The script extends the key only if the stored value is its own ID, so followers stay followers.",
        "**The leader keeps the role:** it renews every 5 seconds, which keeps the 15-second lease alive. The role is not handed back when the old leader returns.",
        "**Failover:** if the leader stops renewing, the key expires after 15 seconds and the next successful `SET NX` wins. The winner is whichever instance reaches Redis first, not the one that has waited longest.",
        "**Errors step the node down:** a Redis error sets the flag to false, so a node that cannot reach Redis does not run the job.",
        "**Not guaranteed:** a paused leader can keep its flag until its next renewal, and Redis is a single point of failure for this election."
      ],
      code: `// build.gradle: spring-boot-starter-webflux, spring-boot-starter-data-redis-reactive
// The lease lives in Redis. Each instance renews it, and the lease expires if the leader stops renewing.

package com.example.billing;

import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

@Component
public class ReactiveLeaderElector {

    private static final String KEY = "leader:billing-nightly";
    private static final Duration LEASE = Duration.ofSeconds(15);
    private static final Duration RENEW_EVERY = Duration.ofSeconds(5);

    // Extend the lease only if this instance still owns it. One script keeps the check and the write atomic.
    private static final RedisScript<Long> RENEW = new DefaultRedisScript<>(
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end",
            Long.class);

    private final ReactiveStringRedisTemplate redis;
    private final String instanceId = UUID.randomUUID().toString();
    private final AtomicBoolean leader = new AtomicBoolean(false);

    public ReactiveLeaderElector(ReactiveStringRedisTemplate redis) {
        this.redis = redis;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        Flux.interval(RENEW_EVERY)
                .concatMap(tick -> tryLead()
                        .defaultIfEmpty(false)
                        .onErrorReturn(false))      // a Redis error makes this instance step down
                .subscribe(leader::set);
    }

    public boolean isLeader() {
        return leader.get();
    }

    // Take the lease if it is free. Otherwise renew it when this instance already holds it.
    private Mono<Boolean> tryLead() {
        return redis.opsForValue().setIfAbsent(KEY, instanceId, LEASE)
                .flatMap(acquired -> Boolean.TRUE.equals(acquired)
                        ? Mono.just(true)
                        : renew());
    }

    private Mono<Boolean> renew() {
        return redis.execute(RENEW, List.of(KEY), List.of(instanceId, String.valueOf(LEASE.toMillis())))
                .next()
                .map(result -> result == 1L);
    }
}

@Component
public class NightlyInvoiceJob {

    private final ReactiveLeaderElector elector;
    private final InvoiceService invoices;

    public NightlyInvoiceJob(ReactiveLeaderElector elector, InvoiceService invoices) {
        this.elector = elector;
        this.invoices = invoices;
    }

    // Requires @EnableScheduling on the application class. Only the leader runs the job.
    @Scheduled(cron = "0 0 2 * * *")
    public void run() {
        if (elector.isLeader()) {
            invoices.runNightly();
        }
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      notes: [
        "**How the leader is picked:** each instance runs `ExecuteAsync` and, every 5 seconds, runs one `INSERT ... ON CONFLICT` statement against the `leader_lease` table. It takes the lease if no unexpired owner exists, or renews it if this instance owns it. A row that comes back with its own ID means `IsLeader` is true.",
        "**Followers:** each instance has its own ID (machine name plus a GUID). While another unexpired owner holds the lease, the statement returns no row, so `IsLeader` stays false.",
        "**The leader keeps the role:** it renews every 5 seconds. If it stops, `expires_at` passes and the next instance to run the statement takes over. Expiry is checked against the database clock (`now()`), not each machine clock.",
        "**Who runs the job:** `NightlyInvoiceJob` checks `IsLeader` every minute and runs the job once a day, in the 02:00 hour, on whichever instance is leader at that time.",
        "**Errors step the node down:** an `NpgsqlException` sets `IsLeader` to false.",
        "**Not guaranteed:** a paused leader can keep `IsLeader` true until its next renewal. Fence the writes if that matters."
      ],
      code: `// NuGet: Npgsql, Microsoft.Extensions.Hosting
// Table, run once:
//   CREATE TABLE leader_lease (name text PRIMARY KEY, owner text NOT NULL, expires_at timestamptz NOT NULL);

// Program.cs
using Npgsql;

var builder = Host.CreateApplicationBuilder(args);
builder.Services.AddSingleton(_ => NpgsqlDataSource.Create(builder.Configuration.GetConnectionString("Postgres")!));
builder.Services.AddSingleton<LeaderElectionService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<LeaderElectionService>());
builder.Services.AddHostedService<NightlyInvoiceJob>();
builder.Services.AddSingleton<InvoiceService>();
builder.Build().Run();

// LeaderElectionService.cs
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Npgsql;

public sealed class LeaderElectionService(NpgsqlDataSource db, ILogger<LeaderElectionService> log)
    : BackgroundService
{
    private const string LeaseName = "billing-nightly";
    private const int LeaseSeconds = 15;

    // One atomic statement: take the lease if it is free or expired, or renew it if this instance owns it.
    // A row comes back only when this instance wrote it.
    private const string ElectSql = """
        INSERT INTO leader_lease (name, owner, expires_at)
        VALUES (@name, @owner, now() + make_interval(secs => @secs))
        ON CONFLICT (name) DO UPDATE
          SET owner = EXCLUDED.owner,
              expires_at = EXCLUDED.expires_at
          WHERE leader_lease.expires_at < now()
             OR leader_lease.owner = EXCLUDED.owner
        RETURNING owner
        """;

    private readonly string _id = Environment.MachineName + ":" + Guid.NewGuid();
    private volatile bool _isLeader;

    public bool IsLeader => _isLeader;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Renew three times per lease, so one slow query does not drop leadership.
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(LeaseSeconds / 3));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await using var cmd = db.CreateCommand(ElectSql);
                cmd.Parameters.AddWithValue("name", LeaseName);
                cmd.Parameters.AddWithValue("owner", _id);
                cmd.Parameters.AddWithValue("secs", LeaseSeconds);

                // No row means another unexpired owner holds the lease.
                var owner = await cmd.ExecuteScalarAsync(stoppingToken) as string;
                _isLeader = owner == _id;
            }
            catch (NpgsqlException ex)
            {
                _isLeader = false;   // database unreachable: no leadership
                log.LogWarning(ex, "Leader lease check failed");
            }
        }
    }
}

// NightlyInvoiceJob.cs
using Microsoft.Extensions.Hosting;

public sealed class NightlyInvoiceJob(LeaderElectionService election, InvoiceService invoices)
    : BackgroundService
{
    private DateOnly _lastRun;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Every instance checks each minute. Only the leader runs the job, once a day, during the 02:00 hour.
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            var now = DateTime.Now;
            var today = DateOnly.FromDateTime(now);
            if (now.Hour != 2 || today == _lastRun || !election.IsLeader)
            {
                continue;
            }

            _lastRun = today;
            await invoices.RunNightlyAsync(stoppingToken);
        }
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      notes: [
        "**How the leader is picked:** each process has a random `instanceId`. `electOnce()` runs at startup and then every 5 seconds. One atomic `INSERT ... ON CONFLICT` statement either takes the lease (free or expired) or renews it (owned by this process). The row it returns tells the process whether it is leader.",
        "**Followers:** the other processes run the same statement, find the lease held by an unexpired owner, get no row back, and set `leader` to false.",
        "**The leader keeps the role:** it renews every 5 seconds. If it dies, `expires_at` passes and the next process to run the statement takes over. Expiry is checked against the database clock (`now()`), so process clocks do not matter.",
        "**Who runs the job:** the 02:00 cron callback runs `generateInvoices()` only when `leader` is true on that process.",
        "**Errors step the node down:** a database error sets `leader` to false.",
        "**Not guaranteed:** a paused leader can keep `leader = true` until its next renewal. Fence the writes if duplicates matter."
      ],
      code: `// npm install pg node-cron
// Table, run once:
//   CREATE TABLE leader_lease (name text PRIMARY KEY, owner text NOT NULL, expires_at timestamptz NOT NULL);
import cron from 'node-cron';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';

const LEASE_NAME = 'billing-nightly';
const LEASE_SECONDS = 15;
const RENEW_EVERY_MS = 5000;   // renew three times per lease
const instanceId = randomUUID();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// One atomic statement: take the lease if it is free or expired, or renew it if this instance owns it.
// A row comes back only when this instance wrote it.
const ELECT_SQL = [
  'INSERT INTO leader_lease (name, owner, expires_at)',
  'VALUES ($1, $2, now() + make_interval(secs => $3))',
  'ON CONFLICT (name) DO UPDATE',
  '  SET owner = EXCLUDED.owner,',
  '      expires_at = EXCLUDED.expires_at',
  '  WHERE leader_lease.expires_at < now()',
  '     OR leader_lease.owner = EXCLUDED.owner',
  'RETURNING owner'
].join('\\n');

let leader = false;

async function electOnce(): Promise<void> {
  try {
    const { rows } = await pool.query(ELECT_SQL, [LEASE_NAME, instanceId, LEASE_SECONDS]);
    // No row means another unexpired owner holds the lease.
    leader = rows.length === 1 && rows[0].owner === instanceId;
  } catch (err) {
    leader = false;   // database unreachable: no leadership
    console.error('leader election failed', err);
  }
}

async function generateInvoices(): Promise<void> {
  // billing work goes here
}

// Run once at startup, then renew on a timer.
void electOnce();
setInterval(() => void electOnce(), RENEW_EVERY_MS);

// Every instance is scheduled at 02:00. Only the leader does the work.
cron.schedule('0 2 * * *', async () => {
  if (!leader) return;
  await generateInvoices();
});`
    }
  ]
};

const groupFCode = {
  "hot-partition": [
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class LikeCounterService {

    private static final int BUCKETS = 16;
    private final ReactiveStringRedisTemplate redis;

    public LikeCounterService(ReactiveStringRedisTemplate redis) {
        this.redis = redis;
    }

    // Pick a random bucket so one viral post spreads its writes across 16 keys.
    public Mono<Long> like(String postId) {
        int bucket = ThreadLocalRandom.current().nextInt(BUCKETS);
        return redis.opsForValue().increment("likes:" + postId + "#" + bucket);
    }

    // Fan out to every bucket without blocking, then sum the results.
    public Mono<Long> count(String postId) {
        return Flux.range(0, BUCKETS)
                .flatMap(i -> redis.opsForValue().get("likes:" + postId + "#" + i)
                        .map(Long::parseLong)
                        .defaultIfEmpty(0L))
                .reduce(0L, Long::sum);
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `using StackExchange.Redis;

public sealed class LikeCounterService
{
    private const int Buckets = 16;
    private readonly IDatabase _redis;

    public LikeCounterService(IConnectionMultiplexer multiplexer)
    {
        _redis = multiplexer.GetDatabase();
    }

    // Each like goes to a random bucket, so one viral post never hits a single key.
    public Task<long> LikeAsync(string postId)
    {
        int bucket = Random.Shared.Next(Buckets);
        return _redis.StringIncrementAsync("likes:" + postId + "#" + bucket);
    }

    // A read fetches every bucket in one round trip and sums the results.
    public async Task<long> CountAsync(string postId)
    {
        RedisKey[] keys = Enumerable.Range(0, Buckets)
            .Select(i => (RedisKey)("likes:" + postId + "#" + i))
            .ToArray();
        RedisValue[] values = await _redis.StringGetAsync(keys);

        long total = 0;
        foreach (RedisValue value in values)
        {
            if (value.HasValue)
            {
                total += (long)value;
            }
        }
        return total;
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import Redis from 'ioredis';

const BUCKETS = 16;
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

// Each like goes to a random bucket, so one viral post never hits a single key.
export async function like(postId: string): Promise<number> {
  const bucket = Math.floor(Math.random() * BUCKETS);
  return redis.incr('likes:' + postId + '#' + bucket);
}

// A read fetches every bucket in one round trip and sums the results.
export async function count(postId: string): Promise<number> {
  const keys = Array.from({ length: BUCKETS }, (_, i) => 'likes:' + postId + '#' + i);
  const values = await redis.mget(keys);
  return values.reduce<number>((sum, v) => sum + (v === null ? 0 : Number(v)), 0);
}`
    }
  ],
  "split-brain": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@RestController
@RequestMapping("/accounts")
public class AccountController {

    private final LeaseMonitor lease;
    private final AccountWriter writer;

    public AccountController(LeaseMonitor lease, AccountWriter writer) {
        this.lease = lease;
        this.writer = writer;
    }

    @PutMapping("/{id}/balance")
    public ResponseEntity<Void> updateBalance(@PathVariable long id,
                                              @RequestHeader("X-Fencing-Token") long token,
                                              @RequestBody BalanceUpdate body) {
        // Step down: without a majority of heartbeats, this node stops accepting writes.
        if (!lease.hasQuorum()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
        writer.updateBalance(id, body.balance(), token);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(StaleLeaderException.class)
    public ResponseEntity<String> handleStale(StaleLeaderException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ex.getMessage());
    }

    public record BalanceUpdate(BigDecimal balance) {}
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class AccountWriter {

    private final DatabaseClient db;

    public AccountWriter(DatabaseClient db) {
        this.db = db;
    }

    // The update applies only when the stored token is older than the incoming one.
    public Mono<Void> updateBalance(long accountId, BigDecimal balance, long fencingToken) {
        return db.sql("UPDATE accounts SET balance = :balance, fence_token = :setToken "
                        + "WHERE id = :id AND fence_token < :token")
                .bind("balance", balance)
                .bind("setToken", fencingToken)
                .bind("token", fencingToken)
                .bind("id", accountId)
                .fetch()
                .rowsUpdated()
                .flatMap(updated -> {
                    if (updated == 0) {
                        return Mono.<Void>error(new StaleLeaderException(
                                "Write rejected: token " + fencingToken + " is not newer"));
                    }
                    return Mono.<Void>empty();
                });
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `using Microsoft.AspNetCore.Mvc;

var app = WebApplication.CreateBuilder(args).Build();

app.MapPut("/accounts/{id:long}/balance", async (long id,
    [FromHeader(Name = "X-Fencing-Token")] long token,
    BalanceUpdate body, LeaseMonitor lease, AccountWriter writer) =>
{
    // Step down: without a majority of heartbeats, this node stops accepting writes.
    if (!lease.HasQuorum)
    {
        return Results.StatusCode(503);
    }
    try
    {
        await writer.UpdateBalanceAsync(id, body.Balance, token);
        return Results.NoContent();
    }
    catch (StaleLeaderException ex)
    {
        return Results.Conflict(ex.Message);
    }
});

public record BalanceUpdate(decimal Balance);

public sealed class AccountWriter(AppDbContext db)
{
    // The update runs only when the stored token is older than the incoming one.
    public async Task UpdateBalanceAsync(long accountId, decimal balance, long fencingToken)
    {
        int updated = await db.Accounts
            .Where(a => a.Id == accountId && a.FenceToken < fencingToken)
            .ExecuteUpdateAsync(s => s
                .SetProperty(a => a.Balance, balance)
                .SetProperty(a => a.FenceToken, fencingToken));

        if (updated == 0)
        {
            throw new StaleLeaderException(
                "Write rejected: token " + fencingToken + " is not newer than the stored token");
        }
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `import Fastify from 'fastify';
import { Pool } from 'pg';

const app = Fastify();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Replace with a check against the lease service: true only while a majority of heartbeats answer.
const hasQuorum = (): boolean => true;

app.put<{ Params: { id: string }; Body: { balance: string } }>('/accounts/:id/balance', async (req, reply) => {
  // Step down: without a majority, this node stops accepting writes.
  if (!hasQuorum()) {
    return reply.code(503).send({ error: 'no quorum' });
  }

  const token = Number(req.headers['x-fencing-token']);
  // The fencing check runs in the same statement as the update.
  const result = await pool.query(
    'UPDATE accounts SET balance = $1, fence_token = $2 WHERE id = $3 AND fence_token < $2',
    [req.body.balance, token, req.params.id]
  );

  if (result.rowCount === 0) {
    return reply.code(409).send({ error: 'stale fencing token' });
  }
  return reply.code(204).send();
});`
    }
  ],
  "clock-skew": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Service
public class ProfileService {

    private final HybridLogicalClock clock;
    private final ProfileRepository profiles;

    public ProfileService(HybridLogicalClock clock, ProfileRepository profiles) {
        this.clock = clock;
        this.profiles = profiles;
    }

    // A local edit is stamped by the clock, so it sorts after anything this node has seen.
    @Transactional
    public void rename(String userId, String name) {
        applyIfNewer(userId, name, clock.now());
    }

    // A replicated edit merges its stamp into the clock, then keeps the newer value.
    @Transactional
    public void applyRemote(String userId, String name, HybridLogicalClock.Timestamp remote) {
        clock.receive(remote);
        applyIfNewer(userId, name, remote);
    }

    private void applyIfNewer(String userId, String name, HybridLogicalClock.Timestamp stamp) {
        Profile current = profiles.findById(userId).orElse(null);
        if (current == null || stamp.compareTo(current.stamp()) > 0) {
            profiles.save(new Profile(userId, name, stamp));
        }
    }
}`
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: `@Service
public class ReplicationClient {

    private final HybridLogicalClock clock;
    private final WebClient replica;

    public ReplicationClient(HybridLogicalClock clock, WebClient.Builder builder) {
        this.clock = clock;
        this.replica = builder.baseUrl("http://replica:8080").build();
    }

    // Stamp each write, send the stamp with it, then merge the replica's stamp back into our clock.
    public Mono<HybridLogicalClock.Timestamp> replicate(String key, String value) {
        return Mono.fromCallable(clock::now)
                .flatMap(stamp -> replica.put()
                        .uri("/kv/{key}", key)
                        .header("X-HLC-Physical", String.valueOf(stamp.physical()))
                        .header("X-HLC-Counter", String.valueOf(stamp.counter()))
                        .bodyValue(value)
                        .retrieve()
                        .toBodilessEntity()
                        .map(resp -> {
                            long physical = Long.parseLong(resp.getHeaders().getFirst("X-HLC-Physical"));
                            int counter = Integer.parseInt(resp.getHeaders().getFirst("X-HLC-Counter"));
                            return clock.receive(new HybridLogicalClock.Timestamp(physical, counter));
                        }));
    }
}`
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: `public readonly record struct HlcTimestamp(long Physical, int Counter) : IComparable<HlcTimestamp>
{
    public int CompareTo(HlcTimestamp other) =>
        Physical != other.Physical ? Physical.CompareTo(other.Physical) : Counter.CompareTo(other.Counter);
}

public sealed class HybridLogicalClock
{
    private readonly object _lock = new();
    private readonly Func<long> _wallClockMillis;
    private long _lastPhysical;
    private int _counter;

    public HybridLogicalClock() : this(() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()) { }

    public HybridLogicalClock(Func<long> wallClockMillis) => _wallClockMillis = wallClockMillis;

    // Stamp a local write.
    public HlcTimestamp Now()
    {
        lock (_lock)
        {
            long pt = _wallClockMillis();
            if (pt > _lastPhysical) { _lastPhysical = pt; _counter = 0; }
            else { _counter++; }
            return new HlcTimestamp(_lastPhysical, _counter);
        }
    }

    // Merge a stamp received from another node, so later local writes sort after it.
    public HlcTimestamp Receive(HlcTimestamp remote)
    {
        lock (_lock)
        {
            long pt = _wallClockMillis();
            long max = Math.Max(pt, Math.Max(_lastPhysical, remote.Physical));
            if (max == _lastPhysical && max == remote.Physical) _counter = Math.Max(_counter, remote.Counter) + 1;
            else if (max == _lastPhysical) _counter++;
            else if (max == remote.Physical) _counter = remote.Counter + 1;
            else _counter = 0;
            _lastPhysical = max;
            return new HlcTimestamp(_lastPhysical, _counter);
        }
    }
}`
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: `export interface HlcTimestamp {
  physical: number;
  counter: number;
}

export class HybridLogicalClock {
  private lastPhysical = 0;
  private counter = 0;

  constructor(private readonly wallClock: () => number = () => Date.now()) {}

  // Stamp a local write.
  now(): HlcTimestamp {
    const pt = this.wallClock();
    if (pt > this.lastPhysical) {
      this.lastPhysical = pt;
      this.counter = 0;
    } else {
      this.counter++;
    }
    return { physical: this.lastPhysical, counter: this.counter };
  }

  // Merge a stamp received from another node, so later local writes sort after it.
  receive(remote: HlcTimestamp): HlcTimestamp {
    const max = Math.max(this.wallClock(), this.lastPhysical, remote.physical);
    if (max === this.lastPhysical && max === remote.physical) {
      this.counter = Math.max(this.counter, remote.counter) + 1;
    } else if (max === this.lastPhysical) {
      this.counter++;
    } else if (max === remote.physical) {
      this.counter = remote.counter + 1;
    } else {
      this.counter = 0;
    }
    this.lastPhysical = max;
    return { physical: this.lastPhysical, counter: this.counter };
  }
}`
    }
  ]
};

const springBootCode = {
  "competing-consumers": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Component
public class OrderEventsListener {

    private final OrderService orders;

    public OrderEventsListener(OrderService orders) {
        this.orders = orders;
    }

    // Every instance joins the same consumer group, so Kafka splits partitions between them.
    @KafkaListener(topics = "orders", groupId = "order-processor", concurrency = "3")
    public void onOrder(ConsumerRecord<String, OrderPlaced> record, Acknowledgment ack) {
        orders.process(record.value());
        ack.acknowledge(); // commit only after the work succeeds
    }
}`
    }
  ],
  "strangler-fig": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@RestController
@RequestMapping("/api")
public class StranglerFacadeController {

    private final RestClient legacy = RestClient.create("http://legacy-monolith:8080");
    private final RestClient billing = RestClient.create("http://billing-service:8080");
    private final FeatureFlags flags;

    public StranglerFacadeController(FeatureFlags flags) {
        this.flags = flags;
    }

    // Migrated paths go to the new service. Everything else still reaches the monolith.
    @GetMapping("/invoices/**")
    public ResponseEntity<String> invoices(HttpServletRequest request) {
        RestClient target = flags.isEnabled("billing-migrated") ? billing : legacy;
        String body = target.get()
                .uri(request.getRequestURI().substring("/api".length()))
                .retrieve()
                .body(String.class);
        return ResponseEntity.ok(body);
    }
}`
    }
  ],
  "transactional-outbox": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: `@Service
public class OrderService {

    private final OrderRepository orders;
    private final OutboxRepository outbox;
    private final ObjectMapper mapper;

    public OrderService(OrderRepository orders, OutboxRepository outbox, ObjectMapper mapper) {
        this.orders = orders;
        this.outbox = outbox;
        this.mapper = mapper;
    }

    // The order and its event are written in one local transaction, so they succeed or fail together.
    @Transactional
    public void placeOrder(Order order) throws JsonProcessingException {
        orders.save(order);
        outbox.save(new OutboxEvent("order-placed", order.getId(),
                mapper.writeValueAsString(order)));
    }
}

@Component
public class OutboxRelay {

    private final OutboxRepository outbox;
    private final KafkaTemplate<String, String> kafka;

    public OutboxRelay(OutboxRepository outbox, KafkaTemplate<String, String> kafka) {
        this.outbox = outbox;
        this.kafka = kafka;
    }

    // Poll unsent events, publish them, and mark them sent. Consumers must be idempotent.
    @Scheduled(fixedDelay = 1000)
    @Transactional
    public void relay() {
        for (OutboxEvent event : outbox.findTop100BySentFalseOrderByIdAsc()) {
            kafka.send("orders", event.getAggregateId(), event.getPayload()).join();
            event.markSent();
        }
    }
}`
    }
  ]
};

const cacheStrategyCode = {
  "read-through": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: [`@Configuration
public class ProductCacheConfig {

    // The loader runs on a miss. The application only calls productCache.get(id).
    @Bean
    public LoadingCache<String, Product> productCache(ProductRepository repository) {
        return Caffeine.newBuilder()
                .maximumSize(10_000)
                .expireAfterWrite(Duration.ofMinutes(10))
                .build(id -> repository.findById(id).orElseThrow());
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
# The cache size and the 10-minute TTL are set in ProductCacheConfig, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-read-through</artifactId>
    <version>1.0.0</version>
    <name>product-read-through</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- In-process cache with a loader (LoadingCache) -->
        <dependency>
            <groupId>com.github.ben-manes.caffeine</groupId>
            <artifactId>caffeine</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Configuration
public class ProductCacheConfig {

    // Async loader: on a miss the cache calls the reactive repository and stores the future.
    @Bean
    public AsyncLoadingCache<String, Product> productCache(ProductRepository repository) {
        return Caffeine.newBuilder()
                .maximumSize(10_000)
                .expireAfterWrite(Duration.ofMinutes(10))
                .buildAsync((id, executor) -> repository.findById(id).toFuture());
    }
}

@Service
public class ProductService {

    private final AsyncLoadingCache<String, Product> productCache;

    public ProductService(AsyncLoadingCache<String, Product> productCache) {
        this.productCache = productCache;
    }

    // Callers ask the cache only. A miss is loaded through the loader above.
    public Mono<Product> getProduct(String id) {
        return Mono.fromFuture(productCache.get(id));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
# The cache size and the 10-minute TTL are set in ProductCacheConfig, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-read-through-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-read-through-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductRepository (R2DBC, non-blocking SQL) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- In-process async cache with a loader (AsyncLoadingCache) -->
        <dependency>
            <groupId>com.github.ben-manes.caffeine</groupId>
            <artifactId>caffeine</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: [`public sealed class ProductReadThrough(AppDbContext db, IMemoryCache cache)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);

    // The loader is defined once. Callers never query the database for reads.
    public Task<Product?> GetProductAsync(string id) =>
        cache.GetOrCreateAsync("product:" + id, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = Ttl;
            return await db.Products.FindAsync(id);
        });
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext. IMemoryCache comes with the web SDK. -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ["**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`."]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: [`import { LRUCache } from 'lru-cache';
import { Pool } from 'pg';

interface Product { id: string; name: string; price: number; }

const db = new Pool({ connectionString: process.env.DATABASE_URL });

// The loader is set once, with the cache. Callers ask for a product and never query the database.
const products = new LRUCache<string, Product>({
  max: 10_000,
  ttl: 10 * 60 * 1000,
  fetchMethod: async (id: string) => {
    const { rows } = await db.query('SELECT id, name, price FROM products WHERE id = $1', [id]);
    return rows[0];  // undefined when the product does not exist
  }
});

export function getProduct(id: string): Promise<Product | undefined> {
  return products.fetch(id);
}`, `// file: package.json
{
  "name": "product-read-through",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-read-through.js"
  },
  "dependencies": {
    "lru-cache": "^11.0.2",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ["The `package.json` lists the dependencies. Run `npm install`, then `npm run build`."]
    }
  ],
  "write-through": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: [`@Service
public class PriceService {

    private final ProductRepository repository;
    private final RedisTemplate<String, Product> redis;

    public PriceService(ProductRepository repository, RedisTemplate<String, Product> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    public Product updatePrice(String id, BigDecimal price) {
        Product product = repository.findById(id).orElseThrow();
        product.setPrice(price);
        Product saved = repository.save(product);                                  // 1. database first
        redis.opsForValue().set("product:" + id, saved, Duration.ofMinutes(10));   // 2. then the cache
        return saved;
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379
  jpa:
    open-in-view: false`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-through</artifactId>
    <version>1.0.0</version>
    <name>product-write-through</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- RedisTemplate for the cache write -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Service
public class PriceService {

    private final ProductRepository repository;                    // R2DBC
    private final ReactiveRedisTemplate<String, Product> redis;

    public PriceService(ProductRepository repository, ReactiveRedisTemplate<String, Product> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    public Mono<Product> updatePrice(String id, BigDecimal price) {
        return repository.findById(id)
                .switchIfEmpty(Mono.error(new NoSuchElementException("product not found: " + id)))
                .flatMap(product -> {
                    product.setPrice(price);
                    return repository.save(product);                          // 1. database first
                })
                .flatMap(saved -> redis.opsForValue()
                        .set("product:" + saved.getId(), saved, Duration.ofMinutes(10))   // 2. then the cache
                        .thenReturn(saved));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-through-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-write-through-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- ReactiveRedisTemplate for the cache write -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: [`public sealed class PriceService(AppDbContext db, IConnectionMultiplexer redis)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    private readonly IDatabase _cache = redis.GetDatabase();

    public async Task<Product> UpdatePriceAsync(string id, decimal price)
    {
        Product product = await db.Products.FindAsync(id) ?? throw new KeyNotFoundException(id);
        product.Price = price;
        await db.SaveChangesAsync();                                  // 1. database first
        await _cache.StringSetAsync("product:" + id,                  // 2. then the cache
            JsonSerializer.Serialize(product), Ttl);
        return product;
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />

    <!-- IConnectionMultiplexer from StackExchange.Redis -->
    <PackageReference Include="StackExchange.Redis" Version="2.8.16" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets",
    "Redis": "localhost:6379"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ["**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`."]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: [`import Redis from 'ioredis';
import { Pool } from 'pg';

interface Product { id: string; name: string; price: number; }

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TTL_SECONDS = 600;

export async function updatePrice(id: string, price: number): Promise<Product> {
  // 1. Database first. RETURNING gives back the row that was written.
  const { rows } = await db.query(
    'UPDATE products SET price = $2 WHERE id = $1 RETURNING id, name, price', [id, price]);
  const product: Product | undefined = rows[0];
  if (product === undefined) throw new Error('product not found: ' + id);

  // 2. Then the cache, so the next read sees the new price.
  await redis.set('product:' + id, JSON.stringify(product), 'EX', TTL_SECONDS);
  return product;
}`, `// file: package.json
{
  "name": "product-write-through",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-write-through.js"
  },
  "dependencies": {
    "ioredis": "^5.4.1",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ["The `package.json` lists the dependencies. Run `npm install`, then `npm run build`."]
    }
  ],
  "write-behind": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: [`@Service
public class ViewCounterService {

    private final Map<String, LongAdder> pending = new ConcurrentHashMap<>();
    private final ProductStatsRepository repository;

    public ViewCounterService(ProductStatsRepository repository) {
        this.repository = repository;
    }

    // Write path: update memory and return at once.
    public void recordView(String productId) {
        pending.computeIfAbsent(productId, id -> new LongAdder()).increment();
    }

    // Flush path: every 5 seconds, write each batch to the database.
    // The application class needs @EnableScheduling.
    @Scheduled(fixedDelay = 5000)
    public void flush() {
        pending.forEach((id, counter) -> {
            long delta = counter.sumThenReset();
            if (delta == 0) return;
            try {
                repository.addViews(id, delta);
            } catch (RuntimeException ex) {
                counter.add(delta);   // put the batch back and retry on the next flush
            }
        });
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
# The 5-second flush interval is set in ViewCounterService, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-behind</artifactId>
    <version>1.0.0</version>
    <name>product-write-behind</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductStatsRepository (JPA). @Scheduled comes with the core starter. -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Service
public class ViewCounterService {

    private final Map<String, LongAdder> pending = new ConcurrentHashMap<>();
    private final ProductStatsRepository repository;   // R2DBC

    public ViewCounterService(ProductStatsRepository repository) {
        this.repository = repository;
    }

    // Write path: update memory and return at once.
    public void recordView(String productId) {
        pending.computeIfAbsent(productId, id -> new LongAdder()).increment();
    }

    // Flush path: every 5 seconds, take each batch and write it without blocking.
    // The application class needs @EnableScheduling.
    @Scheduled(fixedDelay = 5000)
    public void flush() {
        Map<String, Long> batch = new HashMap<>();
        pending.forEach((id, counter) -> {
            long delta = counter.sumThenReset();
            if (delta > 0) batch.put(id, delta);
        });

        Flux.fromIterable(batch.entrySet())
                .flatMap(entry -> repository.addViews(entry.getKey(), entry.getValue())
                        .onErrorResume(ex -> {
                            // Put the batch back and retry on the next flush.
                            pending.computeIfAbsent(entry.getKey(), id -> new LongAdder()).add(entry.getValue());
                            return Mono.empty();
                        }))
                .subscribe();
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
# The 5-second flush interval is set in ViewCounterService, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-behind-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-write-behind-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductStatsRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: [`public sealed class ViewCounter(IServiceScopeFactory scopes) : BackgroundService
{
    private readonly ConcurrentDictionary<string, long> _pending = new();

    // Write path: update memory and return at once.
    public void RecordView(string productId) =>
        _pending.AddOrUpdate(productId, 1, (_, count) => count + 1);

    // Flush path: every 5 seconds, write each batch to the database.
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (await timer.WaitForNextTickAsync(stoppingToken))
            await FlushAsync();
    }

    private async Task FlushAsync()
    {
        foreach (string id in _pending.Keys.ToArray())
        {
            if (!_pending.TryRemove(id, out long delta)) continue;
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                await db.Database.ExecuteSqlInterpolatedAsync(
                    $"UPDATE product_stats SET views = views + {delta} WHERE product_id = {id}");
            }
            catch
            {
                // Put the batch back and retry on the next flush.
                _pending.AddOrUpdate(id, delta, (_, count) => count + delta);
            }
        }
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext. BackgroundService comes with the web SDK. -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ["**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`."]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: [`import { Pool } from 'pg';

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const pending = new Map<string, number>();

// Write path: update memory and return at once.
export function recordView(productId: string): void {
  pending.set(productId, (pending.get(productId) ?? 0) + 1);
}

// Flush path: every 5 seconds, write each batch to the database.
setInterval(() => { void flush(); }, 5000);

async function flush(): Promise<void> {
  // Take the batch out first, so views recorded during the flush go into the next one.
  const batch = [...pending];
  pending.clear();
  for (const [id, delta] of batch) {
    try {
      await db.query('UPDATE product_stats SET views = views + $2 WHERE product_id = $1', [id, delta]);
    } catch {
      pending.set(id, (pending.get(id) ?? 0) + delta);  // put the batch back for the next flush
    }
  }
}`, `// file: package.json
{
  "name": "product-write-behind",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-write-behind.js"
  },
  "dependencies": {
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ["The `package.json` lists the dependencies. Flush the pending batch on shutdown too, or the last few seconds are lost."]
    }
  ],
  "write-around": [
    {
      label: "Spring Boot (Java)",
      language: "java",
      code: [`@Service
public class OrderArchiveService {

    private final OrderRepository repository;

    public OrderArchiveService(OrderRepository repository) {
        this.repository = repository;
    }

    // Write-around: the write goes to the database only. The cache is not touched.
    public Order archive(Order order) {
        return repository.save(order);
    }

    // Reads fill the cache on demand, as in cache-aside.
    // The application class needs @EnableCaching.
    @Cacheable(value = "orders", key = "#id")
    public Order getOrder(String id) {
        return repository.findById(id).orElseThrow();
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
  cache:
    type: redis
    redis:
      time-to-live: 10m
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>order-archive</artifactId>
    <version>1.0.0</version>
    <name>order-archive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- OrderRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- @Cacheable on reads, backed by Redis -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-cache</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: "Spring WebFlux (Java)",
      language: "java",
      code: [`@Service
public class OrderArchiveService {

    private final OrderRepository repository;                   // R2DBC
    private final ReactiveRedisTemplate<String, Order> redis;

    public OrderArchiveService(OrderRepository repository, ReactiveRedisTemplate<String, Order> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    // Write-around: the write goes to the database only. The cache is not touched.
    public Mono<Order> archive(Order order) {
        return repository.save(order);
    }

    // Reads fill the cache on demand, as in cache-aside.
    public Mono<Order> getOrder(String id) {
        String key = "order:" + id;
        return redis.opsForValue().get(key)
                .switchIfEmpty(repository.findById(id)
                        .flatMap(order -> redis.opsForValue()
                                .set(key, order, Duration.ofMinutes(10))
                                .thenReturn(order)));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>order-archive-reactive</artifactId>
    <version>1.0.0</version>
    <name>order-archive-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- OrderRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- ReactiveRedisTemplate for the cache read -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: ".NET (C#)",
      language: "csharp",
      code: [`public sealed class OrderArchiveService(AppDbContext db, IConnectionMultiplexer redis)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    private readonly IDatabase _cache = redis.GetDatabase();

    // Write-around: the write goes to the database only. The cache is not touched.
    public async Task<Order> ArchiveAsync(Order order)
    {
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return order;
    }

    // Reads fill the cache on demand, as in cache-aside.
    public async Task<Order?> GetOrderAsync(string id)
    {
        string key = "order:" + id;
        RedisValue cached = await _cache.StringGetAsync(key);
        if (cached.HasValue)
            return JsonSerializer.Deserialize<Order>(cached.ToString());

        Order? order = await db.Orders.FindAsync(id);
        if (order is not null)
            await _cache.StringSetAsync(key, JsonSerializer.Serialize(order), Ttl);
        return order;
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />

    <!-- IConnectionMultiplexer from StackExchange.Redis -->
    <PackageReference Include="StackExchange.Redis" Version="2.8.16" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets",
    "Redis": "localhost:6379"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ["**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`."]
    },
    {
      label: "Node.js (TypeScript)",
      language: "typescript",
      code: [`import Redis from 'ioredis';
import { Pool } from 'pg';

interface Order { id: string; customerId: string; total: number; }

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TTL_SECONDS = 600;

// Write-around: the write goes to the database only. The cache is not touched.
export async function archiveOrder(order: Order): Promise<void> {
  await db.query('INSERT INTO orders (id, customer_id, total) VALUES ($1, $2, $3)',
    [order.id, order.customerId, order.total]);
}

// Reads fill the cache on demand, as in cache-aside.
export async function getOrder(id: string): Promise<Order | null> {
  const key = 'order:' + id;
  const cached = await redis.get(key);
  if (cached !== null) return JSON.parse(cached) as Order;

  const { rows } = await db.query(
    'SELECT id, customer_id AS "customerId", total FROM orders WHERE id = $1', [id]);
  const order: Order | null = rows[0] ?? null;
  if (order !== null) await redis.set(key, JSON.stringify(order), 'EX', TTL_SECONDS);
  return order;
}`, `// file: package.json
{
  "name": "order-archive",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/order-archive.js"
  },
  "dependencies": {
    "ioredis": "^5.4.1",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ["The `package.json` lists the dependencies. Run `npm install`, then `npm run build`."]
    }
  ]
};

const healthChecksCode = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ProductCache.java",
        code: `package com.example.shop;

import java.math.BigDecimal;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class ProductCache {

    private static final Logger log = LoggerFactory.getLogger(ProductCache.class);

    public record Product(long id, String name, BigDecimal price) {}

    private final JdbcTemplate jdbc;
    private final Map<Long, Product> byId = new ConcurrentHashMap<>();
    private volatile boolean warm;

    public ProductCache(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean isWarm() {
        return warm;
    }

    public Product find(long id) {
        return byId.get(id);
    }

    // Load on a separate thread, so the app answers liveness while it warms up.
    @EventListener(ApplicationReadyEvent.class)
    public void startWarmUp() {
        new Thread(this::load, "cache-warm-up").start();
    }

    private void load() {
        try {
            jdbc.query("SELECT id, name, price FROM product",
                            (rs, row) -> new Product(rs.getLong("id"),
                                    rs.getString("name"),
                                    rs.getBigDecimal("price")))
                    .forEach(p -> byId.put(p.id(), p));
            warm = true;
        } catch (RuntimeException ex) {
            // Stays not ready, so the platform keeps this pod out of rotation. Add retry with backoff here.
            log.error("Cache warm-up failed", ex);
        }
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/WarmCacheHealthIndicator.java",
        code: `package com.example.shop;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

@Component("warmCache")
public class WarmCacheHealthIndicator implements HealthIndicator {

    private final ProductCache cache;

    public WarmCacheHealthIndicator(ProductCache cache) {
        this.cache = cache;
    }

    @Override
    public Health health() {
        return cache.isWarm()
                ? Health.up().build()
                : Health.down().withDetail("warming", true).build();
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `server:
  shutdown: graceful                  # after SIGTERM, finish in-flight requests before exiting
spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s
  datasource:
    url: jdbc:postgresql://db:5432/shop
    username: shop
    password: \${DB_PASSWORD}
    hikari:
      connection-timeout: 1000        # a database check that cannot get a connection in 1 s reports DOWN

management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      probes:
        enabled: true                 # /actuator/health/liveness and /actuator/health/readiness
      group:
        liveness:
          include: livenessState      # no dependencies, so a database outage never restarts the pod
        readiness:
          include: readinessState,db,warmCache`
      }
    ],
    notes: [
      "Spring marks readiness as REFUSING_TRAFFIC when shutdown starts, so the pod leaves rotation before it stops. Check it with `curl localhost:8080/actuator/health/readiness`.",
      "The `db` contributor is Spring Boot's built-in DataSource check. Only the readiness group includes it, so a database outage removes the pod from rotation and does not restart it."
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ProductCache.java",
        code: `package com.example.shop;

import java.math.BigDecimal;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;

@Component
public class ProductCache {

    private static final Logger log = LoggerFactory.getLogger(ProductCache.class);

    public record Product(long id, String name, BigDecimal price) {}

    private final DatabaseClient db;
    private final Map<Long, Product> byId = new ConcurrentHashMap<>();
    private final AtomicBoolean warm = new AtomicBoolean(false);

    public ProductCache(DatabaseClient db) {
        this.db = db;
    }

    public boolean isWarm() {
        return warm.get();
    }

    public Product find(long id) {
        return byId.get(id);
    }

    // Runs after the app starts, so liveness passes while readiness waits for the first load.
    @EventListener(ApplicationReadyEvent.class)
    public void warmUp() {
        db.sql("SELECT id, name, price FROM product")
                .map((row, meta) -> new Product(
                        row.get("id", Long.class),
                        row.get("name", String.class),
                        row.get("price", BigDecimal.class)))
                .all()
                .doOnNext(p -> byId.put(p.id(), p))
                .doOnComplete(() -> warm.set(true))
                .doOnError(e -> log.error("Cache warm-up failed; instance stays out of rotation", e))
                .subscribe();
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/DatabaseReadinessIndicator.java",
        code: `package com.example.shop;

import java.time.Duration;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.ReactiveHealthIndicator;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component("database")
public class DatabaseReadinessIndicator implements ReactiveHealthIndicator {

    private final DatabaseClient db;

    public DatabaseReadinessIndicator(DatabaseClient db) {
        this.db = db;
    }

    @Override
    public Mono<Health> health() {
        // Bounded: a slow database is reported as DOWN instead of hanging the probe.
        return db.sql("SELECT 1")
                .fetch()
                .one()
                .map(row -> Health.up().build())
                .timeout(Duration.ofMillis(500))
                .onErrorResume(ex -> Mono.just(Health.down().withException(ex).build()));
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/WarmCacheHealthIndicator.java",
        code: `package com.example.shop;

import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.ReactiveHealthIndicator;
import org.springframework.stereotype.Component;
import reactor.core.publisher.Mono;

@Component("warmCache")
public class WarmCacheHealthIndicator implements ReactiveHealthIndicator {

    private final ProductCache cache;

    public WarmCacheHealthIndicator(ProductCache cache) {
        this.cache = cache;
    }

    @Override
    public Mono<Health> health() {
        return Mono.fromSupplier(() -> cache.isWarm()
                ? Health.up().build()
                : Health.down().withDetail("warming", true).build());
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `server:
  shutdown: graceful
spring:
  lifecycle:
    timeout-per-shutdown-phase: 20s
  r2dbc:
    url: r2dbc:postgresql://db:5432/shop
    username: shop
    password: \${DB_PASSWORD}
    pool:
      max-acquire-time: 1s            # no connection within 1 s counts as a failed check

management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      probes:
        enabled: true
      group:
        liveness:
          include: livenessState
        readiness:
          include: readinessState,database,warmCache`
      }
    ],
    notes: [
      "The same probes work under WebFlux. The handlers are reactive, so a slow check never blocks a request thread.",
      "Only the readiness group includes `database` and `warmCache`. Liveness checks only the process."
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    files: [
      {
        name: "Program.cs",
        code: `using Microsoft.Extensions.Diagnostics.HealthChecks;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(20));
builder.Services.AddNpgsqlDataSource(builder.Configuration.GetConnectionString("Shop")!);
builder.Services.AddSingleton<ProductCache>();
builder.Services.AddHostedService<CacheWarmUpService>();

builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database", tags: new[] { "ready" }, timeout: TimeSpan.FromMilliseconds(500))
    .AddCheck<TrafficReadinessCheck>("traffic", tags: new[] { "ready" }, timeout: TimeSpan.FromSeconds(2));

var app = builder.Build();

// Liveness: no checks run, so a response at all means the process is alive.
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });

// Readiness: only checks tagged "ready" decide whether traffic is routed here.
app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});

app.MapGet("/products/{id:long}", (long id, ProductCache cache) =>
    cache.Find(id) is { } product ? Results.Ok(product) : Results.NotFound());

app.Run();`
      },
      {
        name: "ProductCache.cs",
        code: `using System.Collections.Concurrent;
using Npgsql;

public sealed record Product(long Id, string Name, decimal Price);

public sealed class ProductCache
{
    private readonly ConcurrentDictionary<long, Product> _products = new();
    private volatile bool _warm;

    public bool IsWarm => _warm;

    public Product? Find(long id) => _products.TryGetValue(id, out var product) ? product : null;

    public async Task LoadAsync(NpgsqlDataSource db, CancellationToken ct)
    {
        await using var cmd = db.CreateCommand("SELECT id, name, price FROM product");
        await using var reader = await cmd.ExecuteReaderAsync(ct);

        while (await reader.ReadAsync(ct))
        {
            var product = new Product(reader.GetInt64(0), reader.GetString(1), reader.GetDecimal(2));
            _products[product.Id] = product;
        }

        _warm = true;
    }
}`
      },
      {
        name: "CacheWarmUpService.cs",
        code: `using Npgsql;

// Runs after the host starts, so liveness passes while readiness waits for the first load.
public sealed class CacheWarmUpService(
    ProductCache cache,
    NpgsqlDataSource db,
    ILogger<CacheWarmUpService> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await cache.LoadAsync(db, stoppingToken);
            log.LogInformation("Product cache is warm");
        }
        catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
        {
            // Stays not ready, so the platform keeps this pod out of rotation. Add retry with backoff here.
            log.LogError(ex, "Cache warm-up failed");
        }
    }
}`
      },
      {
        name: "DatabaseHealthCheck.cs",
        code: `using Microsoft.Extensions.Diagnostics.HealthChecks;
using Npgsql;

public sealed class DatabaseHealthCheck(NpgsqlDataSource db) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken ct = default)
    {
        try
        {
            // The check timeout cancels ct, so a slow database fails the check instead of hanging it.
            await using var cmd = db.CreateCommand("SELECT 1");
            await cmd.ExecuteScalarAsync(ct);
            return HealthCheckResult.Healthy();
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("database unreachable", ex);
        }
    }
}`
      },
      {
        name: "TrafficReadinessCheck.cs",
        code: `using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;

public sealed class TrafficReadinessCheck(ProductCache cache, IHostApplicationLifetime lifetime)
    : IHealthCheck
{
    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken ct = default)
    {
        // The host signals shutdown before it stops the web server, so the pod leaves rotation first.
        if (lifetime.ApplicationStopping.IsCancellationRequested)
            return Task.FromResult(HealthCheckResult.Unhealthy("shutting down"));

        if (!cache.IsWarm)
            return Task.FromResult(HealthCheckResult.Unhealthy("cache warming"));

        return Task.FromResult(HealthCheckResult.Healthy("accepting traffic"));
    }
}`
      },
      {
        name: "appsettings.json",
        lang: "json",
        code: `{
  "ConnectionStrings": {
    "Shop": "Host=db;Database=shop;Username=shop"
  },
  "Logging": {
    "LogLevel": { "Default": "Information" }
  }
}`
      }
    ],
    notes: [
      "Packages: `Npgsql.DependencyInjection` for `AddNpgsqlDataSource`. Set the database password through the environment (`ConnectionStrings__Shop`), not in `appsettings.json`.",
      "Check it with `curl -i localhost:8080/health/ready`. A 503 means at least one ready check failed. Add a custom `ResponseWriter` if you want the reasons in the body."
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    files: [
      {
        name: "src/db.ts",
        code: `import { Pool } from 'pg';

// connectionTimeoutMillis bounds the readiness database check: no connection in 1 s means not ready.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 1000
});`
      },
      {
        name: "src/cache.ts",
        code: `import { pool } from './db';

export interface Product {
  id: number;
  name: string;
  price: string; // pg returns numeric columns as strings
}

const products = new Map<number, Product>();
let warm = false;

export const isWarm = (): boolean => warm;

export const getProduct = (id: number): Product | undefined => products.get(id);

export async function warmUp(): Promise<void> {
  const { rows } = await pool.query<Product>('SELECT id, name, price FROM product');
  for (const row of rows) {
    products.set(row.id, row);
  }
  warm = true;
}`
      },
      {
        name: "src/health.ts",
        code: `import { pool } from './db';
import { isWarm } from './cache';

// Set during shutdown so readiness fails and the load balancer stops sending new requests.
export const state = { draining: false };

// Fails the check if the work takes longer than the limit, so a slow database cannot hang the probe.
export function withTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

// Returns null when the instance is ready, or the reason it is not.
export async function readinessProblem(): Promise<string | null> {
  if (state.draining) return 'shutting down';
  if (!isWarm()) return 'cache warming';
  try {
    await withTimeout(pool.query('SELECT 1'), 500, 'database check timed out');
    return null;
  } catch (err) {
    return (err as Error).message;
  }
}`
      },
      {
        name: "src/server.ts",
        code: `import Fastify from 'fastify';
import { pool } from './db';
import { getProduct, warmUp } from './cache';
import { readinessProblem, state } from './health';

const app = Fastify({ logger: true });

// Liveness: no dependencies, so a database outage never restarts the process.
app.get('/health/live', async () => ({ status: 'alive' }));

// Readiness: fails during warm-up and shutdown, so traffic moves to other instances.
app.get('/health/ready', async (_req, reply) => {
  const reason = await readinessProblem();
  if (reason === null) return { status: 'ready' };
  return reply.code(503).send({ status: 'not ready', reason });
});

app.get('/products/:id', async (req, reply) => {
  const { id } = req.params as { id: string };
  const product = getProduct(Number(id));
  return product ?? reply.code(404).send({ error: 'not found' });
});

// Graceful shutdown: fail readiness first, let the load balancer notice, then finish in-flight work.
process.on('SIGTERM', async () => {
  state.draining = true;
  await new Promise(resolve => setTimeout(resolve, 5000));
  await app.close();
  await pool.end();
  process.exit(0);
});

async function main(): Promise<void> {
  await app.listen({ port: 8080, host: '0.0.0.0' });
  // Warm up in the background: the server is already live, and readiness stays 503 until this finishes.
  warmUp().catch(err => app.log.error(err, 'cache warm-up failed; instance stays out of rotation'));
}

main();`
      }
    ],
    notes: [
      "Packages: `npm install fastify pg`, plus `typescript` and `@types/pg` for the build. Set `DATABASE_URL` in the environment.",
      "Warm-up that fails leaves the instance out of rotation. Add retry with backoff in `warmUp` if a restart is not the right response."
    ]
  }
];

const distributedTracingCode = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    files: [
      {
        name: "src/main/java/com/example/checkout/CheckoutApplication.java",
        code: `package com.example.checkout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CheckoutApplication {

    public static void main(String[] args) {
        SpringApplication.run(CheckoutApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutRequest.java",
        code: `package com.example.checkout;

import java.math.BigDecimal;
import java.util.List;

public record CheckoutRequest(String customerId, List<Item> items) {

    public record Item(String sku, int quantity, BigDecimal unitPrice) {}
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutController.java",
        code: `package com.example.checkout;

import io.micrometer.tracing.Span;
import io.micrometer.tracing.Tracer;
import java.math.BigDecimal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CheckoutController {

    private static final Logger log = LoggerFactory.getLogger(CheckoutController.class);

    private final Tracer tracer;
    private final PaymentClient payments;

    public CheckoutController(Tracer tracer, PaymentClient payments) {
        this.tracer = tracer;
        this.payments = payments;
    }

    @PostMapping("/checkout")
    public PaymentClient.ChargeResponse checkout(@RequestBody CheckoutRequest request) {
        // The server span already exists: Spring opened it from the inbound traceparent header.
        BigDecimal total = calculateTotal(request);

        // The log line carries traceId and spanId through the logging pattern in application.yml.
        log.info("charging customer {} for {}", request.customerId(), total);

        // The RestClient adds traceparent to this outgoing call, so payments joins the same trace.
        return payments.charge(new PaymentClient.ChargeRequest(request.customerId(), total));
    }

    private BigDecimal calculateTotal(CheckoutRequest request) {
        // A child span for local work, so the waterfall shows how long the calculation took.
        Span span = tracer.nextSpan().name("calculate-total").start();
        try (Tracer.SpanInScope ignored = tracer.withSpan(span)) {
            span.tag("order.items", String.valueOf(request.items().size()));
            return request.items().stream()
                    .map(item -> item.unitPrice().multiply(BigDecimal.valueOf(item.quantity())))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        } catch (RuntimeException ex) {
            span.error(ex);
            throw ex;
        } finally {
            span.end();
        }
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/PaymentClient.java",
        code: `package com.example.checkout;

import java.math.BigDecimal;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class PaymentClient {

    public record ChargeRequest(String customerId, BigDecimal amount) {}

    public record ChargeResponse(String status) {}

    private final RestClient restClient;

    // The RestClient.Builder comes from Spring. Its observation support adds traceparent to every call.
    public PaymentClient(RestClient.Builder builder) {
        this.restClient = builder.baseUrl("http://payments:8080").build();
    }

    public ChargeResponse charge(ChargeRequest request) {
        return restClient.post()
                .uri("/payments")
                .body(request)
                .retrieve()
                .body(ChargeResponse.class);
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `spring:
  application:
    name: checkout
management:
  tracing:
    sampling:
      probability: 0.1               # keep 10% of new traces; a sampled parent always stays sampled
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces
logging:
  pattern:
    # Adds the service name, traceId and spanId to every log line.
    level: "%5p [\${spring.application.name:},%X{traceId:-},%X{spanId:-}]"`
      }
    ],
    notes: [
      "Dependencies: `spring-boot-starter-web`, `spring-boot-starter-actuator`, `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp`.",
      'Test the join with `curl -X POST localhost:8080/checkout -H "traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" -H "content-type: application/json" -d \'{"customerId":"c1","items":[]}\'`. The logs and the backend should show the trace ID from the header.'
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    files: [
      {
        name: "src/main/java/com/example/checkout/CheckoutApplication.java",
        code: `package com.example.checkout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CheckoutApplication {

    public static void main(String[] args) {
        SpringApplication.run(CheckoutApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutRequest.java",
        code: `package com.example.checkout;

import java.math.BigDecimal;
import java.util.List;

public record CheckoutRequest(String customerId, List<Item> items) {

    public record Item(String sku, int quantity, BigDecimal unitPrice) {}
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutController.java",
        code: `package com.example.checkout;

import io.micrometer.observation.Observation;
import io.micrometer.observation.ObservationRegistry;
import java.math.BigDecimal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
public class CheckoutController {

    private static final Logger log = LoggerFactory.getLogger(CheckoutController.class);

    private final ObservationRegistry registry;
    private final PaymentClient payments;

    public CheckoutController(ObservationRegistry registry, PaymentClient payments) {
        this.registry = registry;
        this.payments = payments;
    }

    @PostMapping("/checkout")
    public Mono<PaymentClient.ChargeResponse> checkout(@RequestBody CheckoutRequest request) {
        // An observation is a span under the active trace. It works inside reactive code, where
        // a thread-bound span would not follow the request across threads.
        BigDecimal total = Observation.createNotStarted("calculate-total", registry)
                .lowCardinalityKeyValue("order.items", String.valueOf(request.items().size()))
                .observe(() -> sum(request));

        log.info("charging customer {} for {}", request.customerId(), total);

        // The WebClient adds traceparent to this outgoing call, so payments joins the same trace.
        return payments.charge(new PaymentClient.ChargeRequest(request.customerId(), total));
    }

    private static BigDecimal sum(CheckoutRequest request) {
        return request.items().stream()
                .map(item -> item.unitPrice().multiply(BigDecimal.valueOf(item.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/PaymentClient.java",
        code: `package com.example.checkout;

import java.math.BigDecimal;
import java.time.Duration;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
public class PaymentClient {

    public record ChargeRequest(String customerId, BigDecimal amount) {}

    public record ChargeResponse(String status) {}

    private final WebClient webClient;

    // The WebClient.Builder comes from Spring. Its observation support adds traceparent to every call.
    public PaymentClient(WebClient.Builder builder) {
        this.webClient = builder.baseUrl("http://payments:8080").build();
    }

    public Mono<ChargeResponse> charge(ChargeRequest request) {
        return webClient.post()
                .uri("/payments")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(ChargeResponse.class)
                .timeout(Duration.ofSeconds(2));
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `spring:
  application:
    name: checkout
  reactor:
    context-propagation: auto        # copies traceId into MDC on every reactive thread hop
management:
  tracing:
    sampling:
      probability: 0.1
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces
logging:
  pattern:
    level: "%5p [\${spring.application.name:},%X{traceId:-},%X{spanId:-}]"`
      }
    ],
    notes: [
      "Without `spring.reactor.context-propagation: auto`, the MDC is empty on most log lines, because reactive code switches threads. Context propagation keeps the trace ID on each log line.",
      "Dependencies: `spring-boot-starter-webflux`, `spring-boot-starter-actuator`, `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp`."
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    files: [
      {
        name: "Program.cs",
        code: `using OpenTelemetry.Exporter;
using OpenTelemetry.Logs;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);

var samplingRatio = builder.Configuration.GetValue("Tracing:SamplingRatio", 0.1);

builder.Services.AddOpenTelemetry()
    .ConfigureResource(resource => resource.AddService("checkout"))
    .WithTracing(tracing => tracing
        .AddSource(CheckoutTracing.SourceName)
        // A sampled parent always stays sampled. New traces are sampled at the configured ratio.
        .SetSampler(new ParentBasedSampler(new TraceIdRatioBasedSampler(samplingRatio)))
        // Reads and writes the traceparent header on inbound and outbound HTTP calls.
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddOtlpExporter());   // endpoint from OTEL_EXPORTER_OTLP_ENDPOINT

// Log records carry the current TraceId and SpanId automatically.
builder.Logging.AddOpenTelemetry(logging => logging.IncludeFormattedMessage = true);

builder.Services.AddHttpClient<PaymentClient>(client =>
    client.BaseAddress = new Uri("http://payments:8080"));

var app = builder.Build();

app.MapPost("/checkout", async (CheckoutRequest request, PaymentClient payments, ILogger<Program> log) =>
{
    // A child span for local work, so the waterfall shows how long the calculation took.
    decimal total;
    using (var activity = CheckoutTracing.Source.StartActivity("calculate-total"))
    {
        total = request.Items.Sum(item => item.UnitPrice * item.Quantity);
        activity?.SetTag("order.items", request.Items.Count);
    }

    log.LogInformation("Charging customer {CustomerId} for {Total}", request.CustomerId, total);

    // The typed HttpClient sends traceparent, so payments joins the same trace.
    var response = await payments.ChargeAsync(request.CustomerId, total);
    return Results.Ok(response);
});

app.Run();`
      },
      {
        name: "CheckoutTracing.cs",
        code: `using System.Diagnostics;

public static class CheckoutTracing
{
    public const string SourceName = "Checkout";

    // Spans created from this source are exported with the rest of the request trace.
    public static readonly ActivitySource Source = new(SourceName);
}`
      },
      {
        name: "CheckoutRequest.cs",
        code: `public sealed record CheckoutRequest(string CustomerId, List<CartItem> Items);

public sealed record CartItem(string Sku, int Quantity, decimal UnitPrice);`
      },
      {
        name: "PaymentClient.cs",
        code: `using System.Net.Http.Json;

public sealed record ChargeResponse(string Status);

public sealed class PaymentClient(HttpClient http)
{
    public async Task<ChargeResponse?> ChargeAsync(
        string customerId, decimal amount, CancellationToken ct = default)
    {
        // The HttpClient instrumentation adds the traceparent header to this call.
        using var response = await http.PostAsJsonAsync("/payments", new { customerId, amount }, ct);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<ChargeResponse>(ct);
    }
}`
      },
      {
        name: "appsettings.json",
        lang: "json",
        code: `{
  "Tracing": { "SamplingRatio": 0.1 },
  "Logging": {
    "LogLevel": { "Default": "Information" }
  }
}`
      }
    ],
    notes: [
      "Packages: `OpenTelemetry.Extensions.Hosting`, `OpenTelemetry.Instrumentation.AspNetCore`, `OpenTelemetry.Instrumentation.Http` and `OpenTelemetry.Exporter.OpenTelemetryProtocol`.",
      "Set `OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318` in the environment. The `ActivitySource` name must match the name passed to `AddSource`, or the spans are dropped."
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    files: [
      {
        name: "src/tracing.ts",
        code: `import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { ParentBasedSampler, TraceIdRatioBasedSampler } from '@opentelemetry/sdk-trace-base';

// Import this file first. The auto-instrumentation patches http and fetch only if it loads before them.
const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter(), // endpoint from OTEL_EXPORTER_OTLP_ENDPOINT
  sampler: new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(0.1) }),
  instrumentations: [getNodeAutoInstrumentations()]
});

sdk.start();

// Call on shutdown so the last spans are exported.
export const flushTraces = (): Promise<void> => sdk.shutdown();`
      },
      {
        name: "src/server.ts",
        code: `import './tracing'; // must be the first import
import Fastify from 'fastify';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { chargeCustomer } from './payments';
import { flushTraces } from './tracing';

interface CartItem { sku: string; quantity: number; unitPrice: number }
interface CheckoutBody { customerId: string; items: CartItem[] }

const app = Fastify({
  logger: {
    // Adds traceId and spanId to every log line, so logs and traces can be searched together.
    mixin() {
      const ctx = trace.getActiveSpan()?.spanContext();
      return ctx ? { traceId: ctx.traceId, spanId: ctx.spanId } : {};
    }
  }
});

const tracer = trace.getTracer('checkout');

app.post<{ Body: CheckoutBody }>('/checkout', async (req) => {
  const { customerId, items } = req.body;

  // A child span for local work, so the waterfall shows how long the calculation took.
  const total = tracer.startActiveSpan('calculate-total', span => {
    try {
      span.setAttribute('order.items', items.length);
      return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    } catch (err) {
      span.recordException(err as Error);
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw err;
    } finally {
      span.end();
    }
  });

  req.log.info({ customerId, total }, 'charging customer');

  // The payments call carries traceparent, so the payments service joins this trace.
  return chargeCustomer(customerId, total);
});

process.on('SIGTERM', async () => {
  await app.close();
  await flushTraces();
  process.exit(0);
});

void app.listen({ port: 8080, host: '0.0.0.0' });`
      },
      {
        name: "src/payments.ts",
        code: `import { context, propagation } from '@opentelemetry/api';

const PAYMENTS_URL = process.env.PAYMENTS_URL ?? 'http://payments:8080';

export async function chargeCustomer(customerId: string, amount: number): Promise<unknown> {
  // Write the current trace context into the outgoing headers. Message queues need the same step:
  // put the headers in the message, and the consumer starts its span with that parent.
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  propagation.inject(context.active(), headers);

  const res = await fetch(PAYMENTS_URL + '/payments', {
    method: 'POST',
    headers,
    body: JSON.stringify({ customerId, amount }),
    signal: AbortSignal.timeout(2000)
  });
  if (!res.ok) {
    throw new Error('payments returned ' + res.status);
  }
  return res.json();
}`
      }
    ],
    notes: [
      "Packages: `@opentelemetry/api`, `@opentelemetry/sdk-node`, `@opentelemetry/sdk-trace-base`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/exporter-trace-otlp-http`, `fastify` and `typescript`.",
      "Set `OTEL_SERVICE_NAME=checkout` and `OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318`. With CommonJS output, load the tracing file first with `node -r ./dist/tracing.js ./dist/server.js`."
    ]
  }
];

const bulkheadCode = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-web`, `spring-boot-starter-jdbc`, `spring-boot-starter-aop` and `io.github.resilience4j:resilience4j-spring-boot3`. The AOP starter is what makes `@Bulkhead` work.",
      "In production, give the report repository its own `DataSource`, so the report pool is isolated at the database as well as in the service."
    ],
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/SalesReportRepository.java",
        code: `package com.example.shop;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class SalesReportRepository {

    public record SalesRow(String region, BigDecimal revenue) {}

    private final JdbcTemplate jdbc;

    public SalesReportRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // A large scan can run for many seconds, which is why reports get their own compartment.
    public List<SalesRow> runSalesReport(LocalDate from, LocalDate to) {
        return jdbc.query("""
                SELECT region, SUM(total) AS revenue
                FROM orders
                WHERE created_at >= ? AND created_at < ?
                GROUP BY region""",
                (rs, row) -> new SalesRow(rs.getString("region"), rs.getBigDecimal("revenue")),
                from.atStartOfDay(), to.atStartOfDay());
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ReportService.java",
        code: `package com.example.shop;

import com.example.shop.SalesReportRepository.SalesRow;
import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ReportService {

    private final SalesReportRepository repository;

    public ReportService(SalesReportRepository repository) {
        this.repository = repository;
    }

    // Compartment "reports": five calls at once, no waiting (see application.yml).
    // The sixth call throws BulkheadFullException, and the controller turns that into a 503.
    @Bulkhead(name = "reports")
    public List<SalesRow> sales(LocalDate from, LocalDate to) {
        return repository.runSalesReport(from, to);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/PaymentClient.java",
        code: `package com.example.shop;

import io.github.resilience4j.bulkhead.annotation.Bulkhead;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class PaymentClient {

    public record Charge(String orderId, BigDecimal amount) {}

    public record Receipt(String orderId, String status) {}

    private final RestClient restClient;

    public PaymentClient(RestClient.Builder builder) {
        this.restClient = builder.baseUrl("http://payments:8080").build();
    }

    // Compartment "payments": twenty calls at once. Reports never take these permits.
    @Bulkhead(name = "payments")
    public Receipt charge(Charge charge) {
        return restClient.post()
                .uri("/payments")
                .body(charge)
                .retrieve()
                .body(Receipt.class);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ShopController.java",
        code: `package com.example.shop;

import com.example.shop.PaymentClient.Charge;
import com.example.shop.PaymentClient.Receipt;
import com.example.shop.SalesReportRepository.SalesRow;
import io.github.resilience4j.bulkhead.BulkheadFullException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ShopController {

    private final ReportService reports;
    private final PaymentClient payments;

    public ShopController(ReportService reports, PaymentClient payments) {
        this.reports = reports;
        this.payments = payments;
    }

    @GetMapping("/reports/sales")
    public List<SalesRow> sales(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return reports.sales(from, to);
    }

    // Checkout has its own compartment, so a slow report never blocks this call.
    @PostMapping("/checkout")
    public Receipt checkout(@RequestBody Charge charge) {
        return payments.charge(charge);
    }

    // A full compartment is an expected answer, not a crash. Tell the client to back off.
    @ExceptionHandler(BulkheadFullException.class)
    public ResponseEntity<Map<String, String>> busy() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .header(HttpHeaders.RETRY_AFTER, "30")
                .body(Map.of("status", "busy"));
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `spring:
  datasource:
    url: jdbc:postgresql://reporting-replica:5432/shop
    username: shop
    password: \${DB_PASSWORD}

resilience4j:
  bulkhead:
    instances:
      reports:
        maxConcurrentCalls: 5       # report queries running at once
        maxWaitDuration: 0          # never queue: a full pool fails at once
      payments:
        maxConcurrentCalls: 20      # checkout calls running at once
        maxWaitDuration: 0`
      }
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-webflux`, `spring-boot-starter-data-r2dbc`, `r2dbc-postgresql` and `io.github.resilience4j:resilience4j-reactor`.",
      "The bulkheads are created in code with `BulkheadRegistry`, so there is no Resilience4j YAML. `BulkheadOperator` applies a compartment to any `Mono` or `Flux`."
    ],
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ShopConfig.java",
        code: `package com.example.shop;

import io.github.resilience4j.bulkhead.BulkheadConfig;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import java.time.Duration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ShopConfig {

    // One registry holds every compartment. Each name gets its own pool of permits.
    @Bean
    public BulkheadRegistry bulkheadRegistry() {
        BulkheadRegistry registry = BulkheadRegistry.ofDefaults();
        registry.bulkhead("reports", BulkheadConfig.custom()
                .maxConcurrentCalls(5)
                .maxWaitDuration(Duration.ZERO)
                .build());
        registry.bulkhead("payments", BulkheadConfig.custom()
                .maxConcurrentCalls(20)
                .maxWaitDuration(Duration.ZERO)
                .build());
        return registry;
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/SalesReportRepository.java",
        code: `package com.example.shop;

import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;

@Repository
public class SalesReportRepository {

    public record SalesRow(String region, BigDecimal revenue) {}

    private final DatabaseClient db;

    public SalesReportRepository(DatabaseClient db) {
        this.db = db;
    }

    // A large scan can run for many seconds, which is why reports get their own compartment.
    public Flux<SalesRow> runSalesReport(LocalDate from, LocalDate to) {
        return db.sql("""
                        SELECT region, SUM(total) AS revenue
                        FROM orders
                        WHERE created_at >= :from AND created_at < :to
                        GROUP BY region""")
                .bind("from", from.atStartOfDay())
                .bind("to", to.atStartOfDay())
                .map((row, meta) -> new SalesRow(
                        row.get("region", String.class),
                        row.get("revenue", BigDecimal.class)))
                .all();
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ReportService.java",
        code: `package com.example.shop;

import com.example.shop.SalesReportRepository.SalesRow;
import io.github.resilience4j.bulkhead.Bulkhead;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import io.github.resilience4j.reactor.bulkhead.operator.BulkheadOperator;
import java.time.LocalDate;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

@Service
public class ReportService {

    private final SalesReportRepository repository;
    private final Bulkhead bulkhead;

    public ReportService(SalesReportRepository repository, BulkheadRegistry registry) {
        this.repository = repository;
        this.bulkhead = registry.bulkhead("reports");
    }

    // A permit is taken when the query subscribes and returned when it completes or is cancelled.
    // A sixth report gets BulkheadFullException straight away, without waiting.
    public Flux<SalesRow> sales(LocalDate from, LocalDate to) {
        return repository.runSalesReport(from, to)
                .transform(BulkheadOperator.of(bulkhead));
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/PaymentClient.java",
        code: `package com.example.shop;

import io.github.resilience4j.bulkhead.Bulkhead;
import io.github.resilience4j.bulkhead.BulkheadRegistry;
import io.github.resilience4j.reactor.bulkhead.operator.BulkheadOperator;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Component
public class PaymentClient {

    public record Charge(String orderId, BigDecimal amount) {}

    public record Receipt(String orderId, String status) {}

    private final WebClient webClient;
    private final Bulkhead bulkhead;

    public PaymentClient(WebClient.Builder builder, BulkheadRegistry registry) {
        this.webClient = builder.baseUrl("http://payments:8080").build();
        this.bulkhead = registry.bulkhead("payments");
    }

    // Compartment "payments": twenty calls at once. Reports never take these permits.
    public Mono<Receipt> charge(Charge charge) {
        return webClient.post()
                .uri("/payments")
                .bodyValue(charge)
                .retrieve()
                .bodyToMono(Receipt.class)
                .transform(BulkheadOperator.of(bulkhead));
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ShopController.java",
        code: `package com.example.shop;

import com.example.shop.PaymentClient.Charge;
import com.example.shop.PaymentClient.Receipt;
import com.example.shop.SalesReportRepository.SalesRow;
import io.github.resilience4j.bulkhead.BulkheadFullException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
public class ShopController {

    private final ReportService reports;
    private final PaymentClient payments;

    public ShopController(ReportService reports, PaymentClient payments) {
        this.reports = reports;
        this.payments = payments;
    }

    @GetMapping("/reports/sales")
    public Mono<List<SalesRow>> sales(@RequestParam LocalDate from, @RequestParam LocalDate to) {
        return reports.sales(from, to).collectList();
    }

    // Checkout has its own compartment, so a slow report never blocks this call.
    @PostMapping("/checkout")
    public Mono<Receipt> checkout(@RequestBody Charge charge) {
        return payments.charge(charge);
    }

    // A full compartment is an expected answer, not a crash. Tell the client to back off.
    @ExceptionHandler(BulkheadFullException.class)
    public ResponseEntity<Map<String, String>> busy() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .header(HttpHeaders.RETRY_AFTER, "30")
                .body(Map.of("status", "busy"));
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `spring:
  r2dbc:
    url: r2dbc:postgresql://reporting-replica:5432/shop
    username: shop
    password: \${DB_PASSWORD}`
      }
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    notes: [
      "Needs NuGet packages `Npgsql`, `Polly.Core` and `Polly.RateLimiting` (Polly v8). Target .NET 8 or later.",
      "The pipelines and the payment client are singletons on purpose. A bulkhead that is created per request limits nothing."
    ],
    files: [
      {
        name: "src/Program.cs",
        code: `using Npgsql;
using Polly.RateLimiting;
using Shop;

var builder = WebApplication.CreateBuilder(args);

// Reports get their own connection pool, so a long scan cannot take connections that checkout needs.
builder.Services.AddSingleton(NpgsqlDataSource.Create(
    builder.Configuration.GetConnectionString("ReportingReplica")!));
builder.Services.AddSingleton<SalesReportRepository>();
builder.Services.AddSingleton<ReportService>();

builder.Services.AddHttpClient("payments", client => client.BaseAddress = new Uri("http://payments:8080"));
builder.Services.AddSingleton<PaymentClient>();

var app = builder.Build();

app.MapGet("/reports/sales", async (DateOnly from, DateOnly to, ReportService reports, HttpContext http, CancellationToken ct) =>
{
    try
    {
        return Results.Ok(await reports.SalesAsync(from, to, ct));
    }
    catch (RateLimiterRejectedException)
    {
        return Busy(http);
    }
});

app.MapPost("/checkout", async (Charge charge, PaymentClient payments, HttpContext http, CancellationToken ct) =>
{
    try
    {
        return Results.Ok(await payments.ChargeAsync(charge, ct));
    }
    catch (RateLimiterRejectedException)
    {
        return Busy(http);
    }
});

app.Run();

// A full compartment is an expected answer, not a crash. Tell the client to back off.
static IResult Busy(HttpContext http)
{
    http.Response.Headers["Retry-After"] = "30";
    return Results.Json(new { status = "busy" }, statusCode: StatusCodes.Status503ServiceUnavailable);
}`
      },
      {
        name: "src/Shop/SalesReportRepository.cs",
        code: `using Npgsql;

namespace Shop;

public sealed record SalesRow(string Region, decimal Revenue);

public sealed class SalesReportRepository
{
    private readonly NpgsqlDataSource _db;

    public SalesReportRepository(NpgsqlDataSource db) => _db = db;

    // A large scan can run for many seconds, which is why reports get their own compartment.
    public async Task<IReadOnlyList<SalesRow>> RunSalesReportAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        await using var command = _db.CreateCommand("""
            SELECT region, SUM(total) AS revenue
            FROM orders
            WHERE created_at >= @from AND created_at < @to
            GROUP BY region
            """);
        command.Parameters.AddWithValue("from", from.ToDateTime(TimeOnly.MinValue));
        command.Parameters.AddWithValue("to", to.ToDateTime(TimeOnly.MinValue));

        var rows = new List<SalesRow>();
        await using var reader = await command.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            rows.Add(new SalesRow(reader.GetString(0), reader.GetDecimal(1)));
        }
        return rows;
    }
}`
      },
      {
        name: "src/Shop/ReportService.cs",
        code: `using Polly;
using Polly.RateLimiting;

namespace Shop;

public sealed class ReportService
{
    // Compartment for report queries: five at once, no queue. A sixth call throws
    // RateLimiterRejectedException right away, and Program.cs turns that into a 503.
    private readonly ResiliencePipeline<IReadOnlyList<SalesRow>> _bulkhead =
        new ResiliencePipelineBuilder<IReadOnlyList<SalesRow>>()
            .AddConcurrencyLimiter(5, 0)
            .Build();

    private readonly SalesReportRepository _repository;

    public ReportService(SalesReportRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<SalesRow>> SalesAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        return await _bulkhead.ExecuteAsync(
            async token => await _repository.RunSalesReportAsync(from, to, token), ct);
    }
}`
      },
      {
        name: "src/Shop/PaymentClient.cs",
        code: `using Polly;
using Polly.RateLimiting;

namespace Shop;

public sealed record Charge(string OrderId, decimal Amount);

public sealed record Receipt(string OrderId, string Status);

public sealed class PaymentClient
{
    // Compartment for payment calls: twenty at once. Reports never take these permits.
    private readonly ResiliencePipeline<Receipt> _bulkhead =
        new ResiliencePipelineBuilder<Receipt>()
            .AddConcurrencyLimiter(20, 0)
            .Build();

    private readonly HttpClient _http;

    public PaymentClient(IHttpClientFactory factory) => _http = factory.CreateClient("payments");

    public async Task<Receipt> ChargeAsync(Charge charge, CancellationToken ct)
    {
        return await _bulkhead.ExecuteAsync(async token =>
        {
            using var response = await _http.PostAsJsonAsync("/payments", charge, token);
            response.EnsureSuccessStatusCode();
            return (await response.Content.ReadFromJsonAsync<Receipt>(token))!;
        }, ct);
    }
}`
      },
      {
        name: "appsettings.json",
        lang: "json",
        code: `{
  "ConnectionStrings": {
    "ReportingReplica": "Host=reporting-replica;Database=shop;Username=shop;Password=from-secret-store"
  }
}`
      }
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    notes: [
      "Needs Node 20 or later, `express` 5, `pg` and their type packages. Set `REPORTING_DATABASE_URL` and `PAYMENTS_URL`.",
      "Node runs one thread, so the counter needs no lock. The limit caps in-flight async work, which is what holds database connections and sockets."
    ],
    files: [
      {
        name: "src/bulkhead.ts",
        code: `export class BulkheadFullError extends Error {
  constructor(compartment: string) {
    super(compartment + ' compartment is full');
    this.name = 'BulkheadFullError';
  }
}

export class Bulkhead {
  private active = 0;

  constructor(
    private readonly compartment: string,
    private readonly maxConcurrent: number,
  ) {}

  async run<T>(task: () => Promise<T>): Promise<T> {
    // Reject at once when the compartment is full. Never queue the caller.
    if (this.active >= this.maxConcurrent) {
      throw new BulkheadFullError(this.compartment);
    }
    this.active++;
    try {
      return await task();
    } finally {
      this.active--;
    }
  }
}`
      },
      {
        name: "src/reports.ts",
        code: `import { Pool } from 'pg';
import { Bulkhead } from './bulkhead';

// Reports get their own connection pool. A long scan cannot take connections that checkout needs.
const reportingDb = new Pool({
  connectionString: process.env.REPORTING_DATABASE_URL,
  max: 5, // same as the bulkhead, so every running report has a connection
});

// Compartment "reports": five queries at once. A sixth call fails at once with BulkheadFullError.
const reports = new Bulkhead('reports', 5);

export interface SalesRow {
  region: string;
  revenue: string; // pg returns NUMERIC as a string, so no precision is lost
}

export function runSalesReport(from: string, to: string): Promise<SalesRow[]> {
  return reports.run(async () => {
    const result = await reportingDb.query<SalesRow>(
      \`SELECT region, SUM(total) AS revenue
       FROM orders
       WHERE created_at >= $1 AND created_at < $2
       GROUP BY region\`,
      [from, to],
    );
    return result.rows;
  });
}`
      },
      {
        name: "src/payments.ts",
        code: `import { Bulkhead } from './bulkhead';

export interface Charge {
  orderId: string;
  amount: number;
}

export interface Receipt {
  orderId: string;
  status: string;
}

const PAYMENTS_URL = process.env.PAYMENTS_URL ?? 'http://payments:8080';

// Compartment "payments": twenty calls at once. Reports never take these permits.
const payments = new Bulkhead('payments', 20);

export function charge(request: Charge): Promise<Receipt> {
  return payments.run(async () => {
    const response = await fetch(PAYMENTS_URL + '/payments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(2000), // a stuck payment call frees its permit after 2 s
    });
    if (!response.ok) {
      throw new Error('payments returned ' + response.status);
    }
    return (await response.json()) as Receipt;
  });
}`
      },
      {
        name: "src/server.ts",
        code: `import express, { type NextFunction, type Request, type Response } from 'express';
import { BulkheadFullError } from './bulkhead';
import { runSalesReport } from './reports';
import { charge, type Charge } from './payments';

const app = express();
app.use(express.json());

app.get('/reports/sales', async (req, res) => {
  const from = String(req.query.from);
  const to = String(req.query.to);
  res.json(await runSalesReport(from, to));
});

app.post('/checkout', async (req, res) => {
  res.json(await charge(req.body as Charge));
});

// Express 5 passes rejected promises here. A full compartment is expected, so it gets a 503, not a 500.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof BulkheadFullError) {
    res.set('Retry-After', '30').status(503).json({ status: 'busy' });
    return;
  }
  console.error(error);
  res.status(500).json({ status: 'error' });
});

app.listen(8080, () => console.log('shop listening on 8080'));`
      }
    ]
  }
];

const retryWithBackoffCode = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-web`, `spring-boot-starter-aop` and `io.github.resilience4j:resilience4j-spring-boot3`. The AOP starter is what makes `@Retry` work.",
      "Resilience4j retries only the exceptions listed under `retryExceptions`. Other exceptions go straight to the fallback."
    ],
    files: [
      {
        name: "src/main/java/com/example/checkout/CheckoutApplication.java",
        code: `package com.example.checkout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CheckoutApplication {

    public static void main(String[] args) {
        SpringApplication.run(CheckoutApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/InventoryClient.java",
        code: `package com.example.checkout;

import io.github.resilience4j.retry.annotation.Retry;
import java.time.Duration;
import org.springframework.http.client.ClientHttpRequestFactories;
import org.springframework.http.client.ClientHttpRequestFactorySettings;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Component
public class InventoryClient {

    public record ReserveRequest(String orderId, String sku, int quantity) {}

    public record Reservation(String orderId, String status) {
        public static Reservation deferred(String orderId) {
            return new Reservation(orderId, "deferred");
        }

        public static Reservation rejected(String orderId) {
            return new Reservation(orderId, "rejected");
        }
    }

    private final RestClient restClient;

    public InventoryClient(RestClient.Builder builder) {
        // Each attempt gets its own timeouts. A timeout counts as a transient failure and is retried.
        this.restClient = builder
                .baseUrl("http://inventory:8080")
                .requestFactory(ClientHttpRequestFactories.get(ClientHttpRequestFactorySettings.DEFAULTS
                        .withConnectTimeout(Duration.ofSeconds(1))
                        .withReadTimeout(Duration.ofSeconds(2))))
                .build();
    }

    // Retry settings live in application.yml: 4 attempts, waits of about 500 ms, 1 s and 2 s, randomised.
    @Retry(name = "inventory", fallbackMethod = "reserveFallback")
    public Reservation reserve(ReserveRequest request) {
        return restClient.post()
                .uri("/reservations")
                .body(request)
                .retrieve()
                .body(Reservation.class);
    }

    // Runs once, after the last attempt or on an error that is not retried.
    public Reservation reserveFallback(ReserveRequest request, Throwable cause) {
        if (cause instanceof HttpClientErrorException && !(cause instanceof HttpClientErrorException.TooManyRequests)) {
            // Bad input: retrying or deferring cannot change the answer.
            return Reservation.rejected(request.orderId());
        }
        // Still failing after all attempts: park the reservation for a later job.
        return Reservation.deferred(request.orderId());
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutController.java",
        code: `package com.example.checkout;

import com.example.checkout.InventoryClient.ReserveRequest;
import com.example.checkout.InventoryClient.Reservation;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CheckoutController {

    private final InventoryClient inventory;

    public CheckoutController(InventoryClient inventory) {
        this.inventory = inventory;
    }

    @PostMapping("/checkout")
    public Reservation checkout(@RequestBody ReserveRequest request) {
        return inventory.reserve(request);
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        lang: "yaml",
        code: `resilience4j:
  retry:
    instances:
      inventory:
        maxAttempts: 4                    # one call plus three retries
        waitDuration: 500ms
        enableExponentialBackoff: true    # 500 ms, 1 s, 2 s
        exponentialBackoffMultiplier: 2
        enableRandomizedWait: true        # spread the waits so clients do not retry in lockstep
        randomizedWaitFactor: 0.5         # each wait varies by plus or minus 50%
        retryExceptions:                  # only these are retried; 4xx errors other than 429 are not
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException
          - org.springframework.web.client.HttpClientErrorException$TooManyRequests`
      }
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-webflux` and `io.github.resilience4j:resilience4j-reactor`. Reactor has its own retry operator, so no Resilience4j retry starter is needed here.",
      "The retry is attached to the `Mono`, so each attempt re-sends the request. The request body is a plain object, so it can be sent again safely."
    ],
    files: [
      {
        name: "src/main/java/com/example/checkout/CheckoutApplication.java",
        code: `package com.example.checkout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CheckoutApplication {

    public static void main(String[] args) {
        SpringApplication.run(CheckoutApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/InventoryClient.java",
        code: `package com.example.checkout;

import io.netty.channel.ChannelOption;
import java.time.Duration;
import org.springframework.stereotype.Component;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.core.publisher.Mono;
import reactor.netty.http.client.HttpClient;
import reactor.util.retry.Retry;

@Component
public class InventoryClient {

    public record ReserveRequest(String orderId, String sku, int quantity) {}

    public record Reservation(String orderId, String status) {
        public static Reservation deferred(String orderId) {
            return new Reservation(orderId, "deferred");
        }

        public static Reservation rejected(String orderId) {
            return new Reservation(orderId, "rejected");
        }
    }

    private final WebClient webClient;

    public InventoryClient(WebClient.Builder builder) {
        // Each attempt gets its own timeouts. A timeout counts as a transient failure and is retried.
        HttpClient http = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, 1000)
                .responseTimeout(Duration.ofSeconds(2));
        this.webClient = builder
                .baseUrl("http://inventory:8080")
                .clientConnector(new ReactorClientHttpConnector(http))
                .build();
    }

    public Mono<Reservation> reserve(ReserveRequest request) {
        return webClient.post()
                .uri("/reservations")
                .bodyValue(request)
                .retrieve()
                .bodyToMono(Reservation.class)
                .retryWhen(Retry.backoff(3, Duration.ofMillis(500)) // 3 retries = 4 attempts in total
                        .jitter(0.5)                                // each wait varies by plus or minus 50%
                        .filter(InventoryClient::isTransient)       // other errors are not retried
                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()))
                .onErrorResume(error -> isClientError(error)
                        // Bad input: retrying or deferring cannot change the answer.
                        ? Mono.just(Reservation.rejected(request.orderId()))
                        // Still failing after all attempts: park the reservation for a later job.
                        : Mono.just(Reservation.deferred(request.orderId())));
    }

    private static boolean isTransient(Throwable error) {
        if (error instanceof WebClientRequestException) {
            return true; // connection refused or reset, or a timeout
        }
        if (error instanceof WebClientResponseException http) {
            return http.getStatusCode().is5xxServerError() || http.getStatusCode().value() == 429;
        }
        return false;
    }

    private static boolean isClientError(Throwable error) {
        return error instanceof WebClientResponseException http
                && http.getStatusCode().is4xxClientError()
                && http.getStatusCode().value() != 429;
    }
}`
      },
      {
        name: "src/main/java/com/example/checkout/CheckoutController.java",
        code: `package com.example.checkout;

import com.example.checkout.InventoryClient.ReserveRequest;
import com.example.checkout.InventoryClient.Reservation;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
public class CheckoutController {

    private final InventoryClient inventory;

    public CheckoutController(InventoryClient inventory) {
        this.inventory = inventory;
    }

    @PostMapping("/checkout")
    public Mono<Reservation> checkout(@RequestBody ReserveRequest request) {
        return inventory.reserve(request);
    }
}`
      }
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    notes: [
      "Needs the NuGet package `Polly.Core` (Polly v8). The retry wraps `HttpClient` directly. Target .NET 8 or later.",
      "The pipeline is a singleton with the client, so every request shares the same retry policy and nothing is re-created per call."
    ],
    files: [
      {
        name: "src/Program.cs",
        code: `using Checkout;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddHttpClient("inventory", client =>
{
    client.BaseAddress = new Uri("http://inventory:8080");
    client.Timeout = TimeSpan.FromSeconds(2); // each attempt gets 2 s; a timeout is retried
});
builder.Services.AddSingleton<InventoryClient>();

var app = builder.Build();

app.MapPost("/checkout", async (ReserveRequest request, InventoryClient inventory, CancellationToken ct) =>
    Results.Ok(await inventory.ReserveAsync(request, ct)));

app.Run();`
      },
      {
        name: "src/Checkout/InventoryClient.cs",
        code: `using System.Net;
using System.Net.Http.Json;
using Polly;
using Polly.Retry;

namespace Checkout;

public sealed record ReserveRequest(string OrderId, string Sku, int Quantity);

public sealed record Reservation(string OrderId, string Status)
{
    public static Reservation Deferred(string orderId) => new(orderId, "deferred");

    public static Reservation Rejected(string orderId) => new(orderId, "rejected");
}

public sealed class InventoryClient
{
    private readonly HttpClient _http;
    private readonly ResiliencePipeline<HttpResponseMessage> _retry;

    public InventoryClient(IHttpClientFactory factory)
    {
        _http = factory.CreateClient("inventory");

        // Up to 4 attempts in total. Waits grow 500 ms, 1 s, 2 s, and jitter spreads them out.
        _retry = new ResiliencePipelineBuilder<HttpResponseMessage>()
            .AddRetry(new RetryStrategyOptions<HttpResponseMessage>
            {
                MaxRetryAttempts = 3,
                BackoffType = DelayBackoffType.Exponential,
                Delay = TimeSpan.FromMilliseconds(500),
                UseJitter = true,
                ShouldHandle = new PredicateBuilder<HttpResponseMessage>()
                    .Handle<HttpRequestException>()  // connection failures
                    .Handle<TaskCanceledException>() // HttpClient timeouts surface as this
                    .HandleResult(response => IsServerError(response) || response.StatusCode == HttpStatusCode.TooManyRequests)
            })
            .Build();
    }

    public async Task<Reservation> ReserveAsync(ReserveRequest request, CancellationToken ct)
    {
        try
        {
            using var response = await _retry.ExecuteAsync(
                async token => await _http.PostAsJsonAsync("/reservations", request, token), ct);

            if (response.IsSuccessStatusCode)
            {
                return (await response.Content.ReadFromJsonAsync<Reservation>(ct))!;
            }

            // Bad input: retrying or deferring cannot change the answer.
            if (IsClientError(response))
            {
                return Reservation.Rejected(request.OrderId);
            }

            // Still 5xx or 429 after all attempts: park the reservation for a later job.
            return Reservation.Deferred(request.OrderId);
        }
        catch (HttpRequestException)
        {
            // Still unreachable after all attempts: park the reservation for a later job.
            return Reservation.Deferred(request.OrderId);
        }
    }

    private static bool IsServerError(HttpResponseMessage response) =>
        (int)response.StatusCode >= 500;

    private static bool IsClientError(HttpResponseMessage response) =>
        (int)response.StatusCode >= 400
        && (int)response.StatusCode < 500
        && response.StatusCode != HttpStatusCode.TooManyRequests;
}`
      }
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    notes: [
      "Needs Node 20 or later, `express` 5 and their type packages. Set `INVENTORY_URL` to override the default address.",
      "The retry helper is generic, so it can wrap any async call. Only the inventory call decides which errors are worth retrying."
    ],
    files: [
      {
        name: "src/retry.ts",
        code: `export interface RetryOptions {
  maxAttempts: number; // total attempts, including the first
  baseDelayMs: number; // wait before the second attempt
  isRetryable: (error: unknown) => boolean;
}

export async function withRetry<T>(task: () => Promise<T>, options: RetryOptions): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (attempt >= options.maxAttempts || !options.isRetryable(error)) {
        throw error;
      }
      // Exponential wait: 500 ms, 1 s, 2 s. Multiplying by 0.5 to 1.5 spreads the waits out.
      const wait = options.baseDelayMs * 2 ** (attempt - 1) * (0.5 + Math.random());
      await new Promise(resolve => setTimeout(resolve, wait));
    }
  }
}`
      },
      {
        name: "src/inventory.ts",
        code: `import { withRetry } from './retry';

export interface ReserveRequest {
  orderId: string;
  sku: string;
  quantity: number;
}

export interface Reservation {
  orderId: string;
  status: 'reserved' | 'deferred' | 'rejected';
}

// Bad input (other 4xx errors). Never retried.
class ClientError extends Error {
  constructor(readonly status: number) {
    super('inventory rejected the request with ' + status);
    this.name = 'ClientError';
  }
}

const INVENTORY_URL = process.env.INVENTORY_URL ?? 'http://inventory:8080';

async function callInventory(request: ReserveRequest): Promise<Reservation> {
  const response = await fetch(INVENTORY_URL + '/reservations', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(2000), // each attempt gets 2 s; a timeout is retried
  });
  if (response.ok) {
    return (await response.json()) as Reservation;
  }
  if (response.status === 429 || response.status >= 500) {
    throw new Error('inventory returned ' + response.status); // transient: retried
  }
  throw new ClientError(response.status);
}

export async function reserve(request: ReserveRequest): Promise<Reservation> {
  try {
    return await withRetry(() => callInventory(request), {
      maxAttempts: 4,
      baseDelayMs: 500,
      // Network errors, timeouts, 5xx and 429 are worth another try. Client errors are not.
      isRetryable: error => !(error instanceof ClientError),
    });
  } catch (error) {
    if (error instanceof ClientError) {
      // Bad input: retrying or deferring cannot change the answer.
      return { orderId: request.orderId, status: 'rejected' };
    }
    // Still failing after all attempts: park the reservation for a later job.
    return { orderId: request.orderId, status: 'deferred' };
  }
}`
      },
      {
        name: "src/server.ts",
        code: `import express from 'express';
import { reserve, type ReserveRequest } from './inventory';

const app = express();
app.use(express.json());

app.post('/checkout', async (req, res) => {
  const reservation = await reserve(req.body as ReserveRequest);
  res.json(reservation);
});

app.listen(8080, () => console.log('checkout listening on 8080'));`
      }
    ]
  }
];

const loadSheddingCode = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-web`. The filter runs before the controller, so refused requests never reach it.",
      "Capacity and reserve come from `application.yml`. Change them after measuring real throughput."
    ],
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/LoadShedder.java",
        code: `package com.example.shop;

import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class LoadShedder {

    private final int capacity;
    private final int reservedForCritical;
    private final AtomicInteger inFlight = new AtomicInteger();

    public LoadShedder(@Value("\${shed.capacity:200}") int capacity,
                       @Value("\${shed.reserved-for-critical:50}") int reservedForCritical) {
        this.capacity = capacity;
        this.reservedForCritical = reservedForCritical;
    }

    // Critical requests may use the full capacity. Other requests stop early, leaving room for checkout.
    // The compare-and-set loop checks the limit and takes the permit in one atomic step, so no two threads overshoot.
    public boolean tryAcquire(boolean critical) {
        int limit = critical ? capacity : capacity - reservedForCritical;
        while (true) {
            int current = inFlight.get();
            if (current >= limit) {
                return false;
            }
            if (inFlight.compareAndSet(current, current + 1)) {
                return true;
            }
        }
    }

    public void release() {
        inFlight.decrementAndGet();
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/LoadSheddingFilter.java",
        code: `package com.example.shop;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

// HIGHEST_PRECEDENCE: overloaded requests are refused before any other filter does work.
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class LoadSheddingFilter extends OncePerRequestFilter {

    private final LoadShedder shedder;

    public LoadSheddingFilter(LoadShedder shedder) {
        this.shedder = shedder;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        boolean critical = request.getRequestURI().startsWith("/checkout");

        if (!shedder.tryAcquire(critical)) {
            response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
            response.setHeader(HttpHeaders.RETRY_AFTER, "5");
            return;
        }
        try {
            chain.doFilter(request, response);
        } finally {
            // Return the permit whether the request succeeded, failed or threw.
            shedder.release();
        }
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ShopController.java",
        code: `package com.example.shop;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ShopController {

    @GetMapping("/browse/**")
    public String browse() throws InterruptedException {
        Thread.sleep(200); // simulated work
        return "catalog";
    }

    @PostMapping("/checkout")
    public ResponseEntity<Void> checkout() throws InterruptedException {
        Thread.sleep(200); // simulated work
        return ResponseEntity.accepted().build();
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        code: `shed:
  capacity: 200                # max requests in flight
  reserved-for-critical: 50    # permits only /checkout may use`
      }
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    notes: [
      "Needs `spring-boot-starter-webflux`. Requests are not tied to threads, so the counter tracks requests in flight, not threads.",
      "`doFinally` releases the permit on completion, error or cancellation. A client that disconnects still frees its slot."
    ],
    files: [
      {
        name: "src/main/java/com/example/shop/ShopApplication.java",
        code: `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/LoadShedder.java",
        code: `package com.example.shop;

import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class LoadShedder {

    private final int capacity;
    private final int reservedForCritical;
    private final AtomicInteger inFlight = new AtomicInteger();

    public LoadShedder(@Value("\${shed.capacity:200}") int capacity,
                       @Value("\${shed.reserved-for-critical:50}") int reservedForCritical) {
        this.capacity = capacity;
        this.reservedForCritical = reservedForCritical;
    }

    // Critical requests may use the full capacity. Other requests stop early, leaving room for checkout.
    // The compare-and-set loop checks the limit and takes the permit in one atomic step, so no two threads overshoot.
    public boolean tryAcquire(boolean critical) {
        int limit = critical ? capacity : capacity - reservedForCritical;
        while (true) {
            int current = inFlight.get();
            if (current >= limit) {
                return false;
            }
            if (inFlight.compareAndSet(current, current + 1)) {
                return true;
            }
        }
    }

    public void release() {
        inFlight.decrementAndGet();
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/LoadSheddingWebFilter.java",
        code: `package com.example.shop;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

// HIGHEST_PRECEDENCE: overloaded requests are refused before any other filter does work.
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class LoadSheddingWebFilter implements WebFilter {

    private final LoadShedder shedder;

    public LoadSheddingWebFilter(LoadShedder shedder) {
        this.shedder = shedder;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        boolean critical = exchange.getRequest().getPath().value().startsWith("/checkout");

        if (!shedder.tryAcquire(critical)) {
            exchange.getResponse().setStatusCode(HttpStatus.SERVICE_UNAVAILABLE);
            exchange.getResponse().getHeaders().set(HttpHeaders.RETRY_AFTER, "5");
            return exchange.getResponse().setComplete();
        }
        // Release on completion, error or cancellation. The permit is held for the whole reactive chain.
        return chain.filter(exchange).doFinally(signal -> shedder.release());
    }
}`
      },
      {
        name: "src/main/java/com/example/shop/ShopController.java",
        code: `package com.example.shop;

import java.time.Duration;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
public class ShopController {

    @GetMapping("/browse/**")
    public Mono<String> browse() {
        // Non-blocking wait stands in for real work. No thread is held while it runs.
        return Mono.delay(Duration.ofMillis(200)).thenReturn("catalog");
    }

    @PostMapping("/checkout")
    public Mono<ResponseEntity<Void>> checkout() {
        return Mono.delay(Duration.ofMillis(200))
                .map(tick -> ResponseEntity.status(HttpStatus.ACCEPTED).<Void>build());
    }
}`
      },
      {
        name: "src/main/resources/application.yml",
        code: `shed:
  capacity: 200                # max requests in flight
  reserved-for-critical: 50    # permits only /checkout may use`
      }
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    notes: [
      "Targets .NET 8 or later. The middleware is plain code, so it works the same on every ASP.NET Core version.",
      "The built-in `AddConcurrencyLimiter` is an alternative, but it splits budgets into separate pools. The reserve here shares one pool, so checkout always gets its headroom."
    ],
    files: [
      {
        name: "src/Program.cs",
        code: `using Shop;

var builder = WebApplication.CreateBuilder(args);

var capacity = builder.Configuration.GetValue<int>("LoadShedding:Capacity", 200);
var reserved = builder.Configuration.GetValue<int>("LoadShedding:ReservedForCritical", 50);
builder.Services.AddSingleton(new LoadShedder(capacity, reserved));

var app = builder.Build();

// Runs first, before routing and before any handler, so overloaded requests are refused cheaply.
app.UseMiddleware<LoadSheddingMiddleware>();

app.MapGet("/browse/{**path}", async () =>
{
    await Task.Delay(200); // simulated work
    return Results.Ok("catalog");
});

app.MapPost("/checkout", async () =>
{
    await Task.Delay(200); // simulated work
    return Results.Accepted();
});

app.Run();`
      },
      {
        name: "src/LoadShedder.cs",
        code: `namespace Shop;

public sealed class LoadShedder
{
    private readonly int _capacity;
    private readonly int _reservedForCritical;
    private int _inFlight;

    public LoadShedder(int capacity, int reservedForCritical)
    {
        _capacity = capacity;
        _reservedForCritical = reservedForCritical;
    }

    // Critical requests may use the full capacity. Other requests stop early, leaving room for checkout.
    // CompareExchange checks the count and takes the permit in one atomic step, so no two threads overshoot.
    public bool TryAcquire(bool critical)
    {
        int limit = critical ? _capacity : _capacity - _reservedForCritical;

        while (true)
        {
            int current = Volatile.Read(ref _inFlight);
            if (current >= limit)
            {
                return false;
            }
            if (Interlocked.CompareExchange(ref _inFlight, current + 1, current) == current)
            {
                return true;
            }
        }
    }

    public void Release() => Interlocked.Decrement(ref _inFlight);
}`
      },
      {
        name: "src/LoadSheddingMiddleware.cs",
        code: `using Microsoft.AspNetCore.Http;

namespace Shop;

public sealed class LoadSheddingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly LoadShedder _shedder;

    public LoadSheddingMiddleware(RequestDelegate next, LoadShedder shedder)
    {
        _next = next;
        _shedder = shedder;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        bool critical = context.Request.Path.StartsWithSegments("/checkout");

        if (!_shedder.TryAcquire(critical))
        {
            context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            context.Response.Headers["Retry-After"] = "5";
            return;
        }

        try
        {
            await _next(context);
        }
        finally
        {
            // Return the permit whether the request succeeded, failed or was cancelled.
            _shedder.Release();
        }
    }
}`
      },
      {
        name: "appsettings.json",
        code: `{
  "LoadShedding": {
    "Capacity": 200,
    "ReservedForCritical": 50
  }
}`
      }
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    notes: [
      "Needs `npm install fastify`. Run with `tsx src/server.ts` or compile with `tsc` first.",
      "Node runs JavaScript on one thread, so a plain counter is safe. The release listens for the response `close` event, which fires on finish and on client disconnect."
    ],
    files: [
      {
        name: "src/load-shedder.ts",
        code: `export class LoadShedder {
  private inFlight = 0;
  private readonly capacity: number;
  private readonly reservedForCritical: number;

  constructor(capacity: number, reservedForCritical: number) {
    this.capacity = capacity;
    this.reservedForCritical = reservedForCritical;
  }

  // Critical requests may use the full capacity. Other requests stop early, leaving room for checkout.
  tryAcquire(critical: boolean): boolean {
    const limit = critical ? this.capacity : this.capacity - this.reservedForCritical;
    if (this.inFlight >= limit) {
      return false;
    }
    this.inFlight++;
    return true;
  }

  release(): void {
    this.inFlight--;
  }
}`
      },
      {
        name: "src/server.ts",
        code: `import Fastify from 'fastify';
import { LoadShedder } from './load-shedder';

const app = Fastify();
const shedder = new LoadShedder(200, 50); // 200 in flight, 50 kept free for checkout

// Runs before routing and before any handler, so overloaded requests are refused cheaply.
app.addHook('onRequest', async (request, reply) => {
  const critical = request.url.startsWith('/checkout');

  if (!shedder.tryAcquire(critical)) {
    return reply.code(503).header('Retry-After', '5').send({ error: 'overloaded' });
  }

  // 'close' fires when the response finishes or the client disconnects, so the permit comes back exactly once.
  reply.raw.once('close', () => shedder.release());
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

app.get('/browse/*', async () => {
  await wait(200); // simulated work
  return { items: [] };
});

app.post('/checkout', async (_request, reply) => {
  await wait(200); // simulated work
  return reply.code(202).send({ accepted: true });
});

const start = async () => {
  await app.listen({ port: 3000, host: '0.0.0.0' });
};

start().catch((err) => {
  app.log.error(err);
  process.exit(1);
});`
      }
    ]
  }
];

const systemPatterns = [
  {
    slug: "circuit-breaker",
    title: "Circuit Breaker",
    category: "Resilience",
    summary: "Stop calling a failing dependency so its failures do not take down every caller.",
    problem: {
      title: "One slow dependency takes down the whole system",
      scenario: "The checkout service calls a payment service on every order. The payment service starts timing out. Each checkout request now waits for a timeout, threads pile up, and the checkout service runs out of capacity even though it is healthy.",
      points: [
        "Callers keep sending requests to a service that is already failing.",
        "Each failed call holds a thread or connection until its timeout expires.",
        "The failure spreads upstream, so unrelated features stop working too.",
        "The struggling service gets no room to recover because it is still under full load."
      ]
    },
    solution: {
      intro: "A circuit breaker sits between the caller and the dependency. It watches recent results and moves through three states.",
      points: [
        "**Closed:** calls pass through normally. Failures are counted in a sliding window.",
        "**Open:** once the failure rate crosses a threshold, calls fail immediately without reaching the dependency.",
        "**Half-open:** after a wait period, a few trial calls are allowed. If they succeed, the breaker closes. If they fail, it opens again.",
        'A fallback response (cached data, a default, or a "pending" status) lets the caller degrade gracefully instead of failing outright.'
      ]
    },
    implementationIntro: [
      'A circuit breaker wraps a call to another service, like a fuse on an electrical circuit. It counts how many recent calls failed. When failures pass a threshold, it "opens" and stops sending calls for a while, so the caller fails fast and the struggling service gets room to recover. After the wait, it lets a few trial calls through to check whether the dependency is back.',
      'In the checkout example below, the breaker sits in front of the payment call. It watches the last 20 calls. If half of them fail, it stops calling the payment service for 30 seconds and returns a "pending" response instead. The settings live in application.yml, and each tab explains how its breaker applies them.'
    ],
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: [`@Service
public class PaymentClient {

    private final RestClient restClient;

    public PaymentClient(RestClient restClient) {
        this.restClient = restClient;
    }

    @CircuitBreaker(name = "payment", fallbackMethod = "chargeFallback")
    public PaymentResponse charge(PaymentRequest request) {
        return restClient.post()
                .uri("/payments")
                .body(request)
                .retrieve()
                .body(PaymentResponse.class);
    }

    // Runs when the breaker is open or the call fails.
    PaymentResponse chargeFallback(PaymentRequest request, Throwable cause) {
        return PaymentResponse.pending(request.orderId());
    }
}`, `# file: application.yml
resilience4j:
  circuitbreaker:
    instances:
      payment:                                   # matches @CircuitBreaker(name = "payment")
        slidingWindowSize: 20                    # judge the last 20 calls
        failureRateThreshold: 50                 # open when 50% of them fail
        waitDurationInOpenState: 30s             # stay open 30 seconds before trying again
        permittedNumberOfCallsInHalfOpenState: 3 # allow 3 trial calls when half-open`],
        notes: [
          "**How it works here:** Spring wraps `charge()` in a proxy, so every call goes through the breaker named `payment`.",
          "**Closed:** calls go to the payment service. The breaker records each result in the last 20 calls.",
          "**Open:** when 50% of those calls fail, the breaker opens. For the next 30 seconds, `charge()` does not run at all. Spring calls `chargeFallback`, which returns a `pending` response right away.",
          "**Half-open:** after 30 seconds, 3 trial calls are let through. If they succeed, the breaker closes. If at least half of them fail, it opens again for another 30 seconds."
        ]
      }
    ],
    tradeoffs: [
      "Adds configuration to tune: window size, failure threshold, and wait time all need values that match real traffic.",
      'Fallbacks need a product decision. A "pending" payment is only acceptable if the business can handle it later.',
      "Breaker state is usually per instance, so each node learns about failures separately unless you share state."
    ],
    avoidWhen: [
      "The call is local and cannot fail partially, such as an in-memory computation.",
      "Failures are rare and the dependency has no reasonable fallback, so the breaker would only hide errors."
    ],
    related: [
      { href: "/blog/load-balancer-basics/", label: "Load balancer basics" },
      { href: "/blog/kong-plugin-engineering/", label: "Kong plugin engineering" }
    ]
  },
  {
    slug: "retry-with-backoff",
    title: "Retry with Backoff and Jitter",
    category: "Resilience",
    summary: "Retry only transient failures, wait longer each time, and randomise the wait so clients do not retry in lockstep.",
    problem: {
      title: "A brief blip turns into an outage",
      scenario: "The checkout service calls inventory. A short deploy causes a few 503 responses. Checkout retries immediately, three times, from every instance at once. The retries land on a service that is still recovering, and they fail too.",
      points: [
        "Retries sent straight away hit the service before it has recovered.",
        "Every client retrying on the same schedule creates a thundering herd: a spike at each retry time.",
        "Retrying errors that cannot succeed, such as a 400 for bad input, only adds load.",
        "Without a cap, a retry loop can hold a thread far longer than the user will wait."
      ]
    },
    solution: {
      intro: "Retry only errors that may succeed later, wait exponentially longer between attempts, add random jitter to each wait, and stop after a fixed number of attempts or a total time budget.",
      points: [
        "**Classify:** retry timeouts, 503, 429 and connection resets. Do not retry 4xx errors that describe bad input.",
        "**Back off:** wait 500 ms, then 1 s, then 2 s. Each wait is longer than the last, which gives the service room to recover.",
        "**Add jitter:** randomise each wait (for example by ±50%) so retries spread across a window instead of landing at one moment.",
        "**Cap it:** limit attempts and total time, then fail or fall back. Pair with a circuit breaker so a dead service is not retried at all."
      ]
    },
    implementationIntro: [
      "Each tab is the same checkout service, which reserves stock by calling an inventory service. **/checkout** retries timeouts, connection failures, 5xx and 429 responses: up to four attempts in total, waiting about 500 ms, 1 s and then 2 s, with randomised jitter. Other 4xx errors are returned as rejected at once. When retries run out, the reservation is deferred for a later job instead of failing the order."
    ],
    code: retryWithBackoffCode,
    tradeoffs: [
      "Retries add load during a real outage. Keep attempts low and pair them with a circuit breaker.",
      "Retried calls must be idempotent. A retried payment without an idempotency key can charge twice.",
      "Latency grows with each attempt, so the total time budget matters as much as the attempt count."
    ],
    avoidWhen: [
      "The operation is not idempotent and the downstream API has no idempotency key.",
      "The failure is a validation or authorisation error. Retrying will not change the result.",
      "The caller has already used its time budget, so another attempt would only be a late failure."
    ],
    related: [
      { href: "/blog/circuit-breaker/", label: "Circuit breaker" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "bulkhead",
    title: "Bulkhead",
    category: "Resilience",
    summary: "Give each dependency or workload its own resource pool, so one slow part cannot consume what everything else needs.",
    problem: {
      title: "One slow report starves checkout",
      scenario: "The application uses one shared pool of eight threads. Nightly report queries against a slow reporting database start taking 20 seconds each. Their threads stay busy, so checkout requests, which only need the payment API, wait in the queue and time out.",
      points: [
        "Resources are shared by default, so one slow dependency can consume all of them.",
        "Healthy endpoints fail because the failing one holds the common resource.",
        "Queues grow without bound, and latency spikes spread through the whole service.",
        "A restart clears the pool but not the cause."
      ]
    },
    solution: {
      intro: "Split the shared resource into separate pools, one per dependency or workload class. A full pool rejects new work immediately, so the damage stays inside its compartment.",
      points: [
        "**Partition:** give checkout and reporting separate thread or connection pools, sized for their traffic.",
        "**Reject fast:** when a pool is full, fail or queue only that caller. Do not block it waiting for a slot.",
        '**Degrade on purpose:** a full report pool answers "busy, retry later" with a 503, while checkout keeps working.',
        "**Size from load:** start from peak concurrency and expected latency, then set the limit with some headroom."
      ]
    },
    implementationIntro: [
      "Each tab is the same small shop service with two routes. **/reports/sales** runs slow report queries in a compartment of five, with no queue. **/checkout** charges a payment in its own compartment of twenty. When the report compartment is full, the next report gets **503 Service Unavailable** with `Retry-After`, and checkout keeps working."
    ],
    code: bulkheadCode,
    tradeoffs: [
      "Reserved pools sit idle when their workload is quiet, while another pool may be overloaded.",
      "Sizing is guesswork until you measure. Wrong numbers either waste capacity or reject good traffic.",
      "More pools mean more configuration and more metrics to watch."
    ],
    avoidWhen: [
      "The service has one dependency and one workload, so there is nothing to isolate.",
      "The work is CPU-bound in a single process. A separate pool does not add capacity."
    ],
    related: [{ href: "/blog/circuit-breaker/", label: "Circuit breaker" }]
  },
  {
    slug: "transactional-outbox",
    title: "Transactional Outbox",
    category: "Data Consistency",
    summary: "Save the change and its event in one database transaction, then publish the event from a table, so the two can never disagree.",
    problem: {
      title: "Writing to a database and a broker is two writes",
      scenario: "An order service saves the order, then publishes OrderPlaced to Kafka. The database commit succeeds, but the process crashes before the publish. The order exists, the event never leaves, and inventory and email never react. Swapping the two steps only moves the failure.",
      points: [
        "A database and a message broker cannot share one transaction in practice.",
        "A crash between the two writes either loses the event or publishes one for an order that was never saved.",
        "Retry logic in the service cannot tell whether the first write already happened."
      ]
    },
    solution: {
      intro: "Write the event to an outbox table in the same transaction as the business data. A separate relay reads unpublished rows, sends them to the broker, and marks them as published.",
      points: [
        "**One commit:** the order row and the outbox row are saved together, or neither is.",
        "**Relay:** a poller, or a change-data-capture tool such as Debezium, reads pending rows and publishes them in order.",
        "**Mark after the ack:** set published_at only after the broker confirms. A crash causes a resend, not a loss.",
        "**Consumers deduplicate:** delivery is at least once, so consumers must tolerate duplicates."
      ]
    },
    code: [
      {
        label: "Write side",
        language: "java",
        code: `@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OutboxRepository outboxRepository;
    private final ObjectMapper objectMapper;

    public OrderService(OrderRepository orderRepository,
                        OutboxRepository outboxRepository,
                        ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.outboxRepository = outboxRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Order placeOrder(OrderRequest request) {
        Order order = orderRepository.save(Order.from(request));
        String payload = toJson(OrderPlaced.from(order));
        outboxRepository.save(new OutboxEvent("Order", order.getId(), "OrderPlaced", payload));
        return order; // both rows commit together, or neither does
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialise event", e);
        }
    }
}`
      },
      {
        label: "Relay",
        language: "java",
        code: `@Component
public class OutboxRelay {

    private final OutboxRepository outboxRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    public OutboxRelay(OutboxRepository outboxRepository,
                       KafkaTemplate<String, String> kafkaTemplate) {
        this.outboxRepository = outboxRepository;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Scheduled(fixedDelay = 500)
    @Transactional(rollbackFor = Exception.class)
    public void publishPending() throws Exception {
        for (OutboxEvent event : outboxRepository.findTop100ByPublishedAtIsNullOrderByIdAsc()) {
            // Wait for the broker to confirm before marking the row.
            kafkaTemplate.send("orders.events", event.getAggregateId(), event.getPayload()).get();
            event.markPublished(Instant.now());
        }
    }
}`
      }
    ],
    tradeoffs: [
      "Delivery is at least once, so every consumer must be idempotent.",
      "Polling adds latency and load. Change-data-capture removes the polling but adds infrastructure.",
      "The outbox table grows. Archive or delete published rows on a schedule."
    ],
    avoidWhen: [
      "The event store is the database itself, as with event sourcing, so there is no second write.",
      "The operation publishes no event and no second system needs to stay in step."
    ],
    related: [
      { href: "/blog/transactional-outbox-pattern/", label: "Transactional outbox pattern (article)" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "saga",
    title: "Saga",
    category: "Data Consistency",
    summary: "Run a business process as a chain of local transactions, and undo the finished steps with compensating actions when a later step fails.",
    problem: {
      title: "A checkout spans three services with no shared transaction",
      scenario: "Placing an order reserves stock, charges the card and schedules shipping. Each service owns its own database. Shipping rejects the address after the card has been charged. Nothing refunds the payment, so the customer pays for an order that will never ship.",
      points: [
        "Two-phase commit across services is slow, fragile, and often unsupported by the tools in use.",
        "Each step commits locally, so a failure part way leaves partial state visible.",
        "Retrying the whole process can repeat steps that already succeeded."
      ]
    },
    solution: {
      intro: "Model the process as a saga. Each step is a local transaction with a compensating action that undoes it. If a step fails, the saga runs the compensations for the completed steps in reverse order.",
      points: [
        "**Local steps:** reserve stock, charge payment, schedule shipping. Each one commits in its own service.",
        "**Compensations:** release stock, refund payment. Each is a business action, not a database rollback.",
        "**Orchestrate:** one coordinator owns the sequence. In production it persists its progress so it can resume after a crash.",
        "**Accept eventual consistency:** between steps the system is in an intermediate state, so design the UI and support tools around that."
      ]
    },
    tradeoffs: [
      'Users see intermediate states such as "payment taken, shipping pending". Design the UI and support tools around them.',
      "Compensations are business actions and cannot always be perfect. A parcel that has shipped cannot be un-shipped.",
      "Compensations can fail too. They need retries, idempotency, and an alert path."
    ],
    avoidWhen: [
      "All the data lives in one database, so a local transaction already gives atomicity.",
      "The process has no sensible undo. Redesign the steps first, or accept a manual process."
    ],
    related: [
      { href: "/blog/transactional-outbox/", label: "Transactional outbox" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "idempotent-consumer",
    title: "Idempotent Consumer",
    category: "Data Consistency",
    summary: "Make processing the same message twice produce the same result as processing it once.",
    problem: {
      title: "The same message arrives twice",
      scenario: "A payment service consumes PaymentRequested from a broker. It applies the debit, then the ack is lost in a network blip. The broker redelivers the message, and the customer is debited twice.",
      points: [
        "Brokers and HTTP retries usually guarantee at-least-once delivery, not exactly-once.",
        "Redelivery is normal after timeouts, consumer rebalances and crashes.",
        "Side effects such as debits, emails and shipments are not safe to repeat."
      ]
    },
    solution: {
      intro: "Give every message a unique ID. Before applying the effect, check whether that ID was already processed. Record the ID in the same transaction as the effect, so the two stay in step.",
      points: [
        "**Message ID:** the producer sets a unique ID, such as the order ID plus the event type.",
        "**Check and record:** look the ID up in a processed table. If it exists, return without side effects.",
        "**Same transaction:** write the effect and the processed ID together. A crash before commit means a clean retry.",
        "**Pass keys outward:** when calling an external API, send the same ID as its idempotency key."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Component
public class PaymentRequestedListener {

    private final ProcessedMessageRepository processedRepository;
    private final LedgerService ledger;

    public PaymentRequestedListener(ProcessedMessageRepository processedRepository,
                                    LedgerService ledger) {
        this.processedRepository = processedRepository;
        this.ledger = ledger;
    }

    @KafkaListener(topics = "payments.requested")
    @Transactional
    public void handle(PaymentRequested event) {
        if (processedRepository.existsById(event.messageId())) {
            return; // already applied; the broker redelivered it
        }
        ledger.post(event.accountId(), event.amount());
        // The primary key stops a concurrent duplicate from committing too.
        processedRepository.save(new ProcessedMessage(event.messageId()));
    }
}`
      }
    ],
    tradeoffs: [
      "The processed-ID table grows. Prune IDs older than the redelivery window.",
      "This works best when the effect and the ID live in one database. External effects need the provider to honour idempotency keys.",
      "Concurrent duplicates are stopped by a unique constraint on the ID, not by the existence check alone."
    ],
    avoidWhen: [
      'The operation is naturally idempotent, such as "set status to shipped".',
      "Your broker already gives end-to-end exactly-once processing for this use case, and you have verified it."
    ],
    related: [
      { href: "/blog/transactional-outbox/", label: "Transactional outbox" },
      { href: "/blog/saga/", label: "Saga" }
    ]
  },
  {
    slug: "cache-aside",
    title: "Cache-Aside",
    category: "Scale & Traffic",
    summary: "Read from the cache first, load from the database on a miss, and delete the cache key on every write.",
    problem: {
      title: "The same hot rows overload the database",
      scenario: "A product page reads product 42 about 4,000 times a minute. Every read goes to the database, which is now at 90% CPU. Indexes help a little, but the read volume keeps growing.",
      points: [
        "Hot data is read far more often than it changes, so most database work repeats the same answer.",
        "Writing to the cache on every update risks races that leave stale or missing values.",
        "A cache is a second source of truth, and the two can drift apart."
      ]
    },
    solution: {
      intro: "The application owns the cache. Reads check the cache first and load from the database on a miss, then store the result with a time to live. Writes update the database, then delete the cache key.",
      points: [
        "**Read path:** a hit returns immediately. A miss loads from the database and sets the key with a TTL.",
        "**Write path:** update the database first, then delete the key. The next read reloads the new value.",
        "**Bound staleness:** the TTL caps how long a missed invalidation can live.",
        "**Protect the database:** coalesce concurrent misses for hot keys, so an expiring key does not cause a stampede."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: [`@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // Miss: load from the database and store in Redis. Hit: return from Redis.
    @Cacheable(value = "products", key = "#id")
    public Product getProduct(String id) {
        return productRepository.findById(id).orElseThrow();
    }

    // Write to the database first, then drop the cached copy.
    @CacheEvict(value = "products", key = "#product.id")
    public Product updateProduct(Product product) {
        return productRepository.save(product);
    }
}`, `# file: application.yml
spring:
  cache:
    type: redis
    redis:
      time-to-live: 10m`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-catalog</artifactId>
    <version>1.0.0</version>
    <name>product-catalog</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- @Cacheable and @CacheEvict, backed by Redis -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-cache</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
      }
    ],
    tradeoffs: [
      "Readers can see a value up to one TTL old if an invalidation fails.",
      "A popular key expiring at once sends a burst of misses to the database, which is a stampede.",
      "The cache is another moving part to run, monitor and size."
    ],
    avoidWhen: [
      "The data must be read-your-writes consistent, such as a balance the user has just changed.",
      "The database already answers the query in a few milliseconds and the load is low."
    ]
  },
  {
    slug: "caching-techniques",
    title: "Caching Techniques Compared",
    category: "Scale & Traffic",
    summary: "Where a cache sits, who loads it, when the database is written, and what gets evicted. A map of every caching technique and how they differ.",
    problem: {
      title: "Caching works until the cache and the database disagree",
      scenario: "A catalog team adds Redis to speed up product pages. Reads get faster, then a price change shows the old value for ten minutes, a flash sale floods the database when a hot key expires, and an analytics job fills the cache with rows nobody reads. Each symptom needs a different technique, and most teams pick one without knowing the others exist.",
      points: [
        "A cache is a copy. The question is always who keeps the copy correct, and how stale it may be.",
        "Writes, reads, expiry and memory limits each need a choice, and the choices interact.",
        "Each technique trades speed, consistency, write cost and failure risk differently."
      ]
    },
    solution: {
      intro: "Every caching technique answers the same few questions: where the copy lives, who loads it on a miss, when the database sees a write, and what leaves the cache when it is full or stale. The five read and write policies below each answer those questions in a different way. Each one has its own detailed post, linked in the table in the article.",
      points: [
        "**Read and write policies:** cache-aside, read-through, write-through, write-behind and write-around decide who loads the cache and when the database is written.",
        "**Placement:** in-process, distributed, or at the edge (CDN and HTTP caches) decides how many copies exist and how far they are from the caller.",
        "**Eviction and expiry:** LRU, LFU, TTL and FIFO decide what leaves the cache, and TTLs bound how stale a value can be.",
        "**Invalidation and stampedes:** explicit deletes, versioned keys, coalescing and TTL jitter keep the copy correct when many readers hit a key at once."
      ]
    },
    tradeoffs: [
      "Faster reads usually mean more staleness, more copies, or more work on writes. You cannot remove all three.",
      "Each added layer, such as a local cache in front of Redis, adds another copy to keep correct.",
      "A cache hides slow queries. When the cache is cold or down, the database sees the full load at once."
    ],
    avoidWhen: [
      "The database already answers in a few milliseconds at your load. Measure first, then cache the hot path only.",
      "The data must always be exact, such as a balance the user has just changed. Read from the source of truth for those reads."
    ],
    alternatives: {
      title: "The rest of the caching toolbox",
      intro: "The five policies above decide how reads and writes flow. These five topics decide how the cache is sized, shared, refreshed and protected. Most production caches use one policy from the first group and several from this one.",
      options: [
        {
          title: "Refresh-ahead",
          body: "The cache reloads a key shortly before it expires, while it is still being read. Readers keep getting hits, and the expiry never lands on a user request. The cost is loads for keys that may not be read again.",
          fitsWhen: "A few hot keys are read constantly, and a miss on them would be noticed, such as a home page feed.",
          watchOut: "It reloads keys that nobody reads again. Refresh only keys that were read recently."
        },
        {
          title: "Eviction policies: LRU, LFU, TTL and FIFO",
          body: "When the cache is full, something must go. LRU drops the least recently used key and suits most workloads. LFU drops the least frequently used key and suits a stable hot set. TTL drops keys after a fixed age and bounds staleness. FIFO drops the oldest insert and is simple but rarely the best choice.",
          fitsWhen: "Memory is limited, and you must decide what to drop. Pick LRU by default, LFU for steady hot sets, and always add a TTL for data that changes.",
          watchOut: "A large scan or batch job can push hot keys out under LRU. A TTL bounds age, not memory, so it does not replace a size limit."
        },
        {
          title: "Placement: in-process, distributed, CDN and HTTP",
          body: "An in-process cache such as Caffeine, IMemoryCache or lru-cache has no network hop, but each instance keeps its own copy. A distributed cache such as Redis or Memcached is shared by all instances, at the cost of a network call. A CDN or HTTP cache sits at the edge and serves responses marked with Cache-Control and ETag headers.",
          fitsWhen: "Use in-process for small, read-only lookups per instance, distributed for state that all instances must share, and CDN or HTTP for public responses.",
          watchOut: "In-process copies drift apart across instances. A distributed cache adds a dependency that can fail, so decide what happens when it is down."
        },
        {
          title: "Invalidation: TTL, explicit delete and versioned keys",
          body: "Invalidation keeps the copy matched to the source. A TTL accepts staleness up to its length. An explicit delete or evict on write removes the key as soon as the data changes. A versioned key puts a version in the name, so a new version is read from the source and the old entries are never read again.",
          fitsWhen: "Use an explicit delete when readers must see a change quickly, a TTL when a little staleness is fine, and versioned keys when one change touches many keys.",
          watchOut: "A missed delete leaves stale data until the TTL expires. Versioned keys leave old entries behind until they are evicted."
        },
        {
          title: "Stampede protection: coalescing, locks and jitter",
          body: "When a hot key expires, many requests miss at once and all hit the database. Request coalescing lets one loader run per key while the others wait for its result. A per-key lock does the same across instances. TTL jitter adds a small random offset to each expiry, so keys written together do not expire together.",
          fitsWhen: "Hot keys with many concurrent readers, such as a product page during a sale.",
          watchOut: "Waiting requests add latency. A lock needs a timeout, so a dead loader does not block every reader."
        }
      ],
      choose: [
        "Start with cache-aside. It is the simplest policy and works with any cache.",
        "Move to read-through when every read follows one loading rule and you want that rule in one place.",
        "Add write-through when readers must see writes at once and you can afford two writes per update.",
        "Use write-behind for write-heavy counters where a few seconds of loss on a crash is acceptable.",
        "Use write-around for data that is written in bulk and rarely read back soon.",
        "Always set a TTL and a size limit, whatever policy you choose."
      ],
      reading: [
        { href: "/blog/cache-aside/", label: "Cache-aside" },
        { href: "/blog/read-through/", label: "Read-through" },
        { href: "/blog/write-through/", label: "Write-through" },
        { href: "/blog/write-behind/", label: "Write-behind" },
        { href: "/blog/write-around/", label: "Write-around" }
      ]
    },
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/read-through/", label: "Read-through" },
      { href: "/blog/write-through/", label: "Write-through" },
      { href: "/blog/write-behind/", label: "Write-behind" },
      { href: "/blog/write-around/", label: "Write-around" }
    ]
  },
  {
    slug: "read-through",
    title: "Read-Through",
    category: "Scale & Traffic",
    summary: "The cache owns the loader. Callers ask only the cache, and on a miss the cache loads the value from the database itself.",
    problem: {
      title: "Every service copies the same miss logic",
      scenario: "Four services read product 42 from PostgreSQL on a cache miss. Each one has its own copy of the miss code. The search service forgets the TTL, so its key never expires, and it keeps serving a price from three weeks ago.",
      points: [
        "The loading rule is copied, and the copies drift apart.",
        "One caller that skips the TTL keeps stale data for good.",
        "Each caller handles misses its own way, so the database load per miss is not controlled in one place."
      ]
    },
    solution: {
      intro: "Give the cache the loader. Callers ask the cache for a key and nothing else. On a miss, the cache runs the loader, stores the value with a TTL, and returns it. The loading rule lives in one place.",
      points: [
        "**One loader:** the rule for loading a product is written once, next to the cache.",
        "**The cache sets the TTL,** so no caller can store a key without one.",
        "**Every miss takes one path,** which makes misses easy to measure and to protect with request coalescing."
      ]
    },
    tradeoffs: [
      "The loader is on the read path. A slow query makes every miss slow.",
      "The cache needs a way to run a loader. In-process caches have one. Not every Redis client does.",
      "Concurrent misses for the same key can still reach the database together unless loads are coalesced."
    ],
    avoidWhen: [
      "Only one service reads the data, and its cache-aside code is short.",
      "The reads do not follow one lookup rule. Search results and reports have many shapes and do not fit one loader."
    ],
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/write-through/", label: "Write-through" },
      { href: "/blog/write-behind/", label: "Write-behind" },
      { href: "/blog/write-around/", label: "Write-around" }
    ]
  },
  {
    slug: "write-through",
    title: "Write-Through",
    category: "Scale & Traffic",
    summary: "Every write updates the database and the cache before it returns, so the cache never lags behind a successful write.",
    problem: {
      title: "A price change reaches the database, but not the cache",
      scenario: "The pricing team changes product 42 from 19.99 to 14.99. The write goes to PostgreSQL. The cache still holds 19.99, so product pages show the old price for the next 10 minutes. Checkout charges 14.99, and the page and the receipt disagree.",
      points: [
        "Readers see the old value until the TTL expires.",
        "A cache update that runs later, in a separate job, can run late or not at all.",
        "Two stores written in separate steps can disagree after a partial failure."
      ]
    },
    solution: {
      intro: "Update the database and the cache in the same write path, before the write returns. The database is written first. The cache then gets the new value, so the next read sees it without waiting for a TTL.",
      points: [
        "**Database first:** the cache is only updated after the database write succeeds.",
        "**Reads stay simple:** reads hit the cache and find the new value straight away.",
        "**Bounded failures:** if the cache write fails, the TTL limits how long the old value can live."
      ]
    },
    tradeoffs: [
      "Every write pays for two stores, so write latency is the sum of both.",
      "If the cache write fails after the database commit, the cache holds the old value until the TTL expires.",
      "Write-through only fills the cache for data that is written. Keys that are read but never written still need a loader."
    ],
    avoidWhen: [
      "Writes are very frequent. Each one would wait on two stores, so batch them or use write-behind.",
      "The cache must never be the reason a request fails, and the TTL is too long for the staleness you accept."
    ],
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/read-through/", label: "Read-through" },
      { href: "/blog/write-behind/", label: "Write-behind" },
      { href: "/blog/write-around/", label: "Write-around" }
    ]
  },
  {
    slug: "write-behind",
    title: "Write-Behind",
    category: "Scale & Traffic",
    summary: "A write updates the cache and returns at once. A background flush writes the database later, in batches.",
    problem: {
      title: "Counters overload the database one row at a time",
      scenario: "A product page gets 40,000 views a minute. Each view runs an UPDATE on the same row of product_stats. The row lock queues up, latency climbs, and every other query on that table slows down too.",
      points: [
        "A hot row takes one write at a time, so throughput is capped by its lock.",
        "Most of the work is repeated small updates to the same key.",
        "The writes compete with reads on the same table, so reads slow down as well."
      ]
    },
    solution: {
      intro: "Record each change in memory and return at once. A background job sums the pending changes for each key and writes one update per key every few seconds. Thousands of small writes become one update per key.",
      points: [
        "**Write path:** a memory update, with no database call.",
        "**Flush path:** every 5 seconds, one update per key with the summed change.",
        "**Failed batches go back** into memory and are retried on the next flush."
      ]
    },
    tradeoffs: [
      "Changes that are queued but not flushed are lost if the process crashes. The loss is bounded by the flush interval.",
      "Readers that go to the database see values that are seconds old.",
      "A failed batch must be put back, and two flushes must not run at once. Both need care in the code."
    ],
    avoidWhen: [
      "Each write must be durable before the request returns, such as an order or a payment.",
      "Users read the value right after writing it, and a delay of a few seconds would be visible."
    ],
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/read-through/", label: "Read-through" },
      { href: "/blog/write-through/", label: "Write-through" },
      { href: "/blog/write-around/", label: "Write-around" }
    ]
  },
  {
    slug: "write-around",
    title: "Write-Around",
    category: "Scale & Traffic",
    summary: "A write goes straight to the database and skips the cache. Reads fill the cache only for keys that are actually asked for.",
    problem: {
      title: "Bulk writes push hot keys out of the cache",
      scenario: "A nightly job archives 2 million order rows, and each write also sets a cache key. The cache fills in minutes, and the hot product keys are evicted to make room. The product pages are slow until morning traffic rebuilds the cache, and nobody reads most of the archived orders.",
      points: [
        "Data that is written and never read still takes cache space.",
        "Eviction removes the keys that users read most, so the cost lands on the busiest reads.",
        "Caching on write does work that most reads never use."
      ]
    },
    solution: {
      intro: "Skip the cache on writes. The write goes to the database only. A key enters the cache when it is first read, as in cache-aside, so the cache holds what people actually use.",
      points: [
        "**Write path:** the database only. The cache is not touched.",
        "**Read path:** a miss loads the row and stores it with a TTL.",
        "**Updates evict:** a changed row removes its cache key, so readers do not see the old value."
      ]
    },
    tradeoffs: [
      "A read right after a write misses the cache and goes to the database, so write-then-read flows are slower.",
      "If an update forgets to evict its key, readers see the old value until the TTL expires.",
      "After a deploy or a cache flush, every cold read hits the database at once."
    ],
    avoidWhen: [
      "Users read the data right after writing it, such as a profile they just edited, and the extra miss would be visible.",
      "The data is small and hot from the start, so warming the cache on write is what keeps latency low."
    ],
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/read-through/", label: "Read-through" },
      { href: "/blog/write-through/", label: "Write-through" },
      { href: "/blog/write-behind/", label: "Write-behind" }
    ]
  },
  {
    slug: "rate-limiter",
    title: "Rate Limiter",
    category: "Scale & Traffic",
    summary: "Cap how many requests each client can make, allow short bursts, and reject the excess quickly so the rest of the system stays healthy.",
    problem: {
      title: "One client floods the API",
      scenario: "A partner integration has a retry bug and sends 2,000 search requests a second. The search service runs out of database connections, and every other client sees slow responses or errors.",
      points: [
        "Without limits, one client can use capacity that belongs to everyone.",
        "Overload spreads: slow requests hold resources, and the timeouts cause more retries.",
        "Paid third-party quotas can be used up in minutes."
      ]
    },
    solution: {
      intro: "Track each client’s budget with a token bucket. Each request spends a token, and tokens refill at a steady rate up to a capacity. A request with no token gets 429 Too Many Requests with a Retry-After header.",
      points: [
        "**Bucket per client:** the key is an API key, user ID or IP address, depending on the trust model.",
        "**Burst and rate:** the capacity allows short bursts, and the refill rate sets the sustained limit.",
        "**Reject early:** answer 429 at the edge, before the request reaches the expensive parts of the system.",
        "**Share the state:** with several instances, keep the counters in a shared store such as Redis, or accept per-instance limits."
      ]
    },
    code: [
      {
        label: "Java / Bucket4j",
        language: "java",
        code: `@RestController
@RequestMapping("/search")
public class SearchController {

    private final SearchService searchService;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public ResponseEntity<SearchResults> search(@RequestHeader("X-Api-Key") String apiKey,
                                                @RequestParam String query) {
        Bucket bucket = buckets.computeIfAbsent(apiKey, key -> Bucket.builder()
                .addLimit(Bandwidth.builder()
                        .capacity(20)
                        .refillGreedy(10, Duration.ofSeconds(1))
                        .build())
                .build());

        if (!bucket.tryConsume(1)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", "1")
                    .build();
        }
        return ResponseEntity.ok(searchService.search(query));
    }
}`
      }
    ],
    tradeoffs: [
      "The map of buckets grows with every client. Evict idle keys, or use a bounded cache.",
      "With per-instance buckets, N nodes allow N times the limit unless the state is shared.",
      "Clients must honour Retry-After, or they will be rejected over and over. Limits also need product input."
    ],
    avoidWhen: [
      "Internal batch jobs that must finish. Throttling only delays their work.",
      "Traffic is far below capacity, so the extra code is not earning its keep."
    ]
  },
  {
    slug: "dead-letter-queue",
    title: "Dead-Letter Queue",
    category: "Messaging",
    summary: "Move messages that keep failing out of the main flow into a separate queue, so one bad message cannot block everything behind it.",
    problem: {
      title: "One poison message blocks the whole partition",
      scenario: "Message P-7 has a payload the consumer cannot parse. Each attempt fails, and the broker redelivers it forever. Every message behind it in the same partition waits, and consumer lag keeps growing.",
      points: [
        "A message that always fails is a poison message, and endless retries stall the queue.",
        "Dropping failed messages silently loses data.",
        "Engineers need the message and the error to investigate, not just a line in a log."
      ]
    },
    solution: {
      intro: "After a bounded number of attempts, publish the failed message to a dead-letter topic or queue, along with the error and the original metadata. The main consumer moves on. Engineers inspect the dead-letter queue, fix the cause, and replay the messages.",
      points: [
        "**Bounded retries:** retry a few times with a short backoff to catch transient faults.",
        "**Park with context:** the dead-letter record keeps the payload, headers, exception and attempt count.",
        "**Alert and own it:** a growing dead-letter queue is an incident. Give it an owner, a dashboard and an alert.",
        "**Replay safely:** after a fix, move the messages back to the main topic. Consumers must be idempotent."
      ]
    },
    tradeoffs: [
      "Replays change the order. A replayed message can arrive after newer messages for the same key.",
      "The dead-letter queue becomes a dumping ground unless someone watches it. Alert on its depth.",
      "Deserialisation failures happen before the listener runs, so they need an ErrorHandlingDeserializer."
    ],
    avoidWhen: [
      "Failures are always transient, and retrying until success is acceptable.",
      "No one will look at the dead-letter queue. Parking messages there only hides the problem."
    ],
    related: [
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" },
      { href: "/blog/transactional-outbox/", label: "Transactional outbox" }
    ]
  },
  {
    slug: "api-gateway",
    title: "API Gateway",
    category: "Microservices",
    summary: "Put one entry point in front of many services, so authentication, routing and rate limits live in one place.",
    problem: {
      title: "Clients know too much about the internal system",
      scenario: "A mobile app calls the orders, catalog and payments services directly. Each service implements its own token checks, and each one has its own host name. Moving the catalog to a new service breaks every app that has the old address, and a partner can call the payments service at any rate.",
      points: [
        "Clients are coupled to the internal layout, so every service move is a client change.",
        "Every service repeats authentication, logging and rate-limit logic, and the copies drift apart.",
        "There is no single place to see or control who is calling what."
      ]
    },
    solution: {
      intro: "Place an API gateway at the edge. Clients call one address, and the gateway authenticates the request, routes it to the right service, and applies limits before anything reaches the backend.",
      points: [
        "**One address:** clients see a stable public API, whatever the internal services look like.",
        "**Cross-cutting concerns at the edge:** token checks, API keys, quotas, TLS and request logging live in one place.",
        "**Routing:** paths and versions map to services, so services can be split, merged or moved behind the same URL.",
        "**Keep it thin:** the gateway routes and checks. Business logic stays in the services, or the gateway becomes a new monolith."
      ]
    },
    tradeoffs: [
      "The gateway is a critical path. It needs high availability, health checks and its own capacity planning.",
      "Routing logic in the gateway can drift into business rules. Keep the gateway thin and review it like any shared component.",
      "An extra network hop adds a little latency to every call."
    ],
    avoidWhen: [
      "There is a single service with one client, so the gateway would only add a hop.",
      "Services must be called directly for latency-critical internal traffic. Use a service mesh or internal routing there instead."
    ],
    related: [
      { href: "/blog/backend-for-frontend/", label: "Backend for frontend" },
      { href: "/blog/rate-limiter/", label: "Rate limiter" }
    ]
  },
  {
    slug: "backend-for-frontend",
    title: "Backend for Frontend",
    category: "Microservices",
    summary: "Give each client type its own backend, so the API fits the screens it serves instead of one generic shape for everyone.",
    problem: {
      title: "One generic API fits no client well",
      scenario: "Web and mobile share one generic API. The response carries every field either app might need, so mobile downloads about 48 KB to show 6 KB. Each new screen on one client forces a change to the shared API, and the mobile team waits on the web team.",
      points: [
        "The shared response is shaped for the most demanding client and wastes bandwidth for the rest.",
        "Client-specific needs pile up in one API, which becomes hard to change safely.",
        "Teams that own the UI queue behind teams that own the shared API."
      ]
    },
    solution: {
      intro: "Build one backend for each frontend. Each BFF calls the internal services, combines their answers, and returns exactly the shape its client needs. The team that builds the client owns its BFF.",
      points: [
        "**One API per client:** the web BFF returns dense tables, and the mobile BFF returns small cards.",
        "**Aggregate on the server:** a BFF makes several service calls and returns one response, which saves round trips on slow networks.",
        "**Independent change:** a new mobile screen changes only the mobile BFF.",
        "**Keep the BFF thin:** it adapts and combines. Domain rules stay in the services."
      ]
    },
    alternatives: {
      title: "You do not always need a BFF per channel",
      intro: "A separate BFF for every channel is the cleanest split, but it is not the only way to get client-shaped responses. Each option below trades ownership and deploy independence for less infrastructure. Pick the one that matches how many channels you run, how different their screens are, and how many teams own them.",
      options: [
        {
          title: "1. One BFF that adapts by channel",
          body: "One service serves every channel. Spring Mobile reads the User-Agent header that the client sends and gives the controller a Device object. Each channel has a mapper that claims the devices it serves, so the channels share one deploy and one owner, but their response shapes stay apart.",
          fitsWhen: "Two or three channels with similar data, owned by one team.",
          watchOut: "Keep each mapper in its own file. Without that, the BFF turns into one large file full of `if (device.isMobile())` branches. Also make sure the client or gateway forwards the User-Agent header.",
          code: [
            {
              label: "Spring Boot (Java)",
              language: "java",
              code: `@Configuration
public class DeviceConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new DeviceResolverHandlerInterceptor());
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new DeviceHandlerMethodArgumentResolver());
    }
}

@RestController
@RequestMapping("/v1/home")
public class HomeController {

    private final CatalogClient catalog;
    private final OrderClient orders;
    private final List<HomeMapper> mappers;

    public HomeController(CatalogClient catalog, OrderClient orders, List<HomeMapper> mappers) {
        this.catalog = catalog;
        this.orders = orders;
        this.mappers = mappers;
    }

    @GetMapping
    public HomeView home(Device device, @AuthenticationPrincipal Jwt user) {
        // Spring Mobile has already read the User-Agent. The first mapper that claims this device wins.
        HomeMapper mapper = mappers.stream()
                .filter(m -> m.supports(device))
                .findFirst()
                .orElseThrow();

        // The service calls are the same for every channel. Only the counts and the shape differ.
        HomeData data = new HomeData(
                catalog.featured(user.getSubject(), mapper.featuredCount()),
                orders.recentSummaries(user.getSubject(), mapper.orderCount()));
        return mapper.toView(data);
    }
}

public interface HomeMapper {
    boolean supports(Device device);
    int featuredCount();
    int orderCount();
    HomeView toView(HomeData data);
}

@Component
public class DesktopHomeMapper implements HomeMapper {

    public boolean supports(Device device) { return device.isNormal(); }
    public int featuredCount() { return 12; }
    public int orderCount() { return 10; }

    public HomeView toView(HomeData data) {
        // Dense rows with price, stock and order status, for a wide table on screen.
        return new HomeView(
                data.featured().stream().map(DesktopRow::from).toList(),
                data.orders().stream().map(OrderRow::withLineItems).toList());
    }
}

@Component
public class MobileHomeMapper implements HomeMapper {

    // Phones and tablets both get the card layout.
    public boolean supports(Device device) { return device.isMobile() || device.isTablet(); }
    public int featuredCount() { return 5; }
    public int orderCount() { return 3; }

    public HomeView toView(HomeData data) {
        // Small cards with a thumbnail, and order summaries without line items.
        return new HomeView(
                data.featured().stream().map(MobileCard::from).toList(),
                data.orders().stream().map(OrderSummary::from).toList());
    }
}

// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <!-- Spring Mobile targets javax.servlet, so use Spring Boot 2.7 rather than 3.x. -->
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>2.7.18</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>home-bff</artifactId>
    <version>1.0.0</version>
    <name>home-bff</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- Reads the Jwt used by @AuthenticationPrincipal -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
        </dependency>

        <!-- Device detection from the User-Agent header -->
        <dependency>
            <groupId>org.springframework.mobile</groupId>
            <artifactId>spring-mobile-device</artifactId>
            <version>1.1.5.RELEASE</version>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>

# file: application.properties
# Spring Boot reads the Jwt issuer and the base URLs of the services that the mappers call.
spring.application.name=home-bff
server.port=8081
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://auth.example.com/realms/shop
catalog.base-url=http://catalog-service
orders.base-url=http://orders-service`
            }
          ]
        },
        {
          title: "2. Let the client choose the fields",
          body: "Expose one API where the client asks for the fields it needs. GraphQL does this by default: the query names the fields, and the server returns only those. In REST, the same idea works with sparse fieldsets (`?fields=id,title,thumbUrl`) or an `expand` parameter for nested data. Clients get the shape they need without a server per screen.",
          fitsWhen: "Clients differ mostly in which fields they show, not in the screens they build.",
          watchOut: "Clients can ask for expensive queries. Add depth limits, query cost checks or persisted queries. HTTP caching is also harder than with fixed URLs."
        },
        {
          title: "3. Trim responses at the API gateway",
          body: "The API gateway removes fields, renames them or routes by header using transformation plugins or mapping templates. A gateway such as Kong, Apigee or AWS API Gateway can do this without any new service. It is a good place for simple trimming and routing rules.",
          fitsWhen: "The change is only removing or renaming fields, and no data needs to be combined.",
          watchOut: "Gateways are weak at orchestration. Calling three services and merging the results belongs in a service, not in gateway policy."
        },
        {
          title: "4. Thin adapters at the edge",
          body: "A small function at the CDN edge, such as Cloudflare Workers or Lambda@Edge, handles channel details: it reads device headers, picks image sizes and trims payloads. It then calls one shared API. The function holds no business logic and no state, so it is cheap to run and deploy.",
          fitsWhen: "Channel differences are about devices, images and caching, not about data.",
          watchOut: "Edge runtimes have limits on time, memory and libraries. Keep domain rules out of the edge."
        },
        {
          title: "5. Server-driven composition",
          body: "The backend returns a description of the screen: a list of sections, each with a component type and its data. One composition service serves every channel, and each client has a generic renderer that draws the sections. Screen changes ship from the server without a client release.",
          fitsWhen: "Content-heavy apps with many screens that change often, where many clients render the same building blocks.",
          watchOut: "The client renderer becomes a product of its own. Version the section types carefully, so old app builds keep working."
        }
      ],
      choose: [
        "**One or two channels with the same data:** use one generic API with sparse fields.",
        "**Two to four channels, one team:** use one BFF with a mapper per channel.",
        "**Channels owned by separate teams that release on their own schedule:** keep a BFF per channel, as described above.",
        "**Clients that differ mainly in the fields they read, and you want each client to shape its own queries:** use GraphQL. The client names the fields in each query, so one schema serves every channel.",
        "**Only trimming or header routing:** use gateway transforms or edge adapters.",
        "**Frequent screen changes across many channels:** use server-driven composition."
      ],
      reading: [
        { href: "/blog/graphql-explained-simply/", label: "GraphQL Explained Simply: Why It Exists and How to Use It" }
      ]
    },
    tradeoffs: [
      "Each BFF is more code to build, deploy and monitor. The benefit is worth it when there are a few distinct clients, not dozens.",
      "Shared logic can be duplicated across BFFs. Move domain rules into services, not into several BFFs.",
      "Each BFF needs its own owner, or it turns into an unowned layer."
    ],
    avoidWhen: [
      "There is one client, or the clients need the same data in the same shape.",
      "The clients are close enough that a configurable generic API is simpler to run."
    ],
    related: [
      { href: "/blog/api-gateway/", label: "API gateway" },
      { href: "/blog/database-per-service/", label: "Database per service" }
    ]
  },
  {
    slug: "database-per-service",
    title: "Database per Service",
    category: "Microservices",
    summary: "Let each service own its data store, and reach that data only through the owner’s API, so schemas can change independently.",
    problem: {
      title: "A shared database couples every team",
      scenario: "Orders, billing and shipping all read and write one database. A column rename in orders breaks billing reports and a shipping job. Every schema change needs a meeting, and no team can deploy without checking the others.",
      points: [
        "Shared tables are a hidden API. Any team can depend on them, and nobody owns them.",
        "Schema changes become cross-team projects, so the system changes more slowly over time.",
        "One team’s heavy query can slow down another team’s service."
      ]
    },
    solution: {
      intro: "Each service gets its own datastore and is the only writer to it. Other services ask the owner through its API, or react to its events. The owner decides what its schema looks like and when it changes.",
      points: [
        "**Single owner:** only the service writes to its tables. The schema becomes a private implementation detail.",
        "**Reach data through the API:** billing asks orders for an order summary instead of joining into its tables.",
        "**Choose the right store per service:** a search service can use a different database from a ledger.",
        "**Plan for the cost:** cross-service queries and transactions move to APIs, events, or sagas."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `// billing-service: never reads the orders database
@Service
public class InvoiceService {

    private final OrdersClient orders;       // HTTP client for orders-service
    private final InvoiceRepository invoices; // billing's own database

    public InvoiceService(OrdersClient orders, InvoiceRepository invoices) {
        this.orders = orders;
        this.invoices = invoices;
    }

    public Invoice createInvoice(String orderId) {
        OrderSummary order = orders.getSummary(orderId);  // the owner's API
        return invoices.save(Invoice.from(order));       // billing's own table
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `spring:
  datasource:
    url: jdbc:postgresql://billing-db:5432/billing
    username: \${BILLING_DB_USER}
    password: \${BILLING_DB_PASSWORD}`
      }
    ],
    tradeoffs: [
      "Queries that join across services now need API composition, a read model, or a reporting pipeline.",
      "Transactions spanning services need sagas and compensations instead of one commit.",
      "More databases means more operations work: backups, upgrades, monitoring and credentials for each one."
    ],
    avoidWhen: [
      "A small team owns a small system, so the coordination cost of separate stores outweighs the benefit.",
      "Two services are so tightly coupled that they really are one service. Merge them first."
    ],
    related: [
      { href: "/blog/cqrs/", label: "CQRS" },
      { href: "/blog/saga/", label: "Saga" },
      { href: "/blog/sharding/", label: "Sharding" }
    ]
  },
  {
    slug: "cqrs",
    title: "CQRS",
    category: "Data Consistency",
    summary: "Split writes and reads into separate models, so commands can enforce rules while queries get a shape built for the screen.",
    problem: {
      title: "One model cannot serve writes and reads equally well",
      scenario: "The order model enforces rules such as “an order can be paid once” and carries normalised tables for those checks. The support dashboard needs a joined view of customers, orders and shipments, filtered and sorted in five ways. The dashboard queries slow down the checkout writes on the same tables.",
      points: [
        "Write rules want a normalised model, while reads want a denormalised shape for each screen.",
        "Heavy reads compete with writes for the same connections, locks and indexes.",
        "Every new view means changing the model that protects the data."
      ]
    },
    solution: {
      intro: "Use one model for commands, which change state and enforce invariants, and separate read models for queries. The write side publishes events, and projectors build each read model from them.",
      points: [
        "**Commands:** validate and apply changes in the write model, then publish what happened as an event.",
        "**Projectors:** consume events and maintain denormalised views, one per screen or query need.",
        "**Queries:** read the views directly, so they never touch the write model.",
        "**Eventual consistency:** a view may lag the write side briefly, so the UI should expect that."
      ]
    },
    tradeoffs: [
      "Two models to keep in step. Projectors must be idempotent and be able to rebuild a view from scratch.",
      "Reads can be stale for a short time, so the UI must handle “payment received, status updating”.",
      "More moving parts: events, projectors, and monitoring of the lag between write and read."
    ],
    avoidWhen: [
      "Reads and writes are simple and the same model serves both well.",
      "The UI must show the result of a write immediately, and the team does not want to design around lag."
    ],
    related: [
      { href: "/blog/transactional-outbox/", label: "Transactional outbox" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "competing-consumers",
    title: "Competing Consumers",
    category: "Messaging",
    summary: "Run several workers on one queue, so each message is handled by exactly one of them and throughput grows with the number of workers.",
    problem: {
      title: "One consumer cannot keep up with the producer",
      scenario: "An order service publishes 120 messages a second to a queue. A single consumer processes about 40 a second. The backlog grows to 900,000 messages overnight, and the customers’ confirmation emails arrive hours late.",
      points: [
        "Throughput is capped by a single consumer, and the backlog only grows while the producer runs.",
        "Scaling the producer alone makes the imbalance worse.",
        "Every message waits behind the backlog, so latency becomes unpredictable."
      ]
    },
    solution: {
      intro: "Start several consumers that read from the same queue or consumer group. The broker hands each message to one consumer, so the work is shared instead of repeated.",
      points: [
        "**Shared work:** each message is delivered to one consumer in the group, so adding consumers adds throughput.",
        "**Failover:** if a consumer dies before acknowledging, its message is redelivered to another.",
        "**Scale on backlog:** autoscale the consumers on queue depth or lag, then scale back down when the queue is empty.",
        "**Plan for the limits:** in Kafka, the consumer count cannot exceed the partition count for a topic."
      ]
    },
    code: [
      {
        label: "Java / Spring Kafka",
        language: "java",
        code: `@Component
public class ConfirmationEmailListener {

    private final EmailSender emailSender;

    public ConfirmationEmailListener(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    // Consumers in the same group share the topic's partitions.
    @KafkaListener(topics = "orders.events", groupId = "confirmation-emails", concurrency = "3")
    public void onOrderPlaced(OrderPlaced event) {
        emailSender.sendConfirmation(event.orderId()); // must be idempotent, see the idempotent consumer pattern
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `spring:
  kafka:
    consumer:
      group-id: confirmation-emails
      enable-auto-commit: false
    listener:
      ack-mode: record`
      }
    ],
    tradeoffs: [
      "Ordering is not guaranteed across workers. Messages for the same key stay ordered only within one partition.",
      "Handlers must be idempotent, because a crashed worker’s message is redelivered.",
      "Extra workers can overload a downstream dependency. Limit concurrency to what the dependency can handle."
    ],
    avoidWhen: [
      "Messages must be processed strictly in order for the whole stream, and one consumer is fast enough.",
      "The work is cheap and the producer is slow. A single consumer is simpler and fine."
    ],
    related: [
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" },
      { href: "/blog/dead-letter-queue/", label: "Dead-letter queue" }
    ]
  },
  {
    slug: "load-shedding",
    title: "Load Shedding",
    category: "Resilience",
    summary: "When a service is overloaded, refuse low-priority work quickly so the requests that matter still get served.",
    problem: {
      title: "Overload makes everything slow",
      scenario: "A flash sale drives traffic to 140% of capacity. Requests queue up, latency reaches 9 seconds, and clients time out and retry. The retries add more load, so checkout slows down along with the browsing pages that caused the spike.",
      points: [
        "When a service accepts more work than it can finish, every request gets slower, including the important ones.",
        "Timeouts and retries multiply the load, which makes overload worse.",
        "A service that is drowning serves almost no one, even though it could serve many people if it refused some."
      ]
    },
    solution: {
      intro: "Measure load and refuse work early when it is above capacity. Reject low-priority requests with a cheap 503 and Retry-After, and keep the capacity for requests that matter most.",
      points: [
        "**Decide early:** refuse at the edge of the service, before the request uses a thread, a connection or a database call.",
        "**Set priorities:** checkout and payments are kept, while browse, search and recommendations are shed first.",
        "**Keep it cheap:** a 503 with Retry-After costs almost nothing to produce, so the service can answer many refusals.",
        "**Recover automatically:** once load falls, the shedding stops and clients come back gradually."
      ]
    },
    code: loadSheddingCode,
    tradeoffs: [
      "Some users get refused, and the priority rules are a product decision as much as a technical one.",
      "Thresholds need tuning from real measurements. Too strict and the service idles; too loose and it still drowns.",
      "Shedding hides the root cause if nobody watches the rejection rate."
    ],
    avoidWhen: [
      "The service has spare capacity most of the time and overload is rare. Scale out instead.",
      "Every request is equally important and no request can be refused, so only scaling or queuing will do."
    ],
    related: [
      { href: "/blog/rate-limiter/", label: "Rate limiter" },
      { href: "/blog/circuit-breaker/", label: "Circuit breaker" }
    ]
  },
  {
    slug: "canary-release",
    title: "Canary Release",
    category: "Release & Operations",
    summary: "Send a small share of real traffic to a new version, compare it with the stable one, and roll back in seconds if it misbehaves.",
    problem: {
      title: "A full release is an all-or-nothing bet",
      scenario: "A new version of checkout ships to every user at once. A bug in a rarely used payment path produces errors for 8% of requests. By the time the alerts fire, every customer has seen the failure, and the rollback takes twenty minutes of redeploys.",
      points: [
        "Testing cannot match production traffic, so some problems only appear at full load.",
        "A release that reaches everyone at once has no safe way to limit the damage.",
        "Slow rollbacks extend the outage, because the old version must be redeployed."
      ]
    },
    solution: {
      intro: "Run the new version next to the stable one, and route a small, controlled share of real traffic to it. Compare its errors and latency with the stable version, grow the share if the metrics hold, and send everything back to the stable version if they do not.",
      points: [
        "**Deploy, then release:** the new version can be running with no users on it.",
        "**Start small:** route 1–5% of traffic first, and choose users or regions that tolerate issues.",
        "**Compare fairly:** judge the canary against the stable version under the same load, not against a fixed threshold.",
        "**Roll back by routing:** shifting traffic back takes seconds, with no redeploy."
      ]
    },
    tradeoffs: [
      "Canaries need solid metrics, per version, for errors and latency. Without them, a canary is just a slow release.",
      "Both versions must work with the same data and APIs during the overlap, so schema changes need an expand-then-contract plan.",
      "Users in the canary can see inconsistent behaviour between requests, so keep sessions sticky where it matters."
    ],
    avoidWhen: [
      "The change is trivial and fully covered by tests, and the traffic is too small for a meaningful comparison.",
      "The change cannot run alongside the old version, such as a destructive migration with no compatible path."
    ],
    related: [
      { href: "/blog/api-gateway/", label: "API gateway" },
      { href: "/blog/load-shedding/", label: "Load shedding" }
    ]
  },
  {
    slug: "sharding",
    title: "Sharding",
    category: "Scale & Traffic",
    summary: "Split data across several databases by a key, so each one holds a slice of the load and capacity grows by adding shards.",
    problem: {
      title: "One database cannot hold or serve all the data",
      scenario: "The orders table has grown to 4 billion rows and keeps adding about 20 million a day. Every order writes to one primary database, and its write queue is getting longer each month. The primary index on customer and date no longer fits in memory, so lookups that used to take milliseconds now read from disk. Nightly backups take 14 hours, and a schema change locks the table for most of an afternoon. The team has already moved to the largest machine the cloud provider sells, and that is still not enough.",
      points: [
        "**Writes have one entry point:** every insert and update goes through a single primary, so write throughput is capped by that machine. Read replicas cannot help, because they only copy the primary.",
        "**The working set outgrows memory:** when the hot indexes no longer fit in RAM, queries turn into random disk reads and p99 latency climbs even when traffic is flat.",
        "**Maintenance scales with total size:** backups, restores, index rebuilds and schema migrations all take time in proportion to the whole dataset, so maintenance windows keep growing.",
        "**One failure affects everyone:** a single database that is overloaded or down takes every customer with it. There is no way to isolate a slow tenant from the rest.",
        "**Vertical scaling has a ceiling:** the price of larger machines rises faster than their capacity, and there is a largest size you can buy. Each upgrade also needs a longer migration and a risky cutover."
      ]
    },
    solution: {
      intro: "Split the data horizontally. Choose a shard key, such as the customer ID, and place each key on one of several independent databases, called shards. Every shard has the same schema but holds only its own slice of the rows. A routing layer, either in the application, a proxy, or a small lookup service, computes the owning shard for each request. Most requests then touch one shard, and each shard's writes, indexes and backups shrink in proportion to its slice.",
      points: [
        "**Choose the key from the access pattern:** pick the attribute that most queries filter on and that spreads writes evenly. For an orders system that is usually the customer ID. Queries that include the key hit one shard. Queries without it must check every shard.",
        "**Keep related rows together:** store a customer, their orders and their order lines on the same shard. Most transactions then stay inside one database, and cross-shard coordination is needed only for the rare operations that span customers.",
        '**Route by hash or range:** hashing the key spreads rows evenly across shards, but it breaks range scans such as "orders from last week". Range sharding keeps neighbouring keys together and is simple to split later, but it can concentrate load on the newest range.',
        "**Watch for hot keys:** one very active customer, or a field with few distinct values such as country or status, can send most writes to one shard. Split such keys with a suffix or a composite key, such as customer ID plus a bucket number, and combine the results on read.",
        "**Plan resharding from day one:** keep a directory that maps key ranges or buckets to shards, or use consistent hashing, so that adding a shard moves only a fraction of the data. Copy data in the background, then switch reads and writes over one range at a time."
      ]
    },
    tradeoffs: [
      "Queries that span shards, such as a global report, must fan out to every shard and merge the results.",
      "Transactions across shards need sagas or two-phase commit, and both are costly.",
      "Changing the shard count with simple modulo hashing moves most keys. Consistent hashing or a shard directory limits that movement."
    ],
    avoidWhen: [
      "The data fits comfortably on one well-sized database, and read replicas already meet the load.",
      "Most queries cannot be answered from one shard, so every request would fan out anyway."
    ],
    related: [
      { href: "/blog/database-per-service/", label: "Database per service" },
      { href: "/blog/cache-aside/", label: "Cache-aside" }
    ]
  },
  {
    slug: "strangler-fig",
    title: "Strangler Fig",
    category: "Microservices",
    summary: "Replace a legacy system one slice at a time behind a facade, instead of rewriting it in one risky release.",
    problem: {
      title: "A big-bang rewrite stalls and fails",
      scenario: "A ten-year-old monolith holds billing, orders and catalog in one deployable. A full rewrite is planned for two years. Halfway through, the business changes its rules, the rewrite falls behind, and the old system keeps running with no clear end date.",
      points: [
        "A rewrite delivers no value until the very end, so it is hard to fund and easy to cancel.",
        "The old and new systems drift apart while both change.",
        "A single cutover date concentrates all the risk in one night.",
        "Teams keep patching the legacy code because they cannot wait for the rewrite."
      ]
    },
    solution: {
      intro: "Put a facade (a gateway or proxy) in front of the legacy system. Move one capability at a time to a new service, route its traffic there, and retire the old code once nothing uses it.",
      points: [
        "Clients call the facade and never see the migration. Routes decide which backend answers.",
        "Each slice is small, ships on its own, and can be rolled back by changing one route.",
        "The legacy system shrinks as slices are removed, until only the facade and remaining code are left.",
        "Pick slices with clear boundaries and few shared tables. Data ownership moves with the slice."
      ]
    },
    code: [
      {
        label: "Spring Cloud Gateway routes",
        language: "yaml",
        code: `spring:
  cloud:
    gateway:
      routes:
        - id: invoices
          uri: http://invoices-service:8080
          predicates:
            - Path=/invoices/**
        - id: legacy-monolith
          uri: http://monolith:8080
          predicates:
            - Path=/**`
      }
    ],
    tradeoffs: [
      "The facade becomes a critical component and needs its own monitoring, scaling and ownership.",
      "Data still shared with the monolith needs a sync strategy during the migration, which adds temporary complexity.",
      "Migration can take years. Teams must keep funding it after the first slice is visible."
    ],
    avoidWhen: [
      "The system is small enough that a planned rewrite is realistic in one release window.",
      "The legacy system cannot be fronted by a proxy, for example because its protocol or clients cannot be redirected."
    ],
    related: [
      { href: "/blog/api-gateway/", label: "API gateway" },
      { href: "/blog/database-per-service/", label: "Database per service" }
    ]
  },
  {
    slug: "service-discovery",
    title: "Service Discovery",
    category: "Microservices",
    summary: "Let services find each other by name at runtime, so addresses can change without editing configuration.",
    problem: {
      title: "Hard-coded addresses break as instances come and go",
      scenario: "The checkout service has the orders service address in its config file. Autoscaling starts three new orders instances and retires two old ones. Checkout keeps calling the dead addresses and returns errors until someone edits the config and redeploys.",
      points: [
        "Instance addresses change on every deploy, scale event or failure.",
        "Manual config edits are slow and easy to get wrong across many services.",
        "Clients keep sending traffic to instances that are no longer running.",
        "Load is uneven when clients cache one address and never see new instances."
      ]
    },
    solution: {
      intro: "Each instance registers itself with a registry when it starts and removes itself when it stops. Clients look up a service name and receive the live addresses.",
      points: [
        "Instances send heartbeats. The registry evicts any instance that stops answering.",
        "Clients ask the registry by logical name, then pick an instance with client-side load balancing.",
        "In Kubernetes the platform does this with DNS and Services, so the same idea applies without a separate registry.",
        "Lookups should be cached briefly and refreshed, so a registry outage does not stop every call."
      ]
    },
    code: [
      {
        label: "Java / Spring Cloud",
        language: "java",
        code: `@Configuration
public class ClientConfig {

    @Bean
    @LoadBalanced
    RestTemplate restTemplate() {
        return new RestTemplate();
    }
}

@Service
public class CheckoutService {

    private final RestTemplate restTemplate;

    public CheckoutService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public Order fetchOrder(long id) {
        // "orders" is a service name, not a host. The load balancer resolves it.
        return restTemplate.getForObject("http://orders/orders/{id}", Order.class, id);
    }
}`
      }
    ],
    tradeoffs: [
      "The registry is another dependency. Run it highly available, and make clients tolerate short outages.",
      "Heartbeat timeouts create a window where dead instances still receive traffic.",
      "Client-side discovery puts load-balancing logic in every service. Server-side discovery moves it into the platform."
    ],
    avoidWhen: [
      "There are only a few fixed hosts that rarely change, so a config file is simpler and clear enough.",
      "The platform already provides DNS-based discovery, and adding a registry would duplicate it."
    ],
    related: [
      { href: "/blog/service-mesh-sidecar/", label: "Sidecar and service mesh" },
      { href: "/blog/health-checks/", label: "Health checks" }
    ]
  },
  {
    slug: "service-mesh-sidecar",
    title: "Sidecar and Service Mesh",
    category: "Microservices",
    summary: "Move retries, encryption and metrics out of application code and into a proxy that runs beside each service.",
    problem: {
      title: "Every service reimplements the network",
      scenario: "Twenty services are written in four languages. Each one has its own retry rules, timeouts and TLS setup. A security review asks for mutual TLS everywhere, and each team estimates weeks of work. Some services have no metrics at all.",
      points: [
        "Network behaviour differs by language and by team, so it is hard to reason about in production.",
        "Security changes such as mTLS require changes in every service.",
        "Observability is inconsistent, so cross-service problems are hard to see.",
        "Fixing a retry bug means redeploying many services."
      ]
    },
    solution: {
      intro: "Run a proxy (the sidecar) next to each service instance. All traffic goes through the proxies. A control plane configures every proxy from one place.",
      points: [
        "The proxy handles mTLS, retries, timeouts, and request metrics for the service it sits beside.",
        "The application code calls its neighbour as before, and the proxy does the rest.",
        "The control plane pushes policy and certificates to all proxies, so a rule change applies without redeploying services.",
        "Retries must be bounded. Retrying on every hop can multiply load during an outage."
      ]
    },
    code: [
      {
        label: "Istio: retries and strict mTLS",
        language: "yaml",
        code: `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: orders
spec:
  hosts:
    - orders
  http:
    - route:
        - destination:
            host: orders
      retries:
        attempts: 3
        perTryTimeout: 2s
        retryOn: 5xx,connect-failure
---
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
spec:
  mtls:
    mode: STRICT`
      }
    ],
    tradeoffs: [
      "Each pod gets an extra proxy, which uses CPU, memory and adds a small amount of latency.",
      "A mesh adds a control plane to operate, upgrade and debug.",
      "Some failures move out of view. Teams need to know which layer retried or rejected a request."
    ],
    avoidWhen: [
      "There are only a few services, and a shared client library already handles retries and TLS well.",
      "The team cannot yet run the platform reliably. A mesh that is misconfigured can break everything at once."
    ],
    related: [
      { href: "/blog/retry-with-backoff/", label: "Retry with backoff and jitter" },
      { href: "/blog/service-discovery/", label: "Service discovery" }
    ]
  },
  {
    slug: "api-composition",
    title: "API Composition",
    category: "Microservices",
    summary: "Build one response by calling several services in parallel and merging their answers in a composer.",
    problem: {
      title: "One screen needs data from many services",
      scenario: "The order page needs the order, the customer and the shipment. Each lives in its own service. The browser makes three calls, one waits for the others, and on a slow network the page takes seconds to render.",
      points: [
        "The client must know every service and the order in which to call them.",
        "Sequential calls add their latencies together.",
        "Mobile clients on poor networks pay the cost of every extra round trip.",
        "Joining data in the client duplicates logic across web, mobile and partner apps."
      ]
    },
    solution: {
      intro: "A composer endpoint receives one request, calls the needed services in parallel, joins the results, and returns one view shaped for the client.",
      points: [
        "Independent calls run in parallel, so the total latency is close to the slowest call, not the sum.",
        "Each service keeps its own data and API. The join happens in the composer, not in a shared database.",
        "Set a timeout per downstream call. If a non-essential part is slow, return the rest and mark that part unavailable.",
        "Composition is read-only. Writes should go directly to the owning service."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@GetMapping("/order-view/{id}")
public OrderView orderView(@PathVariable long id) {
    CompletableFuture<Order> order =
            CompletableFuture.supplyAsync(() -> orders.get(id), pool);

    CompletableFuture<Shipment> shipment =
            CompletableFuture.supplyAsync(() -> shipments.forOrder(id), pool)
                    .completeOnTimeout(Shipment.unavailable(), 300, TimeUnit.MILLISECONDS);

    // The customer lookup needs the order's customer id, so it runs after the order arrives.
    CompletableFuture<OrderView> view = order.thenCompose(o ->
            CompletableFuture.supplyAsync(() -> customers.get(o.customerId()), pool)
                    .thenCombine(shipment, (c, s) -> new OrderView(o, c, s)));

    return view.join();
}`
      }
    ],
    tradeoffs: [
      "The composer adds a hop and a new component to run and monitor.",
      "Composed responses can be inconsistent if the services change between calls.",
      "Compositions tend to grow. Without discipline, the composer starts to hold business logic."
    ],
    avoidWhen: [
      "The view needs a transactional, consistent snapshot across services. Use a read model instead (see CQRS).",
      "A single service already owns all the data the screen needs."
    ],
    related: [
      { href: "/blog/backend-for-frontend/", label: "Backend for frontend" },
      { href: "/blog/cqrs/", label: "CQRS" }
    ]
  },
  {
    slug: "event-sourcing",
    title: "Event Sourcing",
    category: "Data Consistency",
    summary: "Store every change as an immutable event, and compute the current state by replaying those events.",
    problem: {
      title: "Overwriting rows loses the history",
      scenario: "An order row is updated from PENDING to PAID to SHIPPED. Support asks why an order was refunded last month, and nobody can tell. The status column only shows the latest value, and the audit table was never kept up to date.",
      points: [
        "Updating a row in place discards what happened before.",
        "Audit logs written separately can drift from the real state.",
        "Rebuilding a new read view needs the history, which the database no longer has.",
        "Debugging a bad state means guessing how it got there."
      ]
    },
    solution: {
      intro: "Record each change as an event such as OrderPlaced or PaymentReceived. Events are appended and never updated. The current state is a fold over the events.",
      points: [
        "The event log is the source of truth. Any past state can be rebuilt by replaying up to a point in time.",
        "New read models can be built later from the same events, without changing the writer.",
        "Snapshots store the state every N events, so replays start from the latest snapshot instead of the beginning.",
        "Events are named in business language, so the history reads like a story."
      ]
    },
    code: [
      {
        label: "Java 21",
        language: "java",
        code: `public sealed interface OrderEvent permits OrderPlaced, PaymentReceived, Shipped {}

public record OrderPlaced(long orderId, BigDecimal total) implements OrderEvent {}
public record PaymentReceived(long orderId, BigDecimal amount) implements OrderEvent {}
public record Shipped(long orderId) implements OrderEvent {}

public final class Order {

    private String status = "NEW";
    private BigDecimal total = BigDecimal.ZERO;

    // Current state is a fold over the events, applied in order.
    public static Order replay(List<OrderEvent> history) {
        Order order = new Order();
        history.forEach(order::apply);
        return order;
    }

    private void apply(OrderEvent event) {
        switch (event) {
            case OrderPlaced e -> { status = "PENDING"; total = e.total(); }
            case PaymentReceived e -> status = "PAID";
            case Shipped e -> status = "SHIPPED";
        }
    }
}`
      }
    ],
    tradeoffs: [
      "Querying current state directly is harder. Pair the log with read models (CQRS) for common queries.",
      "Event schemas live for years, so changes need versioning and upcasting of old events.",
      "Replays and projections add operational work, and bugs in old handlers can be replayed too."
    ],
    avoidWhen: [
      "The business needs only the current value and no audit trail, so a plain table is simpler.",
      "The team is not ready to handle schema evolution, eventual consistency and rebuilds."
    ],
    related: [
      { href: "/blog/cqrs/", label: "CQRS" },
      { href: "/blog/transactional-outbox/", label: "Transactional outbox" }
    ]
  },
  {
    slug: "read-replicas",
    title: "Read Replicas",
    category: "Scale & Traffic",
    summary: "Copy the primary database to replicas and send read-heavy traffic to them, while writes stay on the primary.",
    problem: {
      title: "Reads slow down writes on one database",
      scenario: "A product catalogue is read thousands of times per second but changed a few times an hour. Reports and search run on the same primary that takes orders. During peak sales, slow reports block order writes.",
      points: [
        "Reads and writes compete for the same CPU, connections and locks.",
        "Scaling a single primary up has a ceiling, and it gets expensive.",
        "Heavy reports affect latency for customers who are trying to pay.",
        "One database becomes a single point of load even when it has spare capacity elsewhere."
      ]
    },
    solution: {
      intro: "Replicas receive a copy of the primary’s changes. Read queries go to replicas, and writes go to the primary, which keeps its capacity for changes.",
      points: [
        "Replicas can be added for more read capacity, and they can be placed closer to users.",
        "Replication is usually asynchronous, so replicas lag behind the primary by some amount.",
        "Read-your-own-writes matters. After a user saves something, send their reads to the primary for a short window, or check the replica’s position first.",
        "Reports and analytics can use a dedicated replica so they never affect customer traffic."
      ]
    },
    code: [
      {
        label: "Java / Spring routing",
        language: "java",
        code: `public class ReadWriteRoutingDataSource extends AbstractRoutingDataSource {

    @Override
    protected Object determineCurrentLookupKey() {
        // Read-only transactions go to a replica. Everything else goes to the primary.
        return TransactionSynchronizationManager.isCurrentTransactionReadOnly()
                ? "replica"
                : "primary";
    }
}

@Service
public class CatalogService {

    @Transactional(readOnly = true)
    public List<Product> search(String term) {
        return productRepository.findByNameContaining(term);
    }
}`
      }
    ],
    tradeoffs: [
      "Replication lag means reads can return stale data. Every read path needs to accept that or be routed to the primary.",
      "Each replica adds cost and replication load on the primary.",
      "Failover requires promoting a replica, and applications must reconnect to the new primary."
    ],
    avoidWhen: [
      "The read load is small, or the primary can handle it after an index or cache fix.",
      "Every read must be perfectly current, such as a balance check that must see the latest debit."
    ],
    related: [
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/sharding/", label: "Sharding" }
    ]
  },
  {
    slug: "consistent-hashing",
    title: "Consistent Hashing",
    category: "Scale & Traffic",
    summary: "Map keys and nodes onto a ring so adding or removing a node moves only a small share of keys.",
    problem: {
      title: "Adding one cache node flushes the whole cache",
      scenario: "A cache cluster uses server = hash(key) % 3. The team adds a fourth node. Almost every key now maps to a different server, so the cache is effectively empty and the database takes a spike of misses.",
      points: [
        "With modulo placement, changing the node count moves most keys.",
        "Every move is a cache miss, and misses hit the database at the same time.",
        "Scaling a cluster becomes risky, so teams avoid doing it.",
        "Load can become uneven when nodes are unevenly spaced."
      ]
    },
    solution: {
      intro: "Place each node at several points on a hash ring. A key belongs to the first node clockwise from its hash. Adding or removing a node moves only the keys in its arc.",
      points: [
        "Virtual nodes (many points per physical node) even out the load between nodes.",
        "Adding a node takes over a share of keys from its neighbours. Other keys stay where they are.",
        "Removing a node hands its keys to the next node clockwise.",
        "Use a stable, well-distributed hash function such as murmur3 for the ring positions."
      ]
    },
    tradeoffs: [
      "The ring is extra state to keep in sync across clients, usually via a configuration service or gossip.",
      "Without virtual nodes, the distribution can be uneven.",
      "Keys are not spread evenly over time. A few very hot keys still overload one node, whatever the hashing."
    ],
    avoidWhen: [
      "The node count is fixed and will not change, so modulo hashing is simpler and fine.",
      "Data placement must be controlled exactly, such as by tenant or region. Use an explicit shard map instead."
    ],
    related: [
      { href: "/blog/sharding/", label: "Sharding" },
      { href: "/blog/cache-aside/", label: "Cache-aside" }
    ]
  },
  {
    slug: "claim-check",
    title: "Claim Check",
    category: "Messaging",
    summary: "Store a large payload in blob storage and send only a small reference through the message queue.",
    problem: {
      title: "Large messages overload the broker",
      scenario: "A reporting service publishes generated documents of up to 40 MB onto a message queue. The broker rejects anything above its size limit, and large messages slow every consumer on the same queue.",
      points: [
        "Brokers cap message size and are tuned for small messages.",
        "Large messages take longer to replicate and to deliver, which delays other messages.",
        "Retries resend the full payload, multiplying the cost of each failure.",
        "Consumers that need only a field from a large message still pay to download all of it."
      ]
    },
    solution: {
      intro: "The producer stores the payload in object storage and puts only a claim ticket, such as a key or URL, into the message. The consumer redeems the ticket to fetch the payload.",
      points: [
        "The queue carries a few hundred bytes, so throughput no longer depends on document size.",
        "Payloads can be large and stored cheaply. Storage lifecycle rules can remove them after a set time.",
        "Delete the payload after successful processing, and use a lifecycle rule as a backstop for failures.",
        "Treat the ticket as data that may be wrong or expired. Handle a missing payload as an explicit error."
      ]
    },
    code: [
      {
        label: "Java / Spring Cloud Stream and S3",
        language: "java",
        code: `@Service
public class ReportPublisher {

    private final S3Client s3;
    private final StreamBridge bridge;

    public void publish(String reportId, byte[] document) {
        String key = "claims/" + UUID.randomUUID();
        s3.putObject(b -> b.bucket("report-payloads").key(key), RequestBody.fromBytes(document));
        bridge.send("reports-out", new ReportClaim(reportId, key));
    }
}

@Configuration
public class ReportConsumer {

    @Bean
    Consumer<ReportClaim> reports(S3Client s3) {
        return claim -> {
            byte[] document = s3.getObjectAsBytes(
                    b -> b.bucket("report-payloads").key(claim.key())).asByteArray();
            process(document);
            s3.deleteObject(b -> b.bucket("report-payloads").key(claim.key()));
        };
    }
}`
      }
    ],
    tradeoffs: [
      "Producers and consumers now depend on the storage service as well as the broker.",
      "The payload and the ticket can fall out of sync, so cleanup and retention need a clear policy.",
      "Each message needs an extra read, which adds latency for small payloads."
    ],
    avoidWhen: [
      "Messages are small and stay well under the broker limit.",
      "The consumer always needs the whole payload immediately, and the extra fetch only adds delay."
    ],
    related: [
      { href: "/blog/dead-letter-queue/", label: "Dead-letter queue" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "hedged-requests",
    title: "Hedged Requests",
    category: "Resilience",
    summary: "When a request is slower than usual, send a second copy to another replica and take whichever answers first.",
    problem: {
      title: "The slowest one percent sets the latency",
      scenario: "A product price lookup usually takes 20 ms. About one request in a hundred lands on a replica that is busy with a compaction job and takes 900 ms. Those slow calls make the whole page slow, even though most of the work was fast.",
      points: [
        "Average latency looks fine, but the tail (p99) is what users feel.",
        "A single slow replica is hard to avoid, because the client cannot know in advance which one is busy.",
        "Retrying only after a timeout waits for the full slow period before doing anything.",
        "Adding capacity does not help if the slowness comes from a few busy nodes."
      ]
    },
    solution: {
      intro: "If the first reply has not arrived after a short delay, close to the 95th percentile latency, send the same request to a second replica. Use whichever reply arrives first and cancel the other.",
      points: [
        "Only slow requests are duplicated, so the extra load is a small share of traffic.",
        "The hedge delay should match the observed percentile. Set it too low and the load doubles.",
        "Requests must be safe to repeat, such as reads. Never hedge a payment or other write.",
        "Cancel the losing request so it does not keep consuming capacity."
      ]
    },
    code: [
      {
        label: "Java / CompletableFuture",
        language: "java",
        code: `public Price fetchPrice(String sku) {
    CompletableFuture<Price> primary =
            CompletableFuture.supplyAsync(() -> replicaA.price(sku), pool);

    CompletableFuture<Price> backup = new CompletableFuture<>();
    ScheduledFuture<?> timer = scheduler.schedule(() -> {
        // Fires only if the primary has not answered within the hedge delay.
        backup.completeAsync(() -> replicaB.price(sku), pool);
    }, 50, TimeUnit.MILLISECONDS);

    // Once the primary answers, cancel the timer so no hedge is sent.
    primary.thenRun(() -> timer.cancel(false));

    return (Price) CompletableFuture.anyOf(primary, backup).join();
}`
      }
    ],
    tradeoffs: [
      "Duplicated requests add load. Track the hedge rate and keep it small.",
      "Replicas must be able to serve the same request, so the data they hold should be close.",
      "The code is harder to reason about, and it needs careful cancellation and metrics."
    ],
    avoidWhen: [
      "Requests are not idempotent, such as writes or charges.",
      "The backend is already near capacity. Extra copies would make the overload worse."
    ],
    related: [
      { href: "/blog/retry-with-backoff/", label: "Retry with backoff and jitter" },
      { href: "/blog/read-replicas/", label: "Read replicas" }
    ]
  },
  {
    slug: "health-checks",
    title: "Health Checks",
    category: "Observability",
    summary: "Expose separate liveness and readiness signals so the platform restarts stuck instances and routes traffic only to ready ones.",
    problem: {
      title: "Traffic reaches instances that cannot serve it",
      scenario: "A new pod starts but is still loading its cache. The load balancer sends it requests immediately, and users see errors for a minute. Another pod deadlocks and keeps accepting connections without answering, so nothing restarts it.",
      points: [
        "A running process is not necessarily able to serve requests.",
        "Without a readiness signal, traffic goes to instances that are still starting or warming up.",
        "Without a liveness signal, a deadlocked process stays in rotation indefinitely.",
        "A single check that does everything can cause restarts when a dependency is down, which makes outages worse."
      ]
    },
    solution: {
      intro: "Expose two endpoints. Liveness answers whether the process should be restarted. Readiness answers whether it should receive traffic right now.",
      points: [
        "Liveness checks only the process itself. Do not include databases or other services, or one outage restarts everything.",
        "Readiness can include dependencies and warm-up state. A failing readiness check removes the pod from rotation without restarting it.",
        "The platform polls both endpoints and acts on each one differently.",
        "Keep checks fast and bounded, so a slow check is treated as a failure instead of hanging."
      ]
    },
    implementationIntro: [
      "Each tab is a complete service with the same two endpoints: **/health/live** answers whether the process is alive, and **/health/ready** answers whether it can take traffic. Both stacks load their cache after the server starts listening, and both shut down gracefully by failing readiness first."
    ],
    code: healthChecksCode,
    tradeoffs: [
      "Readiness checks that depend on other services can remove every pod at once when that service is down.",
      "Probes add load, so their frequency and cost need to be set on purpose.",
      "A readiness check that is too strict can keep a healthy pod out of rotation."
    ],
    avoidWhen: [
      "The process runs as a batch job or a single instance with no load balancer, so no platform acts on the signals.",
      "The platform does not support the probes, and a simple port check is the only option."
    ],
    related: [
      { href: "/blog/service-discovery/", label: "Service discovery" },
      { href: "/blog/canary-release/", label: "Canary release" }
    ]
  },
  {
    slug: "distributed-tracing",
    title: "Distributed Tracing and Correlation IDs",
    category: "Observability",
    summary: "Pass one trace ID through every service call, and record each hop as a span, so a slow request can be followed end to end.",
    problem: {
      title: "A slow request has no obvious owner",
      scenario: "Checkout takes 2.4 seconds. Logs exist in six services, but no request links them. Each team checks its own dashboards, and every team reports that its service is fine.",
      points: [
        "Logs from different services cannot be joined to one user request.",
        "Latency is spread across many hops, so no single dashboard shows where the time went.",
        "Retries and fan-out make the call graph hard to picture from logs alone.",
        "Incidents take longer because each team investigates its own part."
      ]
    },
    solution: {
      intro: "Assign a trace ID at the edge and pass it in a header such as traceparent. Each service records a span with start time, end time and parent, and sends it to a tracing backend.",
      points: [
        "The backend joins spans by trace ID and draws a waterfall of the whole request.",
        "Include the trace ID in every log line, so logs and traces can be searched together.",
        "Propagate the header in every outgoing call, including messages on queues.",
        "Sample traces to control cost. Keep errors and slow requests whenever possible."
      ]
    },
    implementationIntro: [
      "Each tab is a checkout service that calls a payments service. It joins the caller's trace from the traceparent header, records its own span around local work, sends traceparent on the outgoing call, and writes the trace ID into each log line. New traces are sampled at 10%, and a sampled caller always stays sampled."
    ],
    code: distributedTracingCode,
    tradeoffs: [
      "Instrumentation must reach every service and every queue, or the trace breaks at the gap.",
      "Full sampling is expensive, while low sampling can miss the rare slow request.",
      "Trace data can contain sensitive values, so attributes need a review before they are recorded."
    ],
    avoidWhen: [
      "The system is a single service with one database, where application logs and metrics already show the problem.",
      "The team has no backend to receive the spans, so the data would only be stored and never read."
    ],
    related: [
      { href: "/blog/health-checks/", label: "Health checks" },
      { href: "/blog/api-composition/", label: "API composition" }
    ]
  },
  {
    slug: "feature-toggles",
    title: "Feature Toggles",
    category: "Release & Operations",
    summary: "Ship code behind a runtime switch, then turn features on for a few users, ramp up, or turn them off without redeploying.",
    problem: {
      title: "Releasing code and launching a feature are tied together",
      scenario: "A new checkout is ready, but the marketing launch is three weeks away. Deploying it means users see it immediately. When a bug appears after launch, the only fix is a rollback deploy that takes forty minutes.",
      points: [
        "Each deploy exposes every change to every user at once.",
        "Long-lived branches wait for launch dates and drift from main.",
        "Turning a broken feature off requires a full deployment.",
        "Testing with real traffic before launch is hard without a way to limit exposure."
      ]
    },
    solution: {
      intro: "Wrap a new path in a flag. The flag is evaluated at runtime from a flag service, so the same build can run the new or old behaviour depending on the user.",
      points: [
        "Deploy dark: the code ships but stays off until the flag is turned on.",
        "Roll out by percentage or user group. Assignment should be sticky, so each user sees one consistent path.",
        "Keep a kill switch for every risky feature. Turning it off takes seconds and needs no deploy.",
        "Remove flags after the rollout. Old flags left in the code become a maintenance cost."
      ]
    },
    code: [
      {
        label: "Java",
        language: "java",
        code: `@Service
public class CheckoutRouter {

    private final FeatureFlags flags;
    private final CheckoutFlow newCheckout;
    private final CheckoutFlow legacyCheckout;

    public CheckoutRouter(FeatureFlags flags, CheckoutFlow newCheckout, CheckoutFlow legacyCheckout) {
        this.flags = flags;
        this.newCheckout = newCheckout;
        this.legacyCheckout = legacyCheckout;
    }

    public Receipt checkout(Cart cart, User user) {
        // Evaluated per request. The flag service decides the percentage and the user group.
        return flags.isEnabled("new-checkout", user.id())
                ? newCheckout.run(cart)
                : legacyCheckout.run(cart);
    }
}`
      }
    ],
    tradeoffs: [
      "Two code paths must both work until the flag is removed, which doubles the testing surface.",
      "Flag evaluation adds a dependency. Cache flag values and define a safe default when the service is unreachable.",
      "Flags left in the code for years make the logic hard to follow."
    ],
    avoidWhen: [
      "The change is small and reversible by a normal deploy, so a flag adds more complexity than it removes.",
      "The feature changes data formats that cannot run side by side with the old version."
    ],
    related: [
      { href: "/blog/canary-release/", label: "Canary release" },
      { href: "/blog/circuit-breaker/", label: "Circuit breaker" }
    ]
  },
  {
    slug: "leader-election",
    title: "Leader Election",
    category: "Data Consistency",
    summary: "Let exactly one instance act as leader at a time, using a lease in a shared store that expires if the leader fails.",
    problem: {
      title: "Every replica runs the same scheduled job",
      scenario: "Three instances of the billing service each run a nightly invoice job. Every invoice is generated three times and customers receive duplicate emails. The team adds a flag to run it on one instance, but when that instance is replaced, nothing runs at all.",
      points: [
        "Scaled-out services run the same background work on every instance.",
        "Hard-coding one instance as the runner creates a single point of failure.",
        "Two instances may briefly believe they are both in charge during a network problem.",
        "Work must continue after the leader crashes, without manual steps."
      ]
    },
    solution: {
      intro: "Instances compete for a lease in a shared store, such as a database row, a lock service or a Kubernetes Lease. The holder is the leader and renews the lease. If it stops renewing, the lease expires and another instance takes over.",
      points: [
        "The lease has a time limit, so a crashed leader is replaced automatically.",
        "Followers check the lease periodically and try to acquire it when it expires.",
        "Use a fencing token (an increasing term number) with the leader’s writes, so a stale leader cannot overwrite newer work.",
        "Keep the lease duration longer than normal pauses, but short enough that failover is quick."
      ]
    },
    tradeoffs: [
      "The lock store becomes a dependency. If it is unavailable, no instance can take leadership.",
      "Lease timing must be tuned. Too short and leadership flaps. Too long and failover is slow.",
      "Lock libraries like ShedLock guard scheduled jobs, but they do not give fencing tokens, so writes still need idempotency."
    ],
    avoidWhen: [
      "The work can safely run on every instance, because it is idempotent and cheap.",
      "Only one instance exists, so the election adds moving parts without benefit."
    ],
    related: [
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" },
      { href: "/blog/health-checks/", label: "Health checks" }
    ]
  },
  {
    slug: "hot-partition",
    title: "Hot Partition",
    category: "Scale & Traffic",
    summary: "One key gets so much traffic that its partition becomes a bottleneck, and adding more partitions does not help.",
    problem: {
      title: "One key overloads one partition, and adding nodes does not help",
      scenario: "A platform stores each post's like counter on the partition its key hashes to. The cluster takes 10,000 writes per second across four partitions, and that load is even: about 2,500 per partition. Then post 42 goes viral and receives 6,000 likes per second. All 6,000 writes hash to the same key, so they land on one partition. That partition now takes about 7,000 writes per second, and the other three take about 1,000 each. Adding a fifth partition does not help. The hot key still hashes to one partition, which still takes about 6,000 writes per second plus its share of the rest, about 6,800 in total. The other four partitions take about 800 each.",
      points: [
        "Hashing spreads distinct keys evenly, but it cannot split a single key. Every write for post 42 goes to the same place.",
        "A few keys receive most of the traffic: a celebrity account, a flash-sale product, or a viral post.",
        "The hot partition becomes the slowest node. Its queue grows, and requests for other keys stored on it wait in the same line.",
        "Scaling out adds partitions that the hot key never uses, so the bottleneck stays exactly where it was."
      ]
    },
    solution: {
      intro: "Split the hot key into several sub-keys. Each write picks one sub-key at random, and each read collects all of them and combines the results. The suffix changes the hash, so the partitioner treats each sub-key as an unrelated key and usually places them on different partitions. For post 42, the 16 sub-keys are likes:post42#0 to likes:post42#15.",
      points: [
        "**Salt the key:** write to one of the 16 sub-keys, chosen at random. Each sub-key holds part of the count, and the parts are summed on read.",
        "**Worked example:** 6,000 writes per second over 16 sub-keys is about 375 per sub-key. If the sub-keys spread evenly, each of the four partitions holds four of them and receives about 1,500 per second from post 42. Add the normal 1,000 per second and each partition runs at about 2,500, the same as the rest of the cluster.",
        "**Fan-out reads:** a read for post 42 sends 16 requests, one per sub-key, and adds the results. For a counter this is cheap. For ordered or paginated data, the merge is harder and costs more.",
        "**Find the hot key first:** look at writes per key, or at one partition whose latency and queue depth stand far above the others. Many stores can report the top keys by request count. If yours cannot, sample writes in the application.",
        "**Salt only hot keys:** track write rates per key and salt a key only after it crosses a threshold, such as 1,000 writes per second. Every other key keeps a single, simple key.",
        "**Cache the read side:** for read-heavy hot keys, a cache with a short TTL, such as a few seconds, absorbs most reads before they reach the partition."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot with Redis",
        language: "java",
        code: `@Service
public class LikeCounterService {

    private static final int BUCKETS = 16;
    private final StringRedisTemplate redis;

    public LikeCounterService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    // Each like goes to a random bucket, so one viral post never hits a single key.
    public void like(String postId) {
        int bucket = ThreadLocalRandom.current().nextInt(BUCKETS);
        redis.opsForValue().increment("likes:" + postId + "#" + bucket);
    }

    // A read fans out to every bucket and sums the results.
    public long count(String postId) {
        List<String> keys = IntStream.range(0, BUCKETS)
                .mapToObj(i -> "likes:" + postId + "#" + i)
                .toList();
        List<String> values = redis.opsForValue().multiGet(keys);
        if (values == null) {
            return 0;
        }
        return values.stream()
                .filter(Objects::nonNull)
                .mapToLong(Long::parseLong)
                .sum();
    }
}`
      }
    ],
    tradeoffs: [
      "Reads cost more. A read now fans out to every sub-key, so the request count and latency grow with the number of buckets.",
      'Atomic operations across the whole logical key are lost. A check such as "update only if the value is still X" can no longer cover the full key.',
      "The bucket count is fixed when data is written. Changing it later means migrating existing data or reading both old and new layouts.",
      "Salting hides the hotspot rather than removing its cause. Check whether the traffic is a real spike or a bot before adding complexity."
    ],
    avoidWhen: [
      "Load is already spread across many keys. Salting only adds reads without any gain.",
      "The hot key is written rarely but read a lot. A cache is usually the simpler fix.",
      "The data needs strict ordering or transactions across every write to a single key."
    ],
    related: [
      { href: "/blog/sharding/", label: "Sharding" },
      { href: "/blog/cache-aside/", label: "Cache-aside" },
      { href: "/blog/rate-limiter/", label: "Rate limiter" }
    ]
  },
  {
    slug: "split-brain",
    title: "Split Brain",
    category: "Data Consistency",
    summary: "A network partition leaves two nodes each believing they are the leader, so both accept conflicting writes.",
    problem: {
      title: "Two nodes both think they are the leader",
      scenario: "A three-node cluster elects node-A as leader. A network switch fails and cuts node-A off from the other two. node-B and node-C cannot reach node-A, so they elect node-B. node-A is still running and still believes it leads, so it keeps accepting writes from clients that can still reach it. When the network heals, both sets of writes exist and the data has diverged.",
      points: [
        "Leader detection relies on heartbeats. A silent leader looks dead to the others but alive to itself.",
        "Each side of the split acts on its own view of the cluster.",
        "A timeout does not guarantee the old leader has stopped. A long garbage collection pause can outlast the lease.",
        "Without a check at the storage layer, the old leader's writes are accepted as if they were current."
      ]
    },
    solution: {
      intro: "Allow leadership only with a majority of votes, and make storage reject writes from any leader that is no longer current. Fencing tokens handle the second part.",
      points: [
        "**Quorum:** a node may lead only with votes from a majority. In a split, at most one side has a majority, so only one leader exists per term.",
        "**Fencing tokens:** each new leadership term receives a larger token from the lease service. Every write carries its token, and storage keeps the highest token it has seen and rejects anything older.",
        "**Step down without quorum:** a leader that cannot reach a majority stops accepting writes instead of waiting for its lease to expire.",
        "**Heal and reconcile:** once the partition ends, the old leader learns the newer term and becomes a follower. Its unacknowledged writes are discarded or retried through the normal path."
      ]
    },
    code: [
      {
        label: "Java / Spring Data JPA",
        language: "java",
        code: `@Service
public class AccountWriter {

    private final AccountRepository accounts;

    public AccountWriter(AccountRepository accounts) {
        this.accounts = accounts;
    }

    // The lease service issues a larger token on every leadership change.
    public void updateBalance(long accountId, BigDecimal balance, long fencingToken) {
        int updated = accounts.updateBalanceIfTokenIsNewer(accountId, balance, fencingToken);
        if (updated == 0) {
            throw new StaleLeaderException(
                "Write rejected: token " + fencingToken + " is not newer than the stored token");
        }
    }
}

public interface AccountRepository extends JpaRepository<Account, Long> {

    @Modifying
    @Query("""
            UPDATE Account a
            SET a.balance = :balance, a.fenceToken = :token
            WHERE a.id = :id AND a.fenceToken < :token
            """)
    int updateBalanceIfTokenIsNewer(@Param("id") long id,
                                    @Param("balance") BigDecimal balance,
                                    @Param("token") long token);
}`
      }
    ],
    tradeoffs: [
      "Quorum costs availability. The minority side stops accepting writes during a split, even when it could have served some reads.",
      "Fencing needs the storage layer to cooperate. A store that ignores tokens cannot enforce them, and the check must happen in the same write as the update.",
      "Tokens must increase monotonically. A lease service that restarts can issue smaller tokens unless its counter is persisted.",
      "Consensus systems (Raft, ZooKeeper, etcd) handle much of this, but the resource being protected still needs the fencing check."
    ],
    avoidWhen: [
      "The system has one node, or one database that takes all writes and fails over manually.",
      "Conflicting writes can be merged safely later, for example with CRDTs, so a single leader is not needed."
    ],
    related: [
      { href: "/blog/leader-election/", label: "Leader election" },
      { href: "/blog/health-checks/", label: "Health checks" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "clock-skew",
    title: "Clock Skew",
    category: "Data Consistency",
    summary: "Machine clocks drift apart, so timestamps from different nodes cannot be trusted to order events.",
    problem: {
      title: "Wall-clock timestamps put events in the wrong order",
      scenario: "Two application servers write to the same row. Each stamps its write with its local clock, and storage keeps the write with the later stamp. One server's clock runs two seconds fast, so its older write carries a later stamp and overwrites the newer value. The data looks valid, but it is wrong.",
      points: [
        "Machine clocks drift, and even with NTP they can differ by seconds, especially after a VM pause or a clock correction.",
        "Last-write-wins treats timestamps as the order of events, so a fast clock can make an old write look new.",
        "A clock can also step backwards after a correction, which breaks anything that assumes timestamps only increase.",
        "Causal order is lost. A write that depends on another can be stored before it."
      ]
    },
    solution: {
      intro: "Order events with logical counters instead of wall clocks. A hybrid logical clock (HLC) keeps a physical time close to real time, plus a counter that makes the ordering correct.",
      points: [
        "**Hybrid logical clock:** each timestamp is a pair of physical time and counter. A node moves its clock forward whenever it sees a newer stamp from another node, so a causally later write always sorts after the earlier one.",
        "**Causal ordering:** if node-B has read node-A's write before it writes, its timestamp is greater, even if its wall clock is behind.",
        "**Keep physical time for humans:** the physical part stays close to real time, so logs and dashboards still make sense.",
        "**Monotonic clocks for durations:** measure elapsed time with a monotonic clock, not wall time, so a clock step cannot make a timeout negative."
      ]
    },
    code: [
      {
        label: "Java: hybrid logical clock",
        language: "java",
        code: `public final class HybridLogicalClock {

    public record Timestamp(long physical, int counter) implements Comparable<Timestamp> {
        @Override
        public int compareTo(Timestamp other) {
            return Comparator.comparingLong(Timestamp::physical)
                    .thenComparingInt(Timestamp::counter)
                    .compare(this, other);
        }
    }

    private final LongSupplier wallClockMillis;
    private long lastPhysical = 0;
    private int counter = 0;

    public HybridLogicalClock() {
        this(System::currentTimeMillis);
    }

    public HybridLogicalClock(LongSupplier wallClockMillis) {
        this.wallClockMillis = wallClockMillis;
    }

    // Stamp a local write.
    public synchronized Timestamp now() {
        long pt = wallClockMillis.getAsLong();
        if (pt > lastPhysical) {
            lastPhysical = pt;
            counter = 0;
        } else {
            counter++;
        }
        return new Timestamp(lastPhysical, counter);
    }

    // Merge a stamp received from another node, so later local writes sort after it.
    public synchronized Timestamp receive(Timestamp remote) {
        long pt = wallClockMillis.getAsLong();
        long maxPhysical = Math.max(pt, Math.max(lastPhysical, remote.physical()));

        if (maxPhysical == lastPhysical && maxPhysical == remote.physical()) {
            counter = Math.max(counter, remote.counter()) + 1;
        } else if (maxPhysical == lastPhysical) {
            counter++;
        } else if (maxPhysical == remote.physical()) {
            counter = remote.counter() + 1;
        } else {
            counter = 0;
        }
        lastPhysical = maxPhysical;
        return new Timestamp(lastPhysical, counter);
    }
}`
      }
    ],
    tradeoffs: [
      "Timestamps are harder to read. A stamp is a pair, and the counter means nothing on its own.",
      "Causal order holds only for writes that pass through the clock. Unrelated concurrent writes are still ordered arbitrarily, which is usually acceptable.",
      "Globally bounded time, as in Spanner TrueTime, needs special hardware and an uncertainty interval. HLC does not provide that guarantee.",
      "HLC fixes ordering only. Expiry, certificate validity and time-based rules still depend on clocks being close to correct."
    ],
    avoidWhen: [
      "Only one writer updates each row, so there are no conflicts and wall time is enough.",
      "The timestamps are for logs or rough dashboards, where a few seconds of skew does no harm."
    ],
    related: [
      { href: "/blog/event-sourcing/", label: "Event sourcing" },
      { href: "/blog/idempotent-consumer/", label: "Idempotent consumer" },
      { href: "/blog/distributed-tracing/", label: "Distributed tracing" }
    ]
  }
];
const extraStackCode = {
  ...groupACode,
  ...groupBCode,
  ...groupCCode,
  ...groupDCode,
  ...groupECode,
  ...groupFCode,
  ...springBootCode,
  ...cacheStrategyCode
};
for (const pattern of systemPatterns) {
  const extra = extraStackCode[pattern.slug];
  if (extra) {
    pattern.code = [...pattern.code ?? [], ...extra];
  }
}
const getPatternBySlug = (slug) => systemPatterns.find((pattern) => pattern.slug === slug);

const $$CircuitBreakerScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { state: "closed", service: "up", mode: "pass" },
      labels: { state: "CLOSED", hint: "calls flow through", service: "healthy" },
      title: "Normal traffic",
      text: "The breaker forwards each call to the payment service and records every result."
    },
    {
      attrs: { service: "down", mode: "fail-service" },
      labels: { service: "timing out" },
      title: "Failures begin",
      text: "The payment service starts timing out. The breaker counts each failure in its sliding window."
    },
    {
      attrs: { state: "open", mode: "trip" },
      labels: { state: "OPEN", hint: "calls fail fast" },
      title: "Breaker opens",
      text: "The failure rate passes the 50% threshold. The breaker opens and stops sending calls to the service."
    },
    {
      attrs: { mode: "fast-fail" },
      title: "Fail fast",
      text: "Callers get the fallback immediately instead of waiting on timeouts. The struggling service gets room to recover."
    },
    {
      attrs: { state: "half-open", service: "up", mode: "trial" },
      labels: { state: "HALF-OPEN", hint: "trial calls only", service: "healthy" },
      title: "Trial calls",
      text: "After the wait period, a few trial calls reach the service. The service has recovered, so they succeed."
    },
    {
      attrs: { state: "closed", mode: "pass" },
      labels: { state: "CLOSED", hint: "calls flow through" },
      title: "Traffic resumes",
      text: "Trial calls succeeded, so the breaker closes and normal traffic flows again."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated circuit breaker walkthrough", "data-astro-cid-gb2v53du": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 260" role="img" aria-labelledby="cb-title" data-astro-cid-gb2v53du> <title id="cb-title">Circuit breaker between a checkout service and a payment service</title> <line class="wire" x1="190" y1="130" x2="290" y2="130" data-astro-cid-gb2v53du></line> <line class="wire cb-link-out" x1="510" y1="130" x2="610" y2="130" data-astro-cid-gb2v53du></line> <rect x="40" y="90" width="150" height="80" rx="14" data-astro-cid-gb2v53du></rect> <text class="lbl" x="115" y="122" data-astro-cid-gb2v53du>Checkout</text> <text class="sub" x="115" y="146" data-astro-cid-gb2v53du>caller</text> <rect class="cb-breaker" x="290" y="60" width="220" height="140" rx="18" data-astro-cid-gb2v53du></rect> <text class="lbl" x="400" y="98" data-astro-cid-gb2v53du>Circuit breaker</text> <text class="cb-state" x="400" y="128" data-label="state" data-astro-cid-gb2v53du>CLOSED</text> <text class="sub" x="400" y="158" data-label="hint" data-astro-cid-gb2v53du>calls flow through</text> <rect class="cb-service" x="610" y="90" width="150" height="80" rx="14" data-astro-cid-gb2v53du></rect> <text class="lbl" x="685" y="122" data-astro-cid-gb2v53du>Payment</text> <text class="sub" x="685" y="146" data-label="service" data-astro-cid-gb2v53du>healthy</text> <circle class="pk cb-packet" cx="190" cy="130" r="8" data-astro-cid-gb2v53du></circle> <text class="sub cb-fallback" x="400" y="236" data-astro-cid-gb2v53du>fallback: "pending" response</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CircuitBreakerScene.astro", void 0);

const $$RetryWithBackoffScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { a1: "send", a2: "idle", a3: "idle", w1: "idle", w2: "idle", mode: "single" },
      labels: { result: "Attempt 1 sent", wait1: "wait \u2248 1s", wait2: "wait \u2248 2s" },
      title: "A call hits a transient failure",
      text: "The inventory service returns 503 during a brief deploy. The caller retries only errors that might succeed later, such as 503, 429 and timeouts."
    },
    {
      attrs: { a1: "fail", w1: "on" },
      labels: { result: "503 Service Unavailable \xB7 waiting" },
      title: "Wait before the next attempt",
      text: "A 400 for bad input would fail every time, so it is not retried. A 503 is worth another try after a short wait."
    },
    {
      attrs: { w1: "idle", a2: "send" },
      labels: { result: "Attempt 2 sent" },
      title: "Attempt 2 after 1 second",
      text: "The second attempt goes out. The service is still recovering."
    },
    {
      attrs: { a2: "fail", w2: "on" },
      labels: { result: "503 again \xB7 the wait doubles" },
      title: "The wait doubles: 1s, then 2s",
      text: "Each wait is longer than the last, so the caller gives the service more room to recover instead of adding pressure."
    },
    {
      attrs: { w2: "idle", a3: "send" },
      labels: { result: "Attempt 3 sent" },
      title: "Attempt 3 succeeds",
      text: "The service has recovered. The third attempt returns 200, and the caller stops retrying."
    },
    {
      attrs: { a3: "ok" },
      labels: { result: "200 OK \xB7 retries stop" },
      title: "Done after three attempts",
      text: "Backoff and a fixed attempt cap keep the retries bounded. Their total time is what the user waits for."
    },
    {
      attrs: { a1: "idle", a2: "idle", a3: "idle", mode: "herd" },
      labels: { result: "every client retries at the same moment" },
      title: "Without jitter, clients retry together",
      text: "If 200 clients fail at once and all use the same 1s, 2s, 4s schedule, they hit the service in the same instant again. That is a thundering herd."
    },
    {
      attrs: { mode: "jitter" },
      labels: { result: "retries spread across a window" },
      title: "Jitter spreads the retries out",
      text: "A random factor, such as \xB150%, moves each client\u2019s wait. The retries land across a window instead of one spike."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated retry with exponential backoff and jitter", "data-astro-cid-ypo6l7qw": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="rt-title" data-astro-cid-ypo6l7qw> <title id="rt-title">Retries with growing waits, then jitter spreading clients apart</title> <text class="lbl" x="400" y="24" data-label="result" data-astro-cid-ypo6l7qw>Attempt 1 sent</text> <rect x="40" y="40" width="140" height="70" rx="14" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="110" y="82" data-astro-cid-ypo6l7qw>Checkout</text> <rect x="620" y="40" width="140" height="70" rx="14" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="690" y="82" data-astro-cid-ypo6l7qw>Inventory</text> <line class="wire" x1="180" y1="75" x2="620" y2="75" data-astro-cid-ypo6l7qw></line> <circle class="pk rt-pk" cx="180" cy="75" r="7" data-astro-cid-ypo6l7qw></circle> <text class="rt-x" x="596" y="88" data-astro-cid-ypo6l7qw>✕</text> <text class="rt-ok" x="690" y="134" data-astro-cid-ypo6l7qw>✓ 200 OK</text> <g class="rt-attempt rt-a1" data-astro-cid-ypo6l7qw> <rect x="40" y="180" width="130" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="105" y="211" data-astro-cid-ypo6l7qw>Attempt 1</text> </g> <rect class="rt-track" x="180" y="200" width="120" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <rect class="rt-bar rt-w1" x="180" y="200" width="120" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <text class="sub" x="240" y="192" data-label="wait1" data-astro-cid-ypo6l7qw>wait ≈ 1s</text> <g class="rt-attempt rt-a2" data-astro-cid-ypo6l7qw> <rect x="320" y="180" width="130" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="385" y="211" data-astro-cid-ypo6l7qw>Attempt 2</text> </g> <rect class="rt-track" x="460" y="200" width="130" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <rect class="rt-bar rt-w2" x="460" y="200" width="130" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <text class="sub" x="525" y="192" data-label="wait2" data-astro-cid-ypo6l7qw>wait ≈ 2s</text> <g class="rt-attempt rt-a3" data-astro-cid-ypo6l7qw> <rect x="620" y="180" width="140" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="690" y="211" data-astro-cid-ypo6l7qw>Attempt 3</text> </g> <g class="rt-clients" data-astro-cid-ypo6l7qw> <text class="sub" x="400" y="252" data-astro-cid-ypo6l7qw>six clients retrying the same failed call</text> <circle class="rt-dot" style="--j: 0" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 1" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 2" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 3" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 4" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 5" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <text class="sub" x="750" y="296" data-astro-cid-ypo6l7qw>time →</text> </g> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/RetryWithBackoffScene.astro", void 0);

const $$BulkheadScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { mode: "shared", load: "normal" },
      labels: {
        pool: "one shared pool \xB7 8 threads",
        checkout: "checkout waits for a free thread",
        reports: "slow report queries hold every thread"
      },
      title: "One shared pool",
      text: "Every endpoint borrows threads from the same pool. Slow report queries take all eight threads and never give them back quickly."
    },
    {
      labels: { checkout: "checkout requests time out" },
      title: "Unrelated traffic fails too",
      text: "Checkout only needs the payment API, which is healthy. But it cannot get a thread, so its requests time out anyway."
    },
    {
      attrs: { mode: "isolated" },
      labels: {
        pool: "two pools \xB7 4 threads each",
        checkout: "checkout: 4 of 4 threads free",
        reports: "reports: 4 of 4 threads busy"
      },
      title: "Give each workload its own pool",
      text: "Checkout and reporting get separate pools. The reports pool can fill up without touching checkout\u2019s threads."
    },
    {
      attrs: { load: "heavy" },
      labels: {
        reports: "reports pool full \u2192 fail fast",
        checkout: "checkout: unaffected"
      },
      title: "The full pool rejects new work at once",
      text: 'When the reports pool is full, extra report requests get an immediate 503 or a "queued" response. Checkout keeps its own capacity.'
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated bulkhead walkthrough", "data-astro-cid-e5rb36zz": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="bh-title" data-astro-cid-e5rb36zz> <title id="bh-title">Shared thread pool compared with separate pools per workload</title> <rect x="40" y="90" width="150" height="60" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="115" y="118" data-astro-cid-e5rb36zz>Checkout</text> <text class="sub" x="115" y="140" data-astro-cid-e5rb36zz>fast endpoint</text> <rect x="40" y="165" width="150" height="50" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="115" y="195" data-astro-cid-e5rb36zz>Reports</text> <line class="wire" x1="190" y1="120" x2="262" y2="120" data-astro-cid-e5rb36zz></line> <line class="wire" x1="190" y1="190" x2="262" y2="190" data-astro-cid-e5rb36zz></line> <rect class="bh-frame" x="260" y="30" width="280" height="240" rx="18" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="400" y="56" data-label="pool" data-astro-cid-e5rb36zz>one shared pool · 8 threads</text> <text class="sub" x="400" y="88" data-label="checkout" data-astro-cid-e5rb36zz>checkout waits for a free thread</text> <rect class="bh-slot bh-c" x="290" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="352" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="414" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="476" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="290" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="352" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="414" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="476" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <text class="sub" x="400" y="232" data-label="reports" data-astro-cid-e5rb36zz>slow report queries hold every thread</text> <rect x="600" y="90" width="150" height="60" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="675" y="118" data-astro-cid-e5rb36zz>Payment API</text> <text class="sub" x="675" y="140" data-astro-cid-e5rb36zz>usually fast</text> <rect x="600" y="165" width="150" height="50" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="675" y="195" data-astro-cid-e5rb36zz>Reports DB</text> <line class="wire" x1="540" y1="120" x2="600" y2="120" data-astro-cid-e5rb36zz></line> <line class="wire" x1="540" y1="190" x2="600" y2="190" data-astro-cid-e5rb36zz></line> <circle class="pk bh-pk-c" cx="190" cy="120" r="8" data-astro-cid-e5rb36zz></circle> <circle class="pk bh-pk-r" cx="190" cy="190" r="8" data-astro-cid-e5rb36zz></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/BulkheadScene.astro", void 0);

const $$TransactionalOutboxScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "dual" },
      labels: {
        sql: "two separate writes: database, then broker",
        row: "outbox: not used yet",
        warn: "crash here \u2192 event lost"
      },
      title: "The dual-write problem",
      text: "Saving the order and publishing an event are two separate writes. If the process crashes between them, the order exists but the event never leaves."
    },
    {
      attrs: { stage: "tx" },
      labels: { sql: "BEGIN; INSERT orders; INSERT outbox; COMMIT", row: "outbox: pending" },
      title: "Write both rows in one transaction",
      text: "The order and its event go into the same database transaction. Either both are saved or neither is."
    },
    {
      attrs: { stage: "relay" },
      labels: { sql: "SELECT \u2026 WHERE published_at IS NULL" },
      title: "A relay reads unsent events",
      text: "A separate relay polls the outbox for unpublished rows and sends them to the broker. The database is the single source of truth."
    },
    {
      attrs: { stage: "sent" },
      labels: { sql: "UPDATE outbox SET published_at = now()", row: "outbox: published" },
      title: "Mark the row only after the broker confirms",
      text: "The relay sets published_at after the broker acknowledges the event. The event is delivered and the row is no longer picked up."
    },
    {
      attrs: { stage: "retry" },
      labels: { sql: "crash before UPDATE \u2192 row stays pending", row: "outbox: pending again" },
      title: "A crash causes a resend, not a loss",
      text: "If the relay dies after publishing but before marking the row, the event is sent again. Delivery is at least once, so consumers must be idempotent."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated transactional outbox walkthrough", "data-astro-cid-lofnutmv": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 310" role="img" aria-labelledby="ob-title" data-astro-cid-lofnutmv> <title id="ob-title">Order service writing an outbox row in the same transaction, and a relay publishing it to Kafka</title> <rect class="ob-frame" x="30" y="40" width="230" height="230" rx="16" data-astro-cid-lofnutmv></rect> <text class="lbl" x="145" y="66" data-astro-cid-lofnutmv>Order service</text> <rect class="ob-db" x="50" y="90" width="190" height="140" rx="12" data-astro-cid-lofnutmv></rect> <text class="sub" x="145" y="112" data-astro-cid-lofnutmv>Order database</text> <rect class="ob-row ob-order" x="66" y="124" width="158" height="34" rx="8" data-astro-cid-lofnutmv></rect> <text class="mono" x="145" y="146" data-astro-cid-lofnutmv>orders</text> <rect class="ob-row ob-outbox" x="66" y="172" width="158" height="34" rx="8" data-astro-cid-lofnutmv></rect> <text class="mono" x="145" y="194" data-label="row" data-astro-cid-lofnutmv>outbox: pending</text> <line class="ob-direct-line" x1="262" y1="100" x2="520" y2="100" data-astro-cid-lofnutmv></line> <text class="sub ob-warn" x="390" y="90" data-label="warn" data-astro-cid-lofnutmv>crash here → event lost</text> <rect class="ob-relay" x="300" y="120" width="110" height="90" rx="14" data-astro-cid-lofnutmv></rect> <text class="lbl" x="355" y="160" data-astro-cid-lofnutmv>Relay</text> <text class="sub" x="355" y="184" data-astro-cid-lofnutmv>polls outbox</text> <rect x="520" y="60" width="240" height="190" rx="16" data-astro-cid-lofnutmv></rect> <text class="lbl" x="640" y="92" data-astro-cid-lofnutmv>Kafka topic</text> <text class="sub" x="640" y="114" data-astro-cid-lofnutmv>orders.events</text> <rect class="ob-event" x="560" y="140" width="160" height="34" rx="17" data-astro-cid-lofnutmv></rect> <text class="mono" x="640" y="162" data-astro-cid-lofnutmv>OrderPlaced #1042</text> <rect class="ob-event ob-event-dup" x="560" y="190" width="160" height="34" rx="17" data-astro-cid-lofnutmv></rect> <text class="mono" x="640" y="212" data-astro-cid-lofnutmv>duplicate #1042</text> <text class="mono" x="400" y="296" data-label="sql" data-astro-cid-lofnutmv>BEGIN; INSERT orders; INSERT outbox; COMMIT</text> <circle class="pk ob-pk" cx="226" cy="189" r="7" data-astro-cid-lofnutmv></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/TransactionalOutboxScene.astro", void 0);

const $$SagaScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { co: "clicked" },
      labels: { checkout: "customer clicks Place order", outcome: "the website starts checkout" },
      title: "The customer places an order on the website",
      text: "The customer clicks Place order on the checkout page. The website sends the order to the checkout API, which is the code that starts the saga."
    },
    {
      attrs: { co: "started", orch: "running" },
      labels: { checkout: "checkout API \u2192 OrderSaga.execute(order)", orch: "Saga orchestrator \xB7 OrderSaga \xB7 running", outcome: "the orchestrator now owns the sequence" },
      title: "Checkout hands the order to the orchestrator",
      text: "The checkout API calls the orchestrator with the order. The orchestrator keeps only the saga\u2019s progress in its own small store. It does not hold inventory, payment or shipping data."
    },
    {
      attrs: { s1: "idle", s2: "idle", s3: "idle", dir: "none" },
      labels: { st1: "waiting", st2: "waiting", st3: "waiting", outcome: "each service commits in its own database" },
      title: "Each service owns its own database",
      text: "Inventory, Payment and Shipping each have a separate database, and only that service writes to it. There is no transaction across them, so the saga needs a way to undo finished steps."
    },
    {
      attrs: { s1: "done", dir: "fwd" },
      labels: { st1: "stock reserved", outcome: "step 1 committed" },
      title: "Step 1: reserve stock",
      text: "The orchestrator sends Inventory a reserve command. Inventory writes the reservation to its own database and commits."
    },
    {
      attrs: { s2: "done" },
      labels: { st2: "payment captured", outcome: "step 2 committed" },
      title: "Step 2: charge payment",
      text: "The orchestrator sends Payment a charge command. Payment writes the charge to its own database and commits. Money has moved, so this step now needs an undo."
    },
    {
      attrs: { s3: "failed", dir: "none" },
      labels: { st3: "address invalid", outcome: "step 3 failed \u2192 start compensations" },
      title: "Step 3 fails",
      text: "Shipping rejects the address. The order cannot complete, so the orchestrator runs the compensations for the completed steps."
    },
    {
      attrs: { s2: "undone", dir: "back" },
      labels: { st2: "refund issued", outcome: "compensate in reverse: refund first" },
      title: "Compensate: refund the payment",
      text: "The orchestrator sends Payment a refund command. The refund is a new business action, not a database rollback."
    },
    {
      attrs: { s1: "undone", orch: "done" },
      labels: { st1: "stock released", orch: "Saga orchestrator \xB7 OrderSaga \xB7 compensated", outcome: "consistent: no stock held, no money taken" },
      title: "Compensate: release the stock",
      text: "The orchestrator sends Inventory a release command. The system ends in a consistent state, and the order is marked as failed."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated saga walkthrough: checkout starts the orchestrator, which runs steps and compensations", "data-astro-cid-tfxesmb7": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 400" role="img" aria-labelledby="sg-title" data-astro-cid-tfxesmb7> <title id="sg-title">A customer places an order on the website. Checkout starts the saga orchestrator, which runs inventory, payment and shipping steps, each with its own database, and runs compensations in reverse when shipping fails</title> <rect class="sg-checkout" x="40" y="8" width="300" height="50" rx="12" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="190" y="30" data-astro-cid-tfxesmb7>Website checkout · Place order</text> <text class="sub sg-status" x="190" y="48" data-label="checkout" data-astro-cid-tfxesmb7>waiting for the customer</text> <line class="sg-start" x1="190" y1="58" x2="190" y2="92" data-astro-cid-tfxesmb7></line> <rect class="sg-orch" x="40" y="92" width="720" height="40" rx="12" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="400" y="118" data-label="orch" data-astro-cid-tfxesmb7>Saga orchestrator · OrderSaga</text> <text class="sub" x="400" y="150" data-astro-cid-tfxesmb7>orchestrator store: saga progress only, no business data</text> <rect class="sg-box sg-1" x="40" y="168" width="190" height="88" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="135" y="196" data-astro-cid-tfxesmb7>Inventory</text> <text class="sub sg-status" x="135" y="220" data-label="st1" data-astro-cid-tfxesmb7>waiting</text> <rect class="sg-box sg-2" x="305" y="168" width="190" height="88" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="400" y="196" data-astro-cid-tfxesmb7>Payment</text> <text class="sub sg-status" x="400" y="220" data-label="st2" data-astro-cid-tfxesmb7>waiting</text> <rect class="sg-box sg-3" x="570" y="168" width="190" height="88" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="665" y="196" data-astro-cid-tfxesmb7>Shipping</text> <text class="sub sg-status" x="665" y="220" data-label="st3" data-astro-cid-tfxesmb7>waiting</text> <line class="sg-link sg-link-1" x1="230" y1="212" x2="305" y2="212" data-astro-cid-tfxesmb7></line> <line class="sg-link sg-link-2" x1="495" y1="212" x2="570" y2="212" data-astro-cid-tfxesmb7></line> <line class="sg-own" x1="135" y1="256" x2="135" y2="284" data-astro-cid-tfxesmb7></line> <line class="sg-own" x1="400" y1="256" x2="400" y2="284" data-astro-cid-tfxesmb7></line> <line class="sg-own" x1="665" y1="256" x2="665" y2="284" data-astro-cid-tfxesmb7></line> <rect class="sg-db" x="40" y="284" width="190" height="40" rx="10" data-astro-cid-tfxesmb7></rect> <text class="sub" x="135" y="308" data-astro-cid-tfxesmb7>Inventory database</text> <rect class="sg-db" x="305" y="284" width="190" height="40" rx="10" data-astro-cid-tfxesmb7></rect> <text class="sub" x="400" y="308" data-astro-cid-tfxesmb7>Payment database</text> <rect class="sg-db" x="570" y="284" width="190" height="40" rx="10" data-astro-cid-tfxesmb7></rect> <text class="sub" x="665" y="308" data-astro-cid-tfxesmb7>Shipping database</text> <text class="lbl sg-outcome" x="400" y="370" data-label="outcome" data-astro-cid-tfxesmb7>the website starts checkout</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/SagaScene.astro", void 0);

const $$IdempotentConsumerScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "deliver" },
      labels: {
        balance: "$100",
        decision: "broker delivers PAY M-42",
        rule: "processed IDs: M-41",
        ledgernote: "balance before the charge"
      },
      title: "At-least-once delivery",
      text: "Brokers usually guarantee that a message arrives at least once. It can arrive more than once, for example when an ack is lost on the network."
    },
    {
      attrs: { stage: "apply" },
      labels: {
        balance: "$150",
        decision: "apply $50 and record M-42",
        rule: "one transaction for both writes",
        ledgernote: "M-42 posted once"
      },
      title: "Apply the change and record the ID",
      text: "The ledger update and the processed-ID insert commit together. If the commit fails, nothing is half-applied and the message is redelivered."
    },
    {
      attrs: { stage: "dup" },
      labels: {
        decision: "ack lost \u2192 broker redelivers M-42",
        rule: "same message ID arrives again",
        ledgernote: "balance unchanged so far"
      },
      title: "The duplicate arrives",
      text: "The consumer\u2019s ack never reached the broker, so the broker sends M-42 again. The consumer cannot tell this apart from a new message without checking."
    },
    {
      attrs: { stage: "skip" },
      labels: {
        decision: "M-42 already processed \u2192 skip",
        rule: "no second debit",
        ledgernote: "customer charged once"
      },
      title: "Recognise the ID and skip",
      text: "The consumer finds M-42 in the processed table and returns without touching the balance. The customer is charged exactly once."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated idempotent consumer walkthrough", "data-astro-cid-q4fwdrhj": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 280" role="img" aria-labelledby="id-title" data-astro-cid-q4fwdrhj> <title id="id-title">Broker redelivers a payment message, and the consumer skips the duplicate using its processed ID</title> <rect x="30" y="50" width="220" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="140" y="82" data-astro-cid-q4fwdrhj>Broker queue</text> <text class="sub" x="140" y="102" data-astro-cid-q4fwdrhj>at-least-once</text> <rect class="id-msg id-m41" x="56" y="120" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="142" data-astro-cid-q4fwdrhj>PAY M-41 · $20</text> <rect class="id-msg id-m42" x="56" y="165" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="187" data-astro-cid-q4fwdrhj>PAY M-42 · $50</text> <rect class="id-msg id-m42dup" x="56" y="210" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="232" data-astro-cid-q4fwdrhj>PAY M-42 · redelivered</text> <line class="wire" x1="250" y1="182" x2="290" y2="182" data-astro-cid-q4fwdrhj></line> <rect x="290" y="50" width="230" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="405" y="82" data-astro-cid-q4fwdrhj>Consumer</text> <text class="sub" x="405" y="102" data-astro-cid-q4fwdrhj>processed IDs</text> <g class="id-chip id-chip-41" data-astro-cid-q4fwdrhj> <rect x="310" y="118" width="90" height="30" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="355" y="138" data-astro-cid-q4fwdrhj>M-41</text> </g> <g class="id-chip id-chip-42" data-astro-cid-q4fwdrhj> <rect x="410" y="118" width="90" height="30" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="455" y="138" data-astro-cid-q4fwdrhj>M-42</text> </g> <text class="mono" x="405" y="190" data-label="decision" data-astro-cid-q4fwdrhj>broker delivers PAY M-42</text> <text class="sub" x="405" y="214" data-label="rule" data-astro-cid-q4fwdrhj>processed IDs: M-41</text> <line class="wire id-post" x1="520" y1="182" x2="580" y2="182" data-astro-cid-q4fwdrhj></line> <rect x="580" y="50" width="190" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="675" y="82" data-astro-cid-q4fwdrhj>Ledger</text> <text class="sub" x="675" y="102" data-astro-cid-q4fwdrhj>account balance</text> <text class="id-balance" x="675" y="160" data-label="balance" data-astro-cid-q4fwdrhj>$100</text> <text class="sub" x="675" y="204" data-label="ledgernote" data-astro-cid-q4fwdrhj>balance before the charge</text> <circle class="pk id-pk" cx="224" cy="182" r="8" data-astro-cid-q4fwdrhj></circle> <circle class="pk id-pk2" cx="224" cy="227" r="8" data-astro-cid-q4fwdrhj></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/IdempotentConsumerScene.astro", void 0);

const $$CacheAsideScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "miss" },
      labels: { cmd: "GET product:42 \u2192 MISS, read the database", cache: "empty", dbrow: "product 42 \xB7 $19" },
      title: "Cache miss",
      text: "The app checks the cache first. The key is not there, so it reads the database instead."
    },
    {
      attrs: { stage: "fill" },
      labels: { cmd: "SET product:42 EX 600", cache: "cached \xB7 TTL 10 min" },
      title: "Fill the cache on the way back",
      text: "The app stores the result with a time to live, so later reads can be served from memory."
    },
    {
      attrs: { stage: "hit" },
      labels: { cmd: "GET product:42 \u2192 HIT", cache: "served from memory" },
      title: "Cache hit: the database is untouched",
      text: "Repeat reads never reach the database, so load drops sharply for hot keys."
    },
    {
      attrs: { stage: "write" },
      labels: { cmd: "UPDATE product 42, then DEL product:42", cache: "key deleted", dbrow: "product 42 \xB7 $24" },
      title: "Write the database, then invalidate",
      text: "On update, the database changes first and then the cache key is deleted. The next read cannot return the old price."
    },
    {
      attrs: { stage: "refill" },
      labels: { cmd: "GET product:42 \u2192 MISS, reload", cache: "cached \xB7 new price" },
      title: "The next read refills the cache",
      text: "The miss loads the fresh row and caches it again. If an invalidation is ever missed, the TTL bounds how stale the value can get."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated cache-aside walkthrough", "data-astro-cid-r4ygzgs2": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="ca-title" data-astro-cid-r4ygzgs2> <title id="ca-title">App reading through a cache and writing to the database, with invalidation on update</title> <rect x="40" y="70" width="150" height="140" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="115" y="125" data-astro-cid-r4ygzgs2>Checkout app</text> <text class="sub" x="115" y="148" data-astro-cid-r4ygzgs2>cache-aside</text> <line class="wire ca-wire-c" x1="190" y1="105" x2="320" y2="105" data-astro-cid-r4ygzgs2></line> <line class="wire ca-wire-d" x1="190" y1="178" x2="616" y2="178" data-astro-cid-r4ygzgs2></line> <rect x="320" y="40" width="200" height="110" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="420" y="74" data-astro-cid-r4ygzgs2>Redis cache</text> <g class="ca-chip-g" data-astro-cid-r4ygzgs2> <rect x="345" y="86" width="150" height="26" rx="8" data-astro-cid-r4ygzgs2></rect> <text class="mono" x="420" y="104" data-astro-cid-r4ygzgs2>product:42</text> </g> <text class="sub" x="420" y="140" data-label="cache" data-astro-cid-r4ygzgs2>empty</text> <g class="ca-db" data-astro-cid-r4ygzgs2> <rect x="600" y="40" width="160" height="170" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="680" y="74" data-astro-cid-r4ygzgs2>Database</text> <rect class="ca-row" x="616" y="160" width="128" height="36" rx="8" data-astro-cid-r4ygzgs2></rect> <text class="mono" x="680" y="183" data-label="dbrow" data-astro-cid-r4ygzgs2>product 42 · $19</text> </g> <text class="mono" x="400" y="270" data-label="cmd" data-astro-cid-r4ygzgs2>GET product:42 → MISS, read the database</text> <circle class="pk ca-pk-c" cx="190" cy="105" r="8" data-astro-cid-r4ygzgs2></circle> <circle class="pk ca-pk-d" cx="190" cy="178" r="8" data-astro-cid-r4ygzgs2></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CacheAsideScene.astro", void 0);

const $$RateLimiterScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { mode: "full" },
      vars: { "--tokens": "5" },
      labels: { tokens: "5 of 5 tokens", result: "bucket full" },
      title: "A token bucket starts full",
      text: "Each client gets a bucket with room for 5 tokens. Every request takes one token, and tokens refill at a steady rate."
    },
    {
      attrs: { mode: "burst" },
      vars: { "--tokens": "0" },
      labels: { tokens: "0 of 5 tokens", result: "5 requests pass \xB7 bucket empty" },
      title: "A burst uses up the tokens",
      text: "Five requests arrive at once and all pass, because the bucket had room. Bursts are allowed, but they spend the budget."
    },
    {
      attrs: { mode: "refill" },
      vars: { "--tokens": "2" },
      labels: { tokens: "2 of 5 tokens", result: "refill: 10 tokens per second" },
      title: "Tokens refill steadily",
      text: "The bucket gets 10 tokens per second, up to its capacity. A client that pauses earns its budget back."
    },
    {
      attrs: { mode: "flood" },
      vars: { "--tokens": "0" },
      labels: { tokens: "0 of 5 tokens", result: "429 Too Many Requests \xB7 Retry-After: 1" },
      title: "Requests beyond the budget are rejected",
      text: "A flood finds an empty bucket. The API answers 429 immediately, so the backend never sees the excess load."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated token bucket rate limiter walkthrough", "data-astro-cid-vbllbfha": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="rl-title" data-astro-cid-vbllbfha> <title id="rl-title">Client requests passing a token bucket, with excess requests rejected by a 429 response</title> <text class="lbl" x="400" y="26" data-label="result" data-astro-cid-vbllbfha>bucket full</text> <rect x="30" y="110" width="120" height="130" rx="14" data-astro-cid-vbllbfha></rect> <text class="lbl" x="90" y="160" data-astro-cid-vbllbfha>Client</text> <text class="sub" x="90" y="184" data-astro-cid-vbllbfha>bursty traffic</text> <line class="wire" x1="150" y1="200" x2="300" y2="200" data-astro-cid-vbllbfha></line> <rect class="rl-bucket" x="300" y="90" width="200" height="170" rx="22" data-astro-cid-vbllbfha></rect> <text class="lbl" x="400" y="78" data-astro-cid-vbllbfha>token bucket</text> <circle class="rl-tok" style="--k: 1" cx="344" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 2" cx="372" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 3" cx="400" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 4" cx="428" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 5" cx="456" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-drop" cx="400" cy="120" r="6" data-astro-cid-vbllbfha></circle> <text class="mono" x="400" y="290" data-label="tokens" data-astro-cid-vbllbfha>5 of 5 tokens</text> <line class="wire" x1="500" y1="200" x2="580" y2="200" data-astro-cid-vbllbfha></line> <rect x="580" y="110" width="180" height="130" rx="14" data-astro-cid-vbllbfha></rect> <text class="lbl" x="670" y="166" data-astro-cid-vbllbfha>API</text> <text class="sub" x="670" y="190" data-astro-cid-vbllbfha>backend</text> <circle class="pk rl-req" style="--d: 0s" cx="170" cy="170" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-req" style="--d: .25s" cx="170" cy="200" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-req" style="--d: .5s" cx="170" cy="230" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: 0s" cx="500" cy="190" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: .25s" cx="500" cy="210" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: .5s" cx="500" cy="230" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: 0s" cx="296" cy="170" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: .25s" cx="296" cy="200" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: .5s" cx="296" cy="230" r="7" data-astro-cid-vbllbfha></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/RateLimiterScene.astro", void 0);

const $$ApiGatewayScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "fanout" },
      labels: { gwtext: "one address for every client" },
      title: "Clients call one address",
      text: "Web, mobile and partner clients all call the same entry point. The gateway is the only door into the system, so cross-cutting concerns live in one place."
    },
    {
      attrs: { stage: "auth" },
      labels: { gwtext: "token verified \xB7 partner key checked" },
      title: "Check identity once at the edge",
      text: "The gateway validates tokens and API keys. Services trust the gateway instead of each repeating the same authentication logic."
    },
    {
      attrs: { stage: "route" },
      labels: { gwtext: "/orders/* \u2192 orders-service" },
      title: "Route by path, hide the internal layout",
      text: "Requests are routed by path and version. Clients never learn the internal service layout, so services can move or split without client changes."
    },
    {
      attrs: { stage: "limit" },
      labels: { gwtext: "partner over quota \u2192 429 at the edge" },
      title: "Enforce limits before traffic reaches services",
      text: "Rate limits and quotas are enforced at the gateway. A rejected call never reaches a service, so one noisy client cannot take the others down."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated API gateway walkthrough", "data-astro-cid-sinudg4w": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="gw-title" data-astro-cid-sinudg4w> <title id="gw-title">Web, mobile and partner clients calling one API gateway, which routes to internal services</title> <rect x="40" y="40" width="150" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="115" y="70" data-astro-cid-sinudg4w>Web app</text> <rect x="40" y="125" width="150" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="115" y="155" data-astro-cid-sinudg4w>Mobile app</text> <rect x="40" y="210" width="150" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="115" y="240" data-astro-cid-sinudg4w>Partner API</text> <line class="wire" x1="190" y1="65" x2="300" y2="65" data-astro-cid-sinudg4w></line> <line class="wire" x1="190" y1="150" x2="300" y2="150" data-astro-cid-sinudg4w></line> <line class="wire" x1="190" y1="235" x2="300" y2="235" data-astro-cid-sinudg4w></line> <rect class="gw-core" x="300" y="50" width="200" height="200" rx="18" data-astro-cid-sinudg4w></rect> <text class="lbl" x="400" y="110" data-astro-cid-sinudg4w>API gateway</text> <text class="sub" x="400" y="134" data-astro-cid-sinudg4w>auth · routing · limits</text> <text class="mono" x="400" y="200" data-label="gwtext" data-astro-cid-sinudg4w>one address for every client</text> <line class="wire" x1="500" y1="65" x2="600" y2="65" data-astro-cid-sinudg4w></line> <line class="wire" x1="500" y1="150" x2="600" y2="150" data-astro-cid-sinudg4w></line> <line class="wire" x1="500" y1="235" x2="600" y2="235" data-astro-cid-sinudg4w></line> <g class="gw-svc gw-svc-orders" data-astro-cid-sinudg4w> <rect x="600" y="40" width="160" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="680" y="70" data-astro-cid-sinudg4w>Orders</text> </g> <g class="gw-svc gw-svc-other" data-astro-cid-sinudg4w> <rect x="600" y="125" width="160" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="680" y="155" data-astro-cid-sinudg4w>Catalog</text> </g> <g class="gw-svc gw-svc-other" data-astro-cid-sinudg4w> <rect x="600" y="210" width="160" height="50" rx="12" data-astro-cid-sinudg4w></rect> <text class="lbl" x="680" y="240" data-astro-cid-sinudg4w>Payments</text> </g> <circle class="pk gw-in" style="--d: 0s" cx="190" cy="65" r="7" data-astro-cid-sinudg4w></circle> <circle class="pk gw-in" style="--d: .7s" cx="190" cy="150" r="7" data-astro-cid-sinudg4w></circle> <circle class="pk gw-in gw-partner" style="--d: .35s" cx="190" cy="235" r="7" data-astro-cid-sinudg4w></circle> <circle class="pk gw-out" style="--d: .9s" cx="500" cy="65" r="7" data-astro-cid-sinudg4w></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ApiGatewayScene.astro", void 0);

const $$BackendForFrontendScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "shared" },
      labels: { payload: "one response shape: 48 KB for every client" },
      title: "One generic API for every client",
      text: "A single API serves web and mobile. It returns the union of what any screen might need, so it fits no screen well."
    },
    {
      labels: { payload: "mobile downloads 48 KB and shows 6 KB" },
      title: "Every client pays for fields it never shows",
      text: "Mobile downloads the whole response on a slow connection. Every change to the shared shape also risks breaking both apps."
    },
    {
      attrs: { stage: "split" },
      labels: { payload: "each BFF returns the shape its screen needs" },
      title: "Give each client its own backend",
      text: "A backend for each frontend, owned by the team that builds that client. Each one can change on its own schedule."
    },
    {
      labels: { payload: "mobile: 6 KB \xB7 web: 48 KB" },
      title: "Aggregate and trim for the screen",
      text: "Each BFF calls the services, combines their answers and trims the payload for its screens. The frontend code stays simple."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated backend for frontend walkthrough", "data-astro-cid-a73quj22": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 310" role="img" aria-labelledby="bf-title" data-astro-cid-a73quj22> <title id="bf-title">Web and mobile clients calling either one shared API or one backend per client, with services behind them</title> <rect x="40" y="50" width="150" height="60" rx="12" data-astro-cid-a73quj22></rect> <text class="lbl" x="115" y="86" data-astro-cid-a73quj22>Web app</text> <rect x="40" y="190" width="150" height="60" rx="12" data-astro-cid-a73quj22></rect> <text class="lbl" x="115" y="226" data-astro-cid-a73quj22>Mobile app</text> <g class="bf-one" data-astro-cid-a73quj22> <rect x="260" y="100" width="180" height="100" rx="14" data-astro-cid-a73quj22></rect> <text class="lbl" x="350" y="140" data-astro-cid-a73quj22>Generic API</text> <text class="sub" x="350" y="164" data-astro-cid-a73quj22>one response for all</text> </g> <g class="bf-two" data-astro-cid-a73quj22> <rect x="260" y="40" width="180" height="80" rx="14" data-astro-cid-a73quj22></rect> <text class="lbl" x="350" y="76" data-astro-cid-a73quj22>Web BFF</text> <text class="sub" x="350" y="98" data-astro-cid-a73quj22>dense tables</text> </g> <g class="bf-two" data-astro-cid-a73quj22> <rect x="260" y="180" width="180" height="80" rx="14" data-astro-cid-a73quj22></rect> <text class="lbl" x="350" y="216" data-astro-cid-a73quj22>Mobile BFF</text> <text class="sub" x="350" y="238" data-astro-cid-a73quj22>cards, small images</text> </g> <line class="wire bf-one-wire" x1="190" y1="80" x2="260" y2="130" data-astro-cid-a73quj22></line> <line class="wire bf-one-wire" x1="190" y1="220" x2="260" y2="160" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="190" y1="80" x2="260" y2="80" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="190" y1="220" x2="260" y2="220" data-astro-cid-a73quj22></line> <line class="wire bf-one-wire" x1="440" y1="150" x2="600" y2="68" data-astro-cid-a73quj22></line> <line class="wire bf-one-wire" x1="440" y1="150" x2="600" y2="148" data-astro-cid-a73quj22></line> <line class="wire bf-one-wire" x1="440" y1="150" x2="600" y2="228" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="440" y1="80" x2="600" y2="68" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="440" y1="80" x2="600" y2="148" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="440" y1="220" x2="600" y2="148" data-astro-cid-a73quj22></line> <line class="wire bf-two-wire" x1="440" y1="220" x2="600" y2="228" data-astro-cid-a73quj22></line> <rect x="600" y="40" width="160" height="56" rx="12" data-astro-cid-a73quj22></rect> <text class="lbl" x="680" y="73" data-astro-cid-a73quj22>Catalog</text> <rect x="600" y="120" width="160" height="56" rx="12" data-astro-cid-a73quj22></rect> <text class="lbl" x="680" y="153" data-astro-cid-a73quj22>Orders</text> <rect x="600" y="200" width="160" height="56" rx="12" data-astro-cid-a73quj22></rect> <text class="lbl" x="680" y="233" data-astro-cid-a73quj22>Profile</text> <text class="mono" x="400" y="296" data-label="payload" data-astro-cid-a73quj22>one response shape: 48 KB for every client</text> <circle class="pk bf-pk" cx="190" cy="80" r="7" data-astro-cid-a73quj22></circle> <circle class="pk bf-pk bf-pk-mob" cx="190" cy="220" r="7" data-astro-cid-a73quj22></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/BackendForFrontendScene.astro", void 0);

const $$DatabasePerServiceScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "shared", alert: "off" },
      labels: { note: "", warn: "" },
      title: "One shared database",
      text: "All three services read and write the same database. It looks simpler, but every table becomes a contract that every team depends on."
    },
    {
      attrs: { alert: "on" },
      labels: { warn: "a column rename in orders breaks Billing and Shipping" },
      title: "Shared tables couple every team",
      text: "A schema change for one service now needs coordination with every service that reads those tables. Deploys become a group negotiation."
    },
    {
      attrs: { stage: "owned", alert: "off" },
      labels: { note: "Billing calls the Orders API, never its tables" },
      title: "Each service owns its data",
      text: "Each service has its own datastore. Other services can reach that data only through the owner\u2019s API, so the owner controls its schema."
    },
    {
      labels: { note: "a schema change ships with its owner, with no cross-team migration" },
      title: "The trade-off: no cross-service joins",
      text: "Teams change schemas independently. In exchange, cross-service queries and transactions need APIs, events, or sagas instead of SQL joins."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated database per service walkthrough", "data-astro-cid-pbnc6llc": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="dps-title" data-astro-cid-pbnc6llc> <title id="dps-title">Three services sharing one database compared with each service owning its own database</title> <rect x="40" y="40" width="170" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="lbl" x="125" y="73" data-astro-cid-pbnc6llc>Orders service</text> <rect x="40" y="120" width="170" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="lbl" x="125" y="153" data-astro-cid-pbnc6llc>Billing service</text> <rect x="40" y="200" width="170" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="lbl" x="125" y="233" data-astro-cid-pbnc6llc>Shipping service</text> <line class="wire db-api" x1="125" y1="96" x2="125" y2="120" data-astro-cid-pbnc6llc></line> <line class="wire db-api" x1="125" y1="176" x2="125" y2="200" data-astro-cid-pbnc6llc></line> <g class="db-shared" data-astro-cid-pbnc6llc> <line class="wire db-shared-wire" x1="210" y1="68" x2="560" y2="100" data-astro-cid-pbnc6llc></line> <line class="wire db-shared-wire" x1="210" y1="148" x2="560" y2="150" data-astro-cid-pbnc6llc></line> <line class="wire db-shared-wire" x1="210" y1="228" x2="560" y2="200" data-astro-cid-pbnc6llc></line> <rect x="560" y="40" width="200" height="216" rx="16" data-astro-cid-pbnc6llc></rect> <text class="lbl" x="660" y="72" data-astro-cid-pbnc6llc>Shared database</text> <text class="sub" x="660" y="94" data-astro-cid-pbnc6llc>orders · invoices · shipments</text> <text class="mono" x="660" y="150" data-astro-cid-pbnc6llc>orders.status</text> <text class="mono" x="660" y="184" data-astro-cid-pbnc6llc>invoices.amount</text> <text class="mono" x="660" y="218" data-astro-cid-pbnc6llc>shipments.eta</text> </g> <g class="db-owned" data-astro-cid-pbnc6llc> <line class="wire db-owned-wire" x1="210" y1="68" x2="480" y2="68" data-astro-cid-pbnc6llc></line> <line class="wire db-owned-wire" x1="210" y1="148" x2="480" y2="148" data-astro-cid-pbnc6llc></line> <line class="wire db-owned-wire" x1="210" y1="228" x2="480" y2="228" data-astro-cid-pbnc6llc></line> <rect x="480" y="40" width="160" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="sub" x="560" y="73" data-astro-cid-pbnc6llc>orders DB</text> <rect x="480" y="120" width="160" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="sub" x="560" y="153" data-astro-cid-pbnc6llc>billing DB</text> <rect x="480" y="200" width="160" height="56" rx="12" data-astro-cid-pbnc6llc></rect> <text class="sub" x="560" y="233" data-astro-cid-pbnc6llc>shipping DB</text> </g> <text class="db-warn" x="400" y="286" data-label="warn" data-astro-cid-pbnc6llc>a column rename in orders breaks Billing and Shipping</text> <text class="mono db-note" x="400" y="286" data-label="note" data-astro-cid-pbnc6llc></text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/DatabasePerServiceScene.astro", void 0);

const $$CqrsScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "command" },
      labels: { view: "no view yet", note: "the client sends a command to the write service" },
      title: "The write service handles the command",
      text: "A command such as \u201Cpay order 42\u201D goes to the write service. It checks the rules against its own database, such as whether the order can still be paid, and saves the change."
    },
    {
      attrs: { stage: "publish" },
      labels: { view: "no view yet", note: "the write service publishes OrderPaid to the event broker" },
      title: "The write service publishes an event",
      text: "After the change commits, the write service publishes an OrderPaid event to the broker. The event records what happened. It does not carry the read model, and the write service does not know who will read it."
    },
    {
      attrs: { stage: "project" },
      labels: { view: "order 42 \xB7 PAID", note: "the read service consumes the event and updates its read database" },
      title: "The read service builds its view",
      text: "The read service\u2019s projector consumes OrderPaid and updates its own read database, here with a denormalised order view. This happens a moment after the write, so the view can briefly lag behind. The read database is separate here, but a simpler setup can keep the read side as a second set of tables in the same database."
    },
    {
      attrs: { stage: "query" },
      labels: { view: "order 42 \xB7 PAID", note: "the client queries the read service, never the write service" },
      title: "Queries go to the read service",
      text: "Screens and reports send queries to the read service, which answers from its own view. Reads never touch the write database, so heavy queries cannot slow down commands."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated CQRS walkthrough: commands go to the write service, events go through a broker, and queries go to the read service", "data-astro-cid-uzuxdeup": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 330" role="img" aria-labelledby="cq-title" data-astro-cid-uzuxdeup> <title id="cq-title">A client sends commands to a write service, which publishes events to a broker. A read service consumes the events into its own read database, and the client sends queries to the read service.</title> <!-- Client --> <rect x="20" y="40" width="140" height="220" rx="14" data-astro-cid-uzuxdeup></rect> <text class="lbl" x="90" y="130" data-astro-cid-uzuxdeup>Client</text> <text class="sub" x="90" y="152" data-astro-cid-uzuxdeup>web or mobile app</text> <!-- Command path: client to write service --> <line class="wire" x1="160" y1="75" x2="220" y2="75" data-astro-cid-uzuxdeup></line> <text class="sub" x="190" y="64" data-astro-cid-uzuxdeup>command</text> <!-- Write service --> <rect class="cq-write" x="220" y="25" width="200" height="100" rx="14" data-astro-cid-uzuxdeup></rect> <text class="lbl" x="320" y="50" data-astro-cid-uzuxdeup>Write service</text> <text class="sub" x="320" y="70" data-astro-cid-uzuxdeup>order model · rules</text> <rect class="cq-db" x="240" y="82" width="160" height="28" rx="8" data-astro-cid-uzuxdeup></rect> <text class="mono" x="320" y="101" data-astro-cid-uzuxdeup>write DB · orders</text> <!-- Publish path: write service to broker --> <line class="wire" x1="420" y1="75" x2="500" y2="75" data-astro-cid-uzuxdeup></line> <text class="sub" x="460" y="64" data-astro-cid-uzuxdeup>publish</text> <!-- Event broker --> <rect class="cq-events" x="500" y="55" width="180" height="40" rx="20" data-astro-cid-uzuxdeup></rect> <text class="mono" x="590" y="80" data-astro-cid-uzuxdeup>OrderPaid</text> <text class="sub" x="590" y="40" data-astro-cid-uzuxdeup>event broker</text> <!-- Consume path: broker down to read service --> <line class="wire" x1="590" y1="95" x2="590" y2="190" data-astro-cid-uzuxdeup></line> <text class="sub" x="630" y="148" data-astro-cid-uzuxdeup>consume</text> <!-- Read service --> <rect class="cq-read" x="500" y="190" width="200" height="100" rx="14" data-astro-cid-uzuxdeup></rect> <text class="lbl" x="600" y="215" data-astro-cid-uzuxdeup>Read service</text> <text class="sub" x="600" y="235" data-astro-cid-uzuxdeup>projector · queries</text> <rect class="cq-db" x="520" y="242" width="160" height="42" rx="8" data-astro-cid-uzuxdeup></rect> <text class="mono" x="600" y="259" data-astro-cid-uzuxdeup>read DB · order_view</text> <text class="mono" x="600" y="277" data-label="view" data-astro-cid-uzuxdeup>no view yet</text> <!-- Query path: client to read service --> <line class="wire" x1="160" y1="240" x2="500" y2="240" data-astro-cid-uzuxdeup></line> <text class="sub" x="330" y="230" data-astro-cid-uzuxdeup>query</text> <text class="mono" x="400" y="315" data-label="note" data-astro-cid-uzuxdeup>the client sends a command to the write service</text> <!-- Moving messages, one per step --> <circle class="pk cq-cmd" cx="160" cy="75" r="7" data-astro-cid-uzuxdeup></circle> <circle class="pk cq-ev" cx="420" cy="75" r="7" data-astro-cid-uzuxdeup></circle> <circle class="pk cq-consume" cx="590" cy="95" r="7" data-astro-cid-uzuxdeup></circle> <circle class="pk cq-q" cx="160" cy="240" r="7" data-astro-cid-uzuxdeup></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CqrsScene.astro", void 0);

const $$CompetingConsumersScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { workers: "1", dead: "none" },
      vars: { "--backlog": "8" },
      labels: { queue: "backlog: 900 messages", worker: "1 worker \xB7 about 40 msg/s" },
      title: "One consumer cannot keep up",
      text: "The producer sends faster than a single consumer can process. The backlog keeps growing, and so does the delay for every new message."
    },
    {
      attrs: { workers: "3" },
      vars: { "--backlog": "5" },
      labels: { queue: "backlog draining", worker: "3 workers \xB7 about 120 msg/s" },
      title: "Add competing consumers",
      text: "More workers read from the same queue. Each message goes to exactly one worker, so the work is split rather than repeated."
    },
    {
      attrs: { dead: "w2" },
      labels: { queue: "worker 2 died before acknowledging", worker: "its message is redelivered to another worker" },
      title: "A failed worker does not lose work",
      text: "If a worker dies before it acknowledges a message, the broker redelivers that message to another worker. Handlers must therefore be idempotent."
    },
    {
      attrs: { dead: "none" },
      vars: { "--backlog": "0" },
      labels: { queue: "backlog: 0", worker: "3 workers \xB7 idle" },
      title: "Drain, then scale down",
      text: "When the queue empties, the extra workers sit idle, so scale them down or let autoscaling do it. Ordering is not guaranteed across workers."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated competing consumers walkthrough", "data-astro-cid-2i6j2rg6": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="cc-title" data-astro-cid-2i6j2rg6> <title id="cc-title">A producer filling a queue that several workers read from, with one worker failing and its message redelivered</title> <rect x="40" y="100" width="130" height="100" rx="14" data-astro-cid-2i6j2rg6></rect> <text class="lbl" x="105" y="150" data-astro-cid-2i6j2rg6>Producer</text> <text class="sub" x="105" y="172" data-astro-cid-2i6j2rg6>orders</text> <line class="wire" x1="170" y1="150" x2="230" y2="150" data-astro-cid-2i6j2rg6></line> <rect class="cc-queue" x="230" y="40" width="160" height="200" rx="14" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 1" x="246" y="58" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 2" x="246" y="80" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 3" x="246" y="102" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 4" x="246" y="124" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 5" x="246" y="146" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 6" x="246" y="168" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 7" x="246" y="190" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <rect class="cc-msg" style="--k: 8" x="246" y="212" width="128" height="16" rx="4" data-astro-cid-2i6j2rg6></rect> <text class="sub" x="310" y="268" data-label="queue" data-astro-cid-2i6j2rg6>backlog: 900 messages</text> <line class="wire" x1="390" y1="68" x2="480" y2="68" data-astro-cid-2i6j2rg6></line> <g class="cc-worker" data-astro-cid-2i6j2rg6> <rect x="480" y="40" width="200" height="56" rx="12" data-astro-cid-2i6j2rg6></rect> <text class="lbl" x="580" y="73" data-astro-cid-2i6j2rg6>Worker 1</text> </g> <g class="cc-extra" data-astro-cid-2i6j2rg6> <line class="wire" x1="390" y1="148" x2="480" y2="148" data-astro-cid-2i6j2rg6></line> <line class="wire" x1="390" y1="228" x2="480" y2="228" data-astro-cid-2i6j2rg6></line> <g class="cc-w2" data-astro-cid-2i6j2rg6> <rect x="480" y="120" width="200" height="56" rx="12" data-astro-cid-2i6j2rg6></rect> <text class="lbl" x="580" y="153" data-astro-cid-2i6j2rg6>Worker 2</text> <text class="cc-x" x="650" y="158" data-astro-cid-2i6j2rg6>✕</text> </g> <g class="cc-w3" data-astro-cid-2i6j2rg6> <rect x="480" y="200" width="200" height="56" rx="12" data-astro-cid-2i6j2rg6></rect> <text class="lbl" x="580" y="233" data-astro-cid-2i6j2rg6>Worker 3</text> </g> <circle class="pk cc-pk cc-pk-2" cx="395" cy="148" r="7" data-astro-cid-2i6j2rg6></circle> <circle class="pk cc-pk cc-pk-3" cx="395" cy="228" r="7" data-astro-cid-2i6j2rg6></circle> </g> <text class="sub" x="580" y="284" data-label="worker" data-astro-cid-2i6j2rg6>1 worker · about 40 msg/s</text> <circle class="pk cc-pk cc-pk-1" cx="395" cy="68" r="7" data-astro-cid-2i6j2rg6></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CompetingConsumersScene.astro", void 0);

const $$LoadSheddingScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "calm" },
      vars: { "--load": "0.5" },
      labels: { gauge: "load 50%", result: "every request served in 120 ms" },
      title: "Normal load, plenty of headroom",
      text: "Every request is served quickly. The service has spare capacity, so nothing needs to be refused."
    },
    {
      attrs: { stage: "overload" },
      vars: { "--load": "1" },
      labels: { gauge: "load 140%", result: "queue grows \xB7 9 s latency \xB7 timeouts" },
      title: "A spike overloads the service",
      text: "Requests queue up and every response slows down. Clients time out and retry, which adds even more load to a service that is already drowning."
    },
    {
      attrs: { stage: "shed" },
      vars: { "--load": "0.9" },
      labels: { gauge: "load 90%", result: "browse shed with 503 \xB7 checkout served" },
      title: "Shed low-priority work early",
      text: "The service refuses browse requests immediately with a cheap 503 and Retry-After. Capacity goes to checkout, which is the work that earns revenue."
    },
    {
      attrs: { stage: "recover" },
      vars: { "--load": "0.55" },
      labels: { gauge: "load 55%", result: "latency back to 130 ms" },
      title: "Recover without a restart",
      text: "When load falls, shedding stops and browse traffic returns. Clients that respect Retry-After come back gradually instead of all at once."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated load shedding walkthrough", "data-astro-cid-gjdehx5k": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="ls-title" data-astro-cid-gjdehx5k> <title id="ls-title">Clients sending checkout and browse requests to a service, with a load gauge showing overload and shedding</title> <rect x="40" y="50" width="140" height="200" rx="14" data-astro-cid-gjdehx5k></rect> <text class="lbl" x="110" y="80" data-astro-cid-gjdehx5k>Clients</text> <text class="sub" x="110" y="102" data-astro-cid-gjdehx5k>checkout + browse</text> <line class="wire" x1="180" y1="150" x2="300" y2="150" data-astro-cid-gjdehx5k></line> <rect class="ls-server" x="300" y="50" width="200" height="200" rx="16" data-astro-cid-gjdehx5k></rect> <text class="lbl" x="400" y="90" data-astro-cid-gjdehx5k>Checkout service</text> <text class="sub" x="400" y="112" data-astro-cid-gjdehx5k>200 worker threads</text> <line class="wire" x1="500" y1="150" x2="620" y2="150" data-astro-cid-gjdehx5k></line> <rect x="620" y="50" width="140" height="200" rx="14" data-astro-cid-gjdehx5k></rect> <text class="lbl" x="690" y="80" data-astro-cid-gjdehx5k>Served</text> <text class="sub" x="690" y="102" data-astro-cid-gjdehx5k>responses</text> <rect class="ls-track" x="540" y="50" width="28" height="200" rx="8" data-astro-cid-gjdehx5k></rect> <rect class="ls-fill" x="540" y="50" width="28" height="200" rx="8" data-astro-cid-gjdehx5k></rect> <text class="mono" x="554" y="272" data-label="gauge" data-astro-cid-gjdehx5k>load 50%</text> <text class="mono" x="400" y="290" data-label="result" data-astro-cid-gjdehx5k>every request served in 120 ms</text> <circle class="pk ls-req" style="--d: 0s" cx="180" cy="90" r="7" data-astro-cid-gjdehx5k></circle> <circle class="pk ls-req" style="--d: .7s" cx="180" cy="170" r="7" data-astro-cid-gjdehx5k></circle> <circle class="pk ls-ok" style="--d: .35s" cx="180" cy="130" r="7" data-astro-cid-gjdehx5k></circle> <circle class="pk ls-ok" style="--d: 1.05s" cx="180" cy="210" r="7" data-astro-cid-gjdehx5k></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/LoadSheddingScene.astro", void 0);

const $$CanaryReleaseScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "v1" },
      vars: { "--canary": "0" },
      labels: { split: "v1 100% \xB7 v2 0%", metrics: "v1 error rate 0.1% \xB7 p95 205 ms" },
      title: "Everyone is on v1",
      text: "The new version v2 is deployed alongside v1, but it receives no real traffic yet. Deploying and releasing are now separate steps."
    },
    {
      attrs: { stage: "canary" },
      vars: { "--canary": "0.05" },
      labels: { split: "v2 5% \xB7 v1 95%", metrics: "error rate: v1 0.1% \xB7 v2 0.1%" },
      title: "Send 5% of real traffic to v2",
      text: "Only a small share of users hits v2. Compare its errors and latency with v1 under the same real load, not against a guess."
    },
    {
      attrs: { stage: "ramp" },
      vars: { "--canary": "0.5" },
      labels: { split: "v2 50% \xB7 v1 50%", metrics: "v2 p95 210 ms vs v1 205 ms" },
      title: "Grow the share while the metrics hold",
      text: "If the metrics stay within agreed limits, the share grows in steps: 5%, 25%, 50%, then 100%. Each step waits for a clean window."
    },
    {
      attrs: { stage: "rollback" },
      vars: { "--canary": "0" },
      labels: { split: "v2 0% \xB7 all traffic back on v1", metrics: "v2 error rate 8% \u2192 rolled back" },
      title: "Roll back in seconds if v2 misbehaves",
      text: "v2 errors jump to 8%. The router sends all traffic back to v1 within seconds, and v2 is investigated without users on it."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated canary release walkthrough", "data-astro-cid-7lk5riwy": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="cn-title" data-astro-cid-7lk5riwy> <title id="cn-title">A load balancer splitting traffic between stable v1 and canary v2, shown as a grid of requests</title> <rect x="40" y="90" width="150" height="100" rx="14" data-astro-cid-7lk5riwy></rect> <text class="lbl" x="115" y="130" data-astro-cid-7lk5riwy>Load balancer</text> <text class="sub" x="115" y="154" data-astro-cid-7lk5riwy>weighted routing</text> <line class="wire" x1="190" y1="120" x2="300" y2="80" data-astro-cid-7lk5riwy></line> <line class="wire" x1="190" y1="160" x2="300" y2="180" data-astro-cid-7lk5riwy></line> <rect class="cn-v1" x="300" y="40" width="240" height="80" rx="14" data-astro-cid-7lk5riwy></rect> <text class="lbl" x="420" y="78" data-astro-cid-7lk5riwy>v1 · stable</text> <text class="sub" x="420" y="102" data-astro-cid-7lk5riwy>4 pods</text> <rect class="cn-v2" x="300" y="160" width="240" height="40" rx="14" data-astro-cid-7lk5riwy></rect> <text class="lbl" x="420" y="186" data-astro-cid-7lk5riwy>v2 · canary</text> <rect x="100" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="130" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="160" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="190" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="220" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="250" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="280" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="310" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="340" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="370" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="400" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="430" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="460" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="490" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="520" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="550" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="580" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="610" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="640" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect x="670" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 1" x="100" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 2" x="130" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 3" x="160" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 4" x="190" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 5" x="220" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 6" x="250" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 7" x="280" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 8" x="310" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 9" x="340" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 10" x="370" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 11" x="400" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 12" x="430" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 13" x="460" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 14" x="490" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 15" x="520" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 16" x="550" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 17" x="580" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 18" x="610" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 19" x="640" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <rect class="cn-over" style="--k: 20" x="670" y="215" width="22" height="22" rx="4" data-astro-cid-7lk5riwy></rect> <text class="mono" x="400" y="262" data-label="split" data-astro-cid-7lk5riwy>v1 100% · v2 0%</text> <text class="sub" x="400" y="286" data-label="metrics" data-astro-cid-7lk5riwy>v1 error rate 0.1% · p95 205 ms</text> <circle class="pk cn-pk-1" cx="190" cy="100" r="7" data-astro-cid-7lk5riwy></circle> <circle class="pk cn-pk-2" cx="190" cy="180" r="7" data-astro-cid-7lk5riwy></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CanaryReleaseScene.astro", void 0);

const $$ShardingScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "route" },
      vars: { "--s1": "0.1", "--s2": "0.1", "--s3": "0.1", "--s4": "0.1" },
      labels: { note: "hash(customerId) % 4 picks the shard" },
      title: "Hash the key to choose a shard",
      text: "The router hashes the customer ID and picks a shard. The same key always lands on the same shard, so its data is found by computing where it is."
    },
    {
      vars: { "--s1": "0.5", "--s2": "0.5", "--s3": "0.5", "--s4": "0.5" },
      labels: { note: "each shard runs at about half capacity" },
      title: "Good keys spread the load",
      text: "When the key space is well distributed, every shard carries a similar load. Adding shards then adds capacity evenly."
    },
    {
      attrs: { stage: "hot" },
      vars: { "--s1": "0.25", "--s2": "1", "--s3": "0.2", "--s4": "0.3" },
      labels: { note: "shard 2 is at its limit while the others sit idle" },
      title: "A hot key overloads one shard",
      text: "One very active customer, or a field with few distinct values, sends most writes to one key. That shard maxes out while the others sit idle."
    },
    {
      attrs: { stage: "split" },
      vars: { "--s1": "0.5", "--s2": "0.55", "--s3": "0.5", "--s4": "0.5" },
      labels: { note: "the hot key is split into sub-keys across shards" },
      title: "Split the hot key",
      text: "Add a suffix or a composite key, so the writes for that customer spread over several shards. Reads for that key then fan out to those shards."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated sharding walkthrough", "data-astro-cid-rmzxg4hs": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="sh-title" data-astro-cid-rmzxg4hs> <title id="sh-title">Requests routed by a hash to four shards, with bars showing each shard's load</title> <rect x="40" y="100" width="130" height="100" rx="14" data-astro-cid-rmzxg4hs></rect> <text class="lbl" x="105" y="140" data-astro-cid-rmzxg4hs>Requests</text> <text class="sub" x="105" y="162" data-astro-cid-rmzxg4hs>customer IDs</text> <line class="wire" x1="170" y1="150" x2="230" y2="150" data-astro-cid-rmzxg4hs></line> <rect x="230" y="100" width="130" height="100" rx="14" data-astro-cid-rmzxg4hs></rect> <text class="lbl" x="295" y="140" data-astro-cid-rmzxg4hs>Router</text> <text class="sub" x="295" y="162" data-astro-cid-rmzxg4hs>hash % 4</text> <line class="wire sh-wire" x1="360" y1="150" x2="450" y2="52" data-astro-cid-rmzxg4hs></line> <line class="wire sh-wire" x1="360" y1="150" x2="450" y2="114" data-astro-cid-rmzxg4hs></line> <line class="wire sh-wire" x1="360" y1="150" x2="450" y2="176" data-astro-cid-rmzxg4hs></line> <line class="wire sh-wire" x1="360" y1="150" x2="450" y2="238" data-astro-cid-rmzxg4hs></line> <rect class="sh-shard" x="450" y="30" width="310" height="44" rx="10" data-astro-cid-rmzxg4hs></rect> <text class="sh-name" x="470" y="57" data-astro-cid-rmzxg4hs>shard 1</text> <rect class="sh-track" x="600" y="45" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-bar sh-bar-1" x="600" y="45" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-shard" x="450" y="92" width="310" height="44" rx="10" data-astro-cid-rmzxg4hs></rect> <text class="sh-name" x="470" y="119" data-astro-cid-rmzxg4hs>shard 2</text> <rect class="sh-track" x="600" y="107" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-bar sh-bar-2" x="600" y="107" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-shard" x="450" y="154" width="310" height="44" rx="10" data-astro-cid-rmzxg4hs></rect> <text class="sh-name" x="470" y="181" data-astro-cid-rmzxg4hs>shard 3</text> <rect class="sh-track" x="600" y="169" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-bar sh-bar-3" x="600" y="169" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-shard" x="450" y="216" width="310" height="44" rx="10" data-astro-cid-rmzxg4hs></rect> <text class="sh-name" x="470" y="243" data-astro-cid-rmzxg4hs>shard 4</text> <rect class="sh-track" x="600" y="231" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <rect class="sh-bar sh-bar-4" x="600" y="231" width="150" height="14" rx="7" data-astro-cid-rmzxg4hs></rect> <text class="mono" x="400" y="290" data-label="note" data-astro-cid-rmzxg4hs>hash(customerId) % 4 picks the shard</text> <circle class="pk sh-pk" cx="175" cy="150" r="7" data-astro-cid-rmzxg4hs></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ShardingScene.astro", void 0);

const $$StranglerFigScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "legacy" },
      labels: { note: "every route goes to the monolith" },
      title: "One monolith handles everything",
      text: "All features live in one deployable. Every change, including invoices, goes through the same release and the same database."
    },
    {
      attrs: { stage: "migrating" },
      labels: { note: "/invoices/* \u2192 new service \xB7 everything else \u2192 monolith" },
      title: "Carve out one slice behind the same facade",
      text: "A facade in front of the monolith sends invoice traffic to a new service. Clients see no change, and the risk is limited to one slice."
    },
    {
      attrs: { stage: "retired" },
      labels: { note: "invoices removed from the monolith" },
      title: "Retire the old module",
      text: "Once the new service has the traffic and the data, the old module is deleted. The next slice is carved out the same way, and the monolith shrinks over time."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated strangler fig migration walkthrough", "data-astro-cid-cipfgx5b": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="sf-title" data-astro-cid-cipfgx5b> <title id="sf-title">A facade routing invoice traffic to a new service while the rest of the monolith is still in place</title> <rect x="40" y="110" width="130" height="80" rx="14" data-astro-cid-cipfgx5b></rect> <text class="lbl" x="105" y="145" data-astro-cid-cipfgx5b>Client</text> <text class="sub" x="105" y="168" data-astro-cid-cipfgx5b>web · mobile</text> <line class="wire" x1="170" y1="150" x2="220" y2="150" data-astro-cid-cipfgx5b></line> <rect x="220" y="110" width="130" height="80" rx="14" data-astro-cid-cipfgx5b></rect> <text class="lbl" x="285" y="145" data-astro-cid-cipfgx5b>Facade</text> <text class="sub" x="285" y="168" data-astro-cid-cipfgx5b>routes by path</text> <line class="wire sf-old-wire" x1="350" y1="130" x2="430" y2="95" data-astro-cid-cipfgx5b></line> <line class="wire sf-new-wire" x1="350" y1="170" x2="430" y2="225" data-astro-cid-cipfgx5b></line> <rect class="sf-mono" x="430" y="40" width="330" height="110" rx="16" data-astro-cid-cipfgx5b></rect> <text class="lbl" x="595" y="68" data-astro-cid-cipfgx5b>Legacy monolith</text> <rect x="446" y="82" width="100" height="28" rx="8" data-astro-cid-cipfgx5b></rect> <text class="mono" x="496" y="101" data-astro-cid-cipfgx5b>orders</text> <rect x="556" y="82" width="100" height="28" rx="8" data-astro-cid-cipfgx5b></rect> <text class="mono" x="606" y="101" data-astro-cid-cipfgx5b>catalog</text> <g class="sf-inv" data-astro-cid-cipfgx5b> <rect x="446" y="118" width="210" height="24" rx="8" data-astro-cid-cipfgx5b></rect> <text class="mono" x="551" y="135" data-astro-cid-cipfgx5b>invoices (old)</text> </g> <g class="sf-new" data-astro-cid-cipfgx5b> <rect x="430" y="190" width="330" height="70" rx="16" data-astro-cid-cipfgx5b></rect> <text class="lbl" x="595" y="220" data-astro-cid-cipfgx5b>Invoices service (new)</text> <text class="sub" x="595" y="242" data-astro-cid-cipfgx5b>own database</text> </g> <text class="mono" x="400" y="290" data-label="note" data-astro-cid-cipfgx5b>every route goes to the monolith</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/StranglerFigScene.astro", void 0);

const $$ServiceDiscoveryScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "idle", r1: "on", r2: "off", r3: "off" },
      labels: { entries: "orders \u2192 10.0.1.5" },
      title: "Instances register themselves on startup",
      text: "Each new orders instance announces its address to the registry when it starts. Nothing is edited by hand."
    },
    {
      attrs: { r2: "on", r3: "on" },
      labels: { entries: "orders \u2192 10.0.1.5, 10.0.1.6, 10.0.1.7" },
      title: "Heartbeats keep entries fresh",
      text: "Instances send a heartbeat every few seconds. The registry keeps only the ones that still answer."
    },
    {
      attrs: { stage: "lookup" },
      labels: { entries: "lookup orders \u2192 3 healthy instances" },
      title: "Clients look up services by name",
      text: "Checkout asks for orders by name and gets the live addresses. No DNS edit or config change is needed when instances come and go."
    },
    {
      attrs: { r2: "down" },
      labels: { entries: "orders \u2192 10.0.1.5, 10.0.1.7 (.6 removed)" },
      title: "A dead instance drops out",
      text: "When orders-2 stops heartbeating, the registry evicts it. Lookups stop returning it after the heartbeat timeout."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated service discovery walkthrough", "data-astro-cid-7q7sst2z": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="sd-title" data-astro-cid-7q7sst2z> <title id="sd-title">A checkout service looking up orders instances through a service registry that receives heartbeats</title> <rect x="40" y="40" width="130" height="60" rx="14" data-astro-cid-7q7sst2z></rect> <text class="lbl" x="105" y="76" data-astro-cid-7q7sst2z>Checkout</text> <line class="wire" x1="170" y1="70" x2="250" y2="70" data-astro-cid-7q7sst2z></line> <rect x="250" y="30" width="300" height="80" rx="16" data-astro-cid-7q7sst2z></rect> <text class="lbl" x="400" y="62" data-astro-cid-7q7sst2z>Service registry</text> <text class="mono" x="400" y="92" data-label="entries" data-astro-cid-7q7sst2z>orders → 10.0.1.5</text> <line class="wire sd-hb sd-hb-1" x1="400" y1="110" x2="160" y2="180" data-astro-cid-7q7sst2z></line> <line class="wire sd-hb sd-hb-2" x1="400" y1="110" x2="400" y2="180" data-astro-cid-7q7sst2z></line> <line class="wire sd-hb sd-hb-3" x1="400" y1="110" x2="640" y2="180" data-astro-cid-7q7sst2z></line> <g class="sd-i sd-i1" data-astro-cid-7q7sst2z> <rect x="60" y="180" width="200" height="70" rx="12" data-astro-cid-7q7sst2z></rect> <text class="lbl" x="160" y="210" data-astro-cid-7q7sst2z>orders-1</text> <text class="sub" x="160" y="232" data-astro-cid-7q7sst2z>10.0.1.5</text> </g> <g class="sd-i sd-i2" data-astro-cid-7q7sst2z> <rect x="300" y="180" width="200" height="70" rx="12" data-astro-cid-7q7sst2z></rect> <text class="lbl" x="400" y="210" data-astro-cid-7q7sst2z>orders-2</text> <text class="sub" x="400" y="232" data-astro-cid-7q7sst2z>10.0.1.6</text> </g> <g class="sd-i sd-i3" data-astro-cid-7q7sst2z> <rect x="540" y="180" width="200" height="70" rx="12" data-astro-cid-7q7sst2z></rect> <text class="lbl" x="640" y="210" data-astro-cid-7q7sst2z>orders-3</text> <text class="sub" x="640" y="232" data-astro-cid-7q7sst2z>10.0.1.7</text> </g> <circle class="pk sd-q" cx="170" cy="70" r="7" data-astro-cid-7q7sst2z></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ServiceDiscoveryScene.astro", void 0);

const $$ServiceMeshSidecarScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "plain" },
      labels: { note: "retries, TLS and metrics are written into every service" },
      title: "Every service carries network code",
      text: "Each service implements retries, timeouts, TLS and metrics itself. Each language and team does it slightly differently, and the gaps show up in production."
    },
    {
      attrs: { stage: "sidecar" },
      labels: { note: "a proxy beside each service handles mTLS, retries and metrics" },
      title: "Move the network code into a sidecar proxy",
      text: "A proxy runs beside each service. Traffic goes app \u2192 proxy \u2192 proxy \u2192 app, and the proxies handle encryption and retries. The app code stays simple."
    },
    {
      attrs: { stage: "mesh" },
      labels: { note: "the control plane pushes policy and certificates to every proxy" },
      title: "A control plane manages every proxy",
      text: "The mesh control plane distributes certificates and policy to all proxies. One rule change applies everywhere without redeploying a single service."
    },
    {
      attrs: { stage: "retry" },
      labels: { note: "proxy retries a 503 from service B \xB7 app A sees one success" },
      title: "Retries happen out of sight",
      text: "When service B returns a 503, the proxy retries according to policy. The calling app gets one successful response and no retry logic of its own."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated sidecar and service mesh walkthrough", "data-astro-cid-tfg555kw": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 320" role="img" aria-labelledby="sm-title" data-astro-cid-tfg555kw> <title id="sm-title">Two service pods, each with a sidecar proxy, connected through a control plane</title> <rect class="sm-pod" x="40" y="40" width="300" height="190" rx="16" data-astro-cid-tfg555kw></rect> <text class="sub" x="190" y="64" data-astro-cid-tfg555kw>pod · service A</text> <rect x="60" y="100" width="120" height="60" rx="12" data-astro-cid-tfg555kw></rect> <text class="lbl" x="120" y="136" data-astro-cid-tfg555kw>app A</text> <rect class="sm-pod" x="460" y="40" width="300" height="190" rx="16" data-astro-cid-tfg555kw></rect> <text class="sub" x="610" y="64" data-astro-cid-tfg555kw>pod · service B</text> <rect x="480" y="100" width="120" height="60" rx="12" data-astro-cid-tfg555kw></rect> <text class="lbl" x="540" y="136" data-astro-cid-tfg555kw>app B</text> <g class="sm-proxy" data-astro-cid-tfg555kw> <rect x="220" y="100" width="100" height="60" rx="12" data-astro-cid-tfg555kw></rect> <text class="lbl" x="270" y="128" data-astro-cid-tfg555kw>proxy</text> <text class="sub" x="270" y="148" data-astro-cid-tfg555kw>mTLS · retry</text> </g> <g class="sm-proxy" data-astro-cid-tfg555kw> <rect x="640" y="100" width="100" height="60" rx="12" data-astro-cid-tfg555kw></rect> <text class="lbl" x="690" y="128" data-astro-cid-tfg555kw>proxy</text> <text class="sub" x="690" y="148" data-astro-cid-tfg555kw>mTLS · retry</text> </g> <line class="wire sm-proxy" x1="180" y1="130" x2="220" y2="130" data-astro-cid-tfg555kw></line> <line class="wire sm-proxy" x1="320" y1="130" x2="640" y2="130" data-astro-cid-tfg555kw></line> <line class="wire sm-proxy" x1="740" y1="130" x2="600" y2="130" data-astro-cid-tfg555kw></line> <line class="wire sm-direct" x1="180" y1="130" x2="480" y2="130" data-astro-cid-tfg555kw></line> <rect class="sm-cp-box" x="230" y="262" width="340" height="40" rx="12" data-astro-cid-tfg555kw></rect> <text class="sub" x="400" y="287" data-astro-cid-tfg555kw>control plane · policy and certificates</text> <line class="sm-cp" x1="270" y1="262" x2="270" y2="160" data-astro-cid-tfg555kw></line> <line class="sm-cp" x1="690" y1="262" x2="690" y2="160" data-astro-cid-tfg555kw></line> <text class="mono" x="400" y="316" data-label="note" data-astro-cid-tfg555kw>retries, TLS and metrics are written into every service</text> <circle class="pk sm-pk" cx="180" cy="130" r="7" data-astro-cid-tfg555kw></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ServiceMeshSidecarScene.astro", void 0);

const $$ApiCompositionScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "request" },
      labels: { note: "one request: GET /order-view/42" },
      title: "The client makes one call",
      text: "The order page needs the order, the customer and the shipment. Instead of three calls from the browser, the client calls one composition endpoint."
    },
    {
      attrs: { stage: "fanout" },
      labels: { note: "the composer calls three services in parallel" },
      title: "The composer fans out",
      text: "The composer calls the customers, orders and shipments services in parallel. Each service keeps its own data and its own API."
    },
    {
      attrs: { stage: "merge" },
      labels: { note: "merged into one OrderView and returned" },
      title: "Merge the answers into one view",
      text: "The composer joins the three answers into one response shaped for the page. The join happens in the composer, not in any service\u2019s database."
    },
    {
      attrs: { stage: "partial" },
      labels: { note: "shipments timed out \xB7 view returned with shipping marked unavailable" },
      title: "Degrade when one service is slow",
      text: "If shipments times out, the composer still returns the order and customer, with shipping marked unavailable. One slow service does not blank the whole page."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated API composition walkthrough", "data-astro-cid-ihjmoz27": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="ac-title" data-astro-cid-ihjmoz27> <title id="ac-title">A client calling one composer endpoint that fans out to customers, orders and shipments and merges their answers</title> <rect x="40" y="110" width="130" height="80" rx="14" data-astro-cid-ihjmoz27></rect> <text class="lbl" x="105" y="145" data-astro-cid-ihjmoz27>Client</text> <text class="sub" x="105" y="168" data-astro-cid-ihjmoz27>one call</text> <line class="wire" x1="170" y1="150" x2="230" y2="150" data-astro-cid-ihjmoz27></line> <rect x="230" y="40" width="170" height="220" rx="16" data-astro-cid-ihjmoz27></rect> <text class="lbl" x="315" y="140" data-astro-cid-ihjmoz27>API composer</text> <text class="sub" x="315" y="164" data-astro-cid-ihjmoz27>fan out · merge</text> <line class="wire" x1="400" y1="68" x2="480" y2="68" data-astro-cid-ihjmoz27></line> <line class="wire" x1="400" y1="150" x2="480" y2="150" data-astro-cid-ihjmoz27></line> <line class="wire" x1="400" y1="232" x2="480" y2="232" data-astro-cid-ihjmoz27></line> <rect x="480" y="40" width="200" height="56" rx="12" data-astro-cid-ihjmoz27></rect> <text class="lbl" x="580" y="73" data-astro-cid-ihjmoz27>Customers</text> <rect x="480" y="122" width="200" height="56" rx="12" data-astro-cid-ihjmoz27></rect> <text class="lbl" x="580" y="155" data-astro-cid-ihjmoz27>Orders</text> <g class="ac-ship" data-astro-cid-ihjmoz27> <rect x="480" y="204" width="200" height="56" rx="12" data-astro-cid-ihjmoz27></rect> <text class="lbl" x="580" y="237" data-astro-cid-ihjmoz27>Shipments</text> </g> <text class="mono" x="400" y="290" data-label="note" data-astro-cid-ihjmoz27>one request: GET /order-view/42</text> <circle class="pk ac-req" cx="170" cy="150" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-o1" style="--d: 0s" cx="400" cy="68" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-o2" style="--d: .2s" cx="400" cy="150" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-o3" style="--d: .4s" cx="400" cy="232" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-b1" style="--d: 0s" cx="480" cy="68" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-b2" style="--d: .2s" cx="480" cy="150" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-b3" style="--d: .4s" cx="480" cy="232" r="7" data-astro-cid-ihjmoz27></circle> <circle class="pk ac-resp" cx="230" cy="150" r="7" data-astro-cid-ihjmoz27></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ApiCompositionScene.astro", void 0);

const $$EventSourcingScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "append" },
      vars: { "--n": "1" },
      labels: { state: "PENDING", note: "a command appends a fact, it never updates a row" },
      title: "Store facts, not current state",
      text: "A command is validated and then appended to the log as an event. Past events are never edited or deleted."
    },
    {
      vars: { "--n": "3" },
      labels: { state: "PAID \xB7 $120", note: "the log grows one fact at a time" },
      title: "The log is the source of truth",
      text: "OrderPlaced, ItemAdded and PaymentReceived are now stored in order. The full history of the order is always available."
    },
    {
      attrs: { stage: "replay" },
      vars: { "--n": "4" },
      labels: { state: "SHIPPED \xB7 $120", note: "current state = fold over the events, in order" },
      title: "Replay the log to rebuild state",
      text: "The current state is computed by replaying the events in order. The same log can rebuild any read model, including a new one added later."
    },
    {
      attrs: { stage: "snapshot" },
      labels: { note: "snapshot at event 1000 \xB7 replay only the events after it" },
      title: "Snapshots keep replays short",
      text: "Replaying millions of events on every load is slow. Store a snapshot every so often, then replay only the events that came after it."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated event sourcing walkthrough", "data-astro-cid-hx2bdhdj": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="es-title" data-astro-cid-hx2bdhdj> <title id="es-title">A command appending events to an append-only log, with the current state rebuilt by replaying the log</title> <rect x="40" y="110" width="150" height="80" rx="14" data-astro-cid-hx2bdhdj></rect> <text class="lbl" x="115" y="140" data-astro-cid-hx2bdhdj>Command</text> <text class="sub" x="115" y="164" data-astro-cid-hx2bdhdj>PayOrder #42</text> <line class="wire" x1="190" y1="150" x2="250" y2="150" data-astro-cid-hx2bdhdj></line> <rect class="es-store" x="250" y="30" width="280" height="240" rx="16" data-astro-cid-hx2bdhdj></rect> <text class="lbl" x="390" y="58" data-astro-cid-hx2bdhdj>Event store · append only</text> <g class="es-row" style="--k: 1" data-astro-cid-hx2bdhdj> <rect x="270" y="76" width="240" height="36" rx="8" data-astro-cid-hx2bdhdj></rect> <text class="mono" x="390" y="99" data-astro-cid-hx2bdhdj>1 · OrderPlaced</text> </g> <g class="es-row" style="--k: 2" data-astro-cid-hx2bdhdj> <rect x="270" y="120" width="240" height="36" rx="8" data-astro-cid-hx2bdhdj></rect> <text class="mono" x="390" y="143" data-astro-cid-hx2bdhdj>2 · ItemAdded</text> </g> <g class="es-row" style="--k: 3" data-astro-cid-hx2bdhdj> <rect x="270" y="164" width="240" height="36" rx="8" data-astro-cid-hx2bdhdj></rect> <text class="mono" x="390" y="187" data-astro-cid-hx2bdhdj>3 · PaymentReceived</text> </g> <g class="es-row" style="--k: 4" data-astro-cid-hx2bdhdj> <rect x="270" y="208" width="240" height="36" rx="8" data-astro-cid-hx2bdhdj></rect> <text class="mono" x="390" y="231" data-astro-cid-hx2bdhdj>4 · Shipped</text> </g> <text class="sub es-snap" x="390" y="262" data-astro-cid-hx2bdhdj>snapshot @ event 1000 · replay the tail</text> <line class="wire" x1="530" y1="150" x2="580" y2="150" data-astro-cid-hx2bdhdj></line> <rect class="es-state" x="580" y="70" width="180" height="120" rx="16" data-astro-cid-hx2bdhdj></rect> <text class="lbl" x="670" y="104" data-astro-cid-hx2bdhdj>Current state</text> <text class="mono" x="670" y="142" data-label="state" data-astro-cid-hx2bdhdj>PENDING</text> <text class="mono" x="400" y="296" data-label="note" data-astro-cid-hx2bdhdj>a command appends a fact, it never updates a row</text> <circle class="pk es-cmd" cx="190" cy="150" r="7" data-astro-cid-hx2bdhdj></circle> <circle class="pk es-rd" cx="530" cy="150" r="7" data-astro-cid-hx2bdhdj></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/EventSourcingScene.astro", void 0);

const $$ClaimCheckScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "direct" },
      labels: { note: "a 40 MB payload inside the message", qlabel: "broker limit 256 KB \xB7 send rejected" },
      title: "Big payloads do not belong in messages",
      text: "The producer puts a 40 MB document inside the message. Brokers cap message size, and large messages slow the whole queue, so the send is rejected."
    },
    {
      attrs: { stage: "claim" },
      labels: { note: "upload to blob storage \xB7 send a small claim ticket", qlabel: "queue holds small tickets only" },
      title: "Claim check: store the payload, send the ticket",
      text: "The producer uploads the document to blob storage and gets a claim ID. Only the small ticket, a few hundred bytes, travels through the queue."
    },
    {
      attrs: { stage: "fetch" },
      labels: { note: "the consumer redeems the claim ID to read the blob", qlabel: "queue stays fast at any document size" },
      title: "The consumer redeems the claim",
      text: "The consumer takes the ticket, fetches the payload from blob storage using the claim ID, and processes it. Queue performance no longer depends on document size."
    },
    {
      attrs: { stage: "cleanup" },
      labels: { note: "blob deleted after success \xB7 lifecycle rule as a backstop", qlabel: "ticket acknowledged" },
      title: "Clean up the stored payload",
      text: "After processing succeeds, the blob is deleted. A lifecycle rule removes any blobs left behind by failures, so storage does not grow forever."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated claim check walkthrough", "data-astro-cid-f6qij6is": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 310" role="img" aria-labelledby="cl-title" data-astro-cid-f6qij6is> <title id="cl-title">A producer storing a large payload in blob storage and sending only a claim ticket through the queue to a consumer</title> <rect x="40" y="110" width="130" height="80" rx="14" data-astro-cid-f6qij6is></rect> <text class="lbl" x="105" y="145" data-astro-cid-f6qij6is>Producer</text> <text class="sub" x="105" y="168" data-astro-cid-f6qij6is>40 MB document</text> <rect class="cl-queue" x="250" y="100" width="200" height="100" rx="14" data-astro-cid-f6qij6is></rect> <text class="lbl" x="350" y="136" data-astro-cid-f6qij6is>Queue</text> <text class="sub" x="350" y="160" data-label="qlabel" data-astro-cid-f6qij6is>broker limit 256 KB · send rejected</text> <line class="wire" x1="450" y1="150" x2="560" y2="150" data-astro-cid-f6qij6is></line> <rect x="560" y="110" width="180" height="80" rx="14" data-astro-cid-f6qij6is></rect> <text class="lbl" x="650" y="145" data-astro-cid-f6qij6is>Consumer</text> <text class="sub" x="650" y="168" data-astro-cid-f6qij6is>processes the document</text> <rect class="cl-blob" x="250" y="222" width="200" height="60" rx="14" data-astro-cid-f6qij6is></rect> <text class="lbl" x="350" y="258" data-astro-cid-f6qij6is>Blob storage</text> <line class="wire cl-blob-wire" x1="170" y1="200" x2="250" y2="240" data-astro-cid-f6qij6is></line> <line class="wire cl-blob-wire" x1="560" y1="240" x2="450" y2="250" data-astro-cid-f6qij6is></line> <text class="mono" x="400" y="302" data-label="note" data-astro-cid-f6qij6is>a 40 MB payload inside the message</text> <circle class="pk cl-big" cx="190" cy="150" r="16" data-astro-cid-f6qij6is></circle> <circle class="pk cl-blobup" cx="190" cy="240" r="8" data-astro-cid-f6qij6is></circle> <circle class="pk cl-ticket-a" cx="190" cy="150" r="6" data-astro-cid-f6qij6is></circle> <circle class="pk cl-ticket-b" cx="450" cy="150" r="6" data-astro-cid-f6qij6is></circle> <circle class="pk cl-fetch" cx="450" cy="250" r="8" data-astro-cid-f6qij6is></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ClaimCheckScene.astro", void 0);

const $$HedgedRequestsScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "normal" },
      labels: { timing: "one request \xB7 p99 900 ms when replica 1 is busy" },
      title: "One slow replica sets the latency",
      text: "Most requests are fast, but about one in a hundred lands on a busy replica. The caller waits for that slow tail, and the user feels it."
    },
    {
      attrs: { stage: "hedge" },
      labels: { timing: "no reply after 50 ms \xB7 send a second copy to replica 2" },
      title: "Hedge: send a second copy",
      text: "If the first reply has not arrived after a short delay, close to the 95th percentile, send the same request to another replica and wait for whichever answers first."
    },
    {
      attrs: { stage: "winner" },
      labels: { timing: "replica 2 answers first \xB7 the other request is cancelled \xB7 p99 180 ms" },
      title: "Take the first answer, cancel the rest",
      text: "The first reply wins and the slower request is cancelled. Hedges fire only for slow requests, so the extra load is a small share of traffic."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated hedged requests walkthrough", "data-astro-cid-iwxouh3c": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="hd-title" data-astro-cid-iwxouh3c> <title id="hd-title">A client sending a request to replica 1, then a hedged copy to replica 2 that answers first</title> <rect x="40" y="40" width="130" height="220" rx="16" data-astro-cid-iwxouh3c></rect> <text class="lbl" x="105" y="140" data-astro-cid-iwxouh3c>Client</text> <text class="sub" x="105" y="164" data-astro-cid-iwxouh3c>timer: 50 ms</text> <line class="wire" x1="170" y1="75" x2="380" y2="75" data-astro-cid-iwxouh3c></line> <line class="wire" x1="170" y1="225" x2="380" y2="225" data-astro-cid-iwxouh3c></line> <rect x="380" y="40" width="240" height="70" rx="12" data-astro-cid-iwxouh3c></rect> <text class="lbl" x="500" y="70" data-astro-cid-iwxouh3c>Replica 1</text> <text class="sub" x="500" y="92" data-astro-cid-iwxouh3c>busy · slow tail</text> <rect x="380" y="190" width="240" height="70" rx="12" data-astro-cid-iwxouh3c></rect> <text class="lbl" x="500" y="220" data-astro-cid-iwxouh3c>Replica 2</text> <text class="sub" x="500" y="242" data-astro-cid-iwxouh3c>idle</text> <text class="mono" x="400" y="284" data-label="timing" data-astro-cid-iwxouh3c>one request · p99 900 ms when replica 1 is busy</text> <circle class="pk hd-1" cx="170" cy="75" r="7" data-astro-cid-iwxouh3c></circle> <circle class="pk hd-2" cx="170" cy="225" r="7" data-astro-cid-iwxouh3c></circle> <circle class="pk hd-ret" cx="380" cy="225" r="7" data-astro-cid-iwxouh3c></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/HedgedRequestsScene.astro", void 0);

const $$HealthChecksScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { p1: "ok", p2: "ok", p3: "ok" },
      labels: { status: "3 of 3 pods ready and live" },
      title: "Liveness and readiness ask different questions",
      text: "Readiness asks: should this pod get traffic right now? Liveness asks: is this pod stuck and in need of a restart? The platform polls both."
    },
    {
      attrs: { p2: "notready" },
      labels: { status: "pod-2 not ready: warming its cache \xB7 out of rotation" },
      title: "Readiness takes a pod out of rotation",
      text: "pod-2 is alive but still warming its cache. It fails readiness, so the load balancer stops sending it traffic. It is not restarted, and it returns when ready."
    },
    {
      attrs: { p2: "ok", p3: "dead" },
      labels: { status: "pod-3 liveness failed: deadlocked \xB7 restarting" },
      title: "Liveness restarts a stuck pod",
      text: "pod-3 is deadlocked and no longer answers its liveness probe. The platform restarts it, which is the only fix for a process that cannot recover on its own."
    },
    {
      attrs: { p3: "ok" },
      labels: { status: "3 of 3 pods ready and live" },
      title: "Healthy again, back in rotation",
      text: "The restarted pod passes its probes and rejoins the rotation. Users see no outage, because traffic was already flowing to the other pods."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated health checks walkthrough", "data-astro-cid-r6nvsbjj": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="hc-title" data-astro-cid-r6nvsbjj> <title id="hc-title">A load balancer routing traffic to three pods, each with readiness and liveness status</title> <rect x="260" y="30" width="280" height="50" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="lbl" x="400" y="61" data-astro-cid-r6nvsbjj>Load balancer</text> <line class="wire hc-wire hc-wire-1" x1="400" y1="80" x2="180" y2="140" data-astro-cid-r6nvsbjj></line> <line class="wire hc-wire hc-wire-2" x1="400" y1="80" x2="400" y2="140" data-astro-cid-r6nvsbjj></line> <line class="wire hc-wire hc-wire-3" x1="400" y1="80" x2="620" y2="140" data-astro-cid-r6nvsbjj></line> <g class="hc-pod hc-pod-1" data-astro-cid-r6nvsbjj> <rect x="80" y="140" width="200" height="130" rx="16" data-astro-cid-r6nvsbjj></rect> <text class="lbl" x="180" y="166" data-astro-cid-r6nvsbjj>pod-1</text> <rect class="hc-pill hc-live hc-live-1" x="100" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="140" y="197" data-astro-cid-r6nvsbjj>live</text> <rect class="hc-pill hc-ready hc-ready-1" x="190" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="230" y="197" data-astro-cid-r6nvsbjj>ready</text> <circle class="hc-beat hc-beat-1" cx="180" cy="232" r="10" data-astro-cid-r6nvsbjj></circle> <text class="sub" x="180" y="258" data-astro-cid-r6nvsbjj>serving traffic</text> </g> <g class="hc-pod hc-pod-2" data-astro-cid-r6nvsbjj> <rect x="300" y="140" width="200" height="130" rx="16" data-astro-cid-r6nvsbjj></rect> <text class="lbl" x="400" y="166" data-astro-cid-r6nvsbjj>pod-2</text> <rect class="hc-pill hc-live hc-live-2" x="320" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="360" y="197" data-astro-cid-r6nvsbjj>live</text> <rect class="hc-pill hc-ready hc-ready-2" x="410" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="450" y="197" data-astro-cid-r6nvsbjj>ready</text> <circle class="hc-beat hc-beat-2" cx="400" cy="232" r="10" data-astro-cid-r6nvsbjj></circle> <text class="sub" x="400" y="258" data-astro-cid-r6nvsbjj>cache warming</text> </g> <g class="hc-pod hc-pod-3" data-astro-cid-r6nvsbjj> <rect x="520" y="140" width="200" height="130" rx="16" data-astro-cid-r6nvsbjj></rect> <text class="lbl" x="620" y="166" data-astro-cid-r6nvsbjj>pod-3</text> <rect class="hc-pill hc-live hc-live-3" x="540" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="580" y="197" data-astro-cid-r6nvsbjj>live</text> <rect class="hc-pill hc-ready hc-ready-3" x="630" y="180" width="80" height="24" rx="12" data-astro-cid-r6nvsbjj></rect> <text class="mono" x="670" y="197" data-astro-cid-r6nvsbjj>ready</text> <circle class="hc-beat hc-beat-3" cx="620" cy="232" r="10" data-astro-cid-r6nvsbjj></circle> <text class="sub" x="620" y="258" data-astro-cid-r6nvsbjj>serving traffic</text> </g> <text class="mono" x="400" y="290" data-label="status" data-astro-cid-r6nvsbjj>3 of 3 pods ready and live</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/HealthChecksScene.astro", void 0);

const $$DistributedTracingScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "flow" },
      labels: { traceid: "trace 4bf92f\u2026 \xB7 traceparent header", note: "the same trace ID is passed on every call" },
      title: "One request gets one trace ID",
      text: "The gateway creates a trace ID and passes it in a header. Each service on the path reuses that ID when it calls the next service."
    },
    {
      attrs: { stage: "trace" },
      labels: { note: "each service reports a span with start, end and parent" },
      title: "Spans stitch into one timeline",
      text: "Each service reports a span with its start time, end time and parent. The tracing backend joins them by trace ID and draws a waterfall."
    },
    {
      attrs: { stage: "slow" },
      labels: { note: "bank call: 2.1 s of 2.4 s total" },
      title: "Find the slow hop in seconds",
      text: "The waterfall shows where the time went. Instead of guessing which service is slow, you can see that the bank call accounts for almost all of it."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated distributed tracing walkthrough", "data-astro-cid-4nx4ygn3": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="tr-title" data-astro-cid-4nx4ygn3> <title id="tr-title">One request passing through four services with a trace ID, and a waterfall of spans showing the slow bank call</title> <text class="mono" x="400" y="26" data-label="traceid" data-astro-cid-4nx4ygn3>trace 4bf92f… · traceparent header</text> <rect x="40" y="50" width="130" height="60" rx="12" data-astro-cid-4nx4ygn3></rect> <text class="lbl" x="105" y="86" data-astro-cid-4nx4ygn3>Gateway</text> <line class="wire" x1="170" y1="80" x2="230" y2="80" data-astro-cid-4nx4ygn3></line> <rect x="230" y="50" width="130" height="60" rx="12" data-astro-cid-4nx4ygn3></rect> <text class="lbl" x="295" y="86" data-astro-cid-4nx4ygn3>Orders</text> <line class="wire" x1="360" y1="80" x2="420" y2="80" data-astro-cid-4nx4ygn3></line> <rect x="420" y="50" width="130" height="60" rx="12" data-astro-cid-4nx4ygn3></rect> <text class="lbl" x="485" y="86" data-astro-cid-4nx4ygn3>Payments</text> <line class="wire" x1="550" y1="80" x2="610" y2="80" data-astro-cid-4nx4ygn3></line> <rect x="610" y="50" width="150" height="60" rx="12" data-astro-cid-4nx4ygn3></rect> <text class="lbl" x="685" y="86" data-astro-cid-4nx4ygn3>Bank API</text> <rect class="tr-span tr-s1" x="40" y="150" width="720" height="18" rx="4" data-astro-cid-4nx4ygn3></rect> <text class="mono tr-label tr-l1" x="50" y="163" data-astro-cid-4nx4ygn3>gateway · 2.4 s</text> <rect class="tr-span tr-s2" x="70" y="176" width="120" height="18" rx="4" data-astro-cid-4nx4ygn3></rect> <text class="mono tr-label tr-l2" x="78" y="189" data-astro-cid-4nx4ygn3>orders</text> <rect class="tr-span tr-s3" x="190" y="202" width="480" height="18" rx="4" data-astro-cid-4nx4ygn3></rect> <text class="mono tr-label tr-l3" x="198" y="215" data-astro-cid-4nx4ygn3>payments</text> <rect class="tr-span tr-s4" x="250" y="228" width="420" height="18" rx="4" data-astro-cid-4nx4ygn3></rect> <text class="mono tr-label tr-l4" x="258" y="241" data-label="bank" data-astro-cid-4nx4ygn3>bank API</text> <text class="mono" x="400" y="290" data-label="note" data-astro-cid-4nx4ygn3>the same trace ID is passed on every call</text> <circle class="pk tr-1" cx="170" cy="80" r="7" data-astro-cid-4nx4ygn3></circle> <circle class="pk tr-2" cx="360" cy="80" r="7" data-astro-cid-4nx4ygn3></circle> <circle class="pk tr-3" cx="550" cy="80" r="7" data-astro-cid-4nx4ygn3></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/DistributedTracingScene.astro", void 0);

const $$FeatureTogglesScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "ramp" },
      vars: { "--rollout": "0" },
      labels: { flag: "new-checkout: OFF", note: "deployed, but no user sees it yet" },
      title: "Ship the code dark",
      text: "The new checkout is deployed behind a flag that is off. The code is in production, but no user runs it yet, so the release and the launch are separate decisions."
    },
    {
      vars: { "--rollout": "2" },
      labels: { flag: "new-checkout: staff only", note: "2 internal users see the new path" },
      title: "Turn it on for a few users first",
      text: "Staff and beta users get the new path first. Real traffic tests the code, while everyone else stays on the old path."
    },
    {
      vars: { "--rollout": "8" },
      labels: { flag: "new-checkout: 40% of users", note: "sticky per user, so each user sees one consistent path" },
      title: "Ramp up by percentage",
      text: "The share grows while error rates and latency stay healthy. Assignment is sticky per user, so nobody flips between paths on every page load."
    },
    {
      attrs: { stage: "kill" },
      vars: { "--rollout": "0" },
      labels: { flag: "kill switch: OFF", note: "turned off in seconds, no deploy needed" },
      title: "Kill switch when something breaks",
      text: "If the new path misbehaves, the flag goes off and every user returns to the old path within seconds. No rollback deploy is needed."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated feature toggle rollout walkthrough", "data-astro-cid-brnfq45u": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="ft-title" data-astro-cid-brnfq45u> <title id="ft-title">Twenty users shown as dots, with a feature flag service turning the new checkout on for a growing share</title> <circle class="ft-user" style="--k: 1" cx="90" cy="90" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 2" cx="146" cy="90" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 3" cx="202" cy="90" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 4" cx="258" cy="90" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 5" cx="314" cy="90" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 6" cx="90" cy="138" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 7" cx="146" cy="138" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 8" cx="202" cy="138" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 9" cx="258" cy="138" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 10" cx="314" cy="138" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 11" cx="90" cy="186" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 12" cx="146" cy="186" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 13" cx="202" cy="186" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 14" cx="258" cy="186" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 15" cx="314" cy="186" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 16" cx="90" cy="234" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 17" cx="146" cy="234" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 18" cx="202" cy="234" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 19" cx="258" cy="234" r="16" data-astro-cid-brnfq45u></circle> <circle class="ft-user" style="--k: 20" cx="314" cy="234" r="16" data-astro-cid-brnfq45u></circle> <text class="sub" x="202" y="278" data-astro-cid-brnfq45u>20 users · filled = new checkout</text> <rect class="ft-flag" x="400" y="40" width="360" height="110" rx="16" data-astro-cid-brnfq45u></rect> <text class="lbl" x="580" y="74" data-astro-cid-brnfq45u>Flag service</text> <text class="mono" x="580" y="108" data-label="flag" data-astro-cid-brnfq45u>new-checkout: OFF</text> <text class="sub" x="580" y="132" data-label="note" data-astro-cid-brnfq45u>deployed, but no user sees it yet</text> <rect class="ft-code" x="400" y="180" width="360" height="90" rx="12" data-astro-cid-brnfq45u></rect> <text class="mono" x="580" y="212" data-astro-cid-brnfq45u>if (flags.isOn("new-checkout", user))</text> <text class="mono" x="580" y="236" data-astro-cid-brnfq45u> newCheckout(); else oldCheckout();</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/FeatureTogglesScene.astro", void 0);

const $$LeaderElectionScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { leader: "none", dead: "none" },
      labels: { lock: "lease free \xB7 all nodes compete", role1: "candidate", role2: "candidate", role3: "candidate" },
      title: "Nodes compete for one lease",
      text: "Three nodes try to acquire the same lease in a lock store. Only one of them can hold it at a time, so only one can act as leader."
    },
    {
      attrs: { leader: "2" },
      labels: { lock: "lease held by node-2 \xB7 renewed every 3 s", role1: "follower", role2: "leader", role3: "follower" },
      title: "The holder leads and keeps renewing",
      text: "node-2 wins the lease and renews it on a schedule. While the renewals arrive, the others stay followers and wait."
    },
    {
      attrs: { dead: "2" },
      labels: { lock: "node-2 stops renewing \xB7 lease expires in 10 s", role2: "down" },
      title: "A crashed leader loses the lease",
      text: "node-2 stops responding. Nobody renews its lease, so it expires, and the remaining nodes are allowed to compete for it again."
    },
    {
      attrs: { leader: "3" },
      labels: { lock: "node-3 acquires the lease \xB7 term 8", role1: "follower", role3: "leader" },
      title: "Takeover, with a fencing token",
      text: "node-3 takes the lease with a higher term number. Any late write from node-2 carries the old term and is rejected, so two leaders cannot both act."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated leader election walkthrough", "data-astro-cid-gzfdrop7": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="le-title" data-astro-cid-gzfdrop7> <title id="le-title">Three nodes competing for a lease in a lock store, with one node acting as leader</title> <rect x="240" y="30" width="320" height="50" rx="12" data-astro-cid-gzfdrop7></rect> <text class="lbl" x="400" y="52" data-astro-cid-gzfdrop7>Lock store</text> <text class="mono" x="400" y="70" data-label="lock" data-astro-cid-gzfdrop7>lease free · all nodes compete</text> <g class="le-node le-node-1" data-astro-cid-gzfdrop7> <rect x="60" y="130" width="200" height="110" rx="16" data-astro-cid-gzfdrop7></rect> <text class="lbl" x="160" y="158" data-astro-cid-gzfdrop7>node-1</text> <text class="sub" x="160" y="178" data-label="role1" data-astro-cid-gzfdrop7>candidate</text> <rect class="le-pill le-pill-1" x="100" y="196" width="120" height="26" rx="13" data-astro-cid-gzfdrop7></rect> <text class="mono le-pill-text" x="160" y="213" data-astro-cid-gzfdrop7>LEADER</text> </g> <g class="le-node le-node-2" data-astro-cid-gzfdrop7> <rect x="300" y="130" width="200" height="110" rx="16" data-astro-cid-gzfdrop7></rect> <text class="lbl" x="400" y="158" data-astro-cid-gzfdrop7>node-2</text> <text class="sub" x="400" y="178" data-label="role2" data-astro-cid-gzfdrop7>candidate</text> <rect class="le-pill le-pill-2" x="340" y="196" width="120" height="26" rx="13" data-astro-cid-gzfdrop7></rect> <text class="mono le-pill-text" x="400" y="213" data-astro-cid-gzfdrop7>LEADER</text> </g> <g class="le-node le-node-3" data-astro-cid-gzfdrop7> <rect x="540" y="130" width="200" height="110" rx="16" data-astro-cid-gzfdrop7></rect> <text class="lbl" x="640" y="158" data-astro-cid-gzfdrop7>node-3</text> <text class="sub" x="640" y="178" data-label="role3" data-astro-cid-gzfdrop7>candidate</text> <rect class="le-pill le-pill-3" x="580" y="196" width="120" height="26" rx="13" data-astro-cid-gzfdrop7></rect> <text class="mono le-pill-text" x="640" y="213" data-astro-cid-gzfdrop7>LEADER</text> </g> <circle class="pk le-hb le-hb-1" cx="160" cy="125" r="7" data-astro-cid-gzfdrop7></circle> <circle class="pk le-hb le-hb-2" cx="400" cy="125" r="7" data-astro-cid-gzfdrop7></circle> <circle class="pk le-hb le-hb-3" cx="640" cy="125" r="7" data-astro-cid-gzfdrop7></circle> <text class="mono" x="400" y="276" data-astro-cid-gzfdrop7>a leader holds a lease and renews it; a late write from an old term is rejected</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/LeaderElectionScene.astro", void 0);

const $$ConsistentHashingScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "ring" },
      labels: { note: "each key belongs to the next node clockwise", count: "3 nodes \xB7 6 keys" },
      title: "Place nodes and keys on a ring",
      text: "Each node takes a position on a hash ring, and each key is hashed to a point on the same ring. A key belongs to the first node clockwise from its point."
    },
    {
      attrs: { stage: "add" },
      labels: { note: "adding node D moves only the keys in its arc", count: "1 of 6 keys moved (K1)" },
      title: "Add a node: only one arc moves",
      text: "Node D lands between A and B. Only the keys between A and D move to D. Every other key stays where it is, so most of the cache stays warm."
    },
    {
      attrs: { stage: "modulo" },
      labels: { note: "with hash % N, going from 3 to 4 nodes moves about 5 of 6 keys", count: "most cached data is lost" },
      title: "Compare with hash modulo",
      text: "With hash % N, changing N reshuffles almost every key, so most of the cache misses at once. Consistent hashing keeps the damage to one arc."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated consistent hashing walkthrough", "data-astro-cid-lxwadxrc": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="ch-title" data-astro-cid-lxwadxrc> <title id="ch-title">Nodes and keys placed on a hash ring; adding a node moves only the keys in its arc</title> <circle class="ch-ring" cx="250" cy="150" r="110" data-astro-cid-lxwadxrc></circle> <text class="lbl" x="250" y="18" data-astro-cid-lxwadxrc>A</text> <circle class="ch-node ch-node-a" cx="250" cy="40" r="13" data-astro-cid-lxwadxrc></circle> <text class="lbl" x="345" y="190" data-astro-cid-lxwadxrc>B</text> <circle class="ch-node ch-node-b" cx="345" cy="205" r="13" data-astro-cid-lxwadxrc></circle> <text class="lbl" x="155" y="190" data-astro-cid-lxwadxrc>C</text> <circle class="ch-node ch-node-c" cx="155" cy="205" r="13" data-astro-cid-lxwadxrc></circle> <text class="lbl ch-node-d-label" x="345" y="84" data-astro-cid-lxwadxrc>D</text> <circle class="ch-node ch-node-d" cx="345" cy="95" r="13" data-astro-cid-lxwadxrc></circle> <rect class="ch-key ch-owner-b ch-k1" x="282" y="41" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <rect class="ch-key ch-owner-b ch-k2" x="352" y="125" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <rect class="ch-key ch-owner-c ch-k3" x="299" y="239" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <rect class="ch-key ch-owner-c ch-k4" x="206" y="247" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <rect class="ch-key ch-owner-a ch-k5" x="136" y="125" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <rect class="ch-key ch-owner-a ch-k6" x="189" y="49" width="12" height="12" rx="3" data-astro-cid-lxwadxrc></rect> <text class="sub" x="600" y="130" data-label="note" data-astro-cid-lxwadxrc>each key belongs to the next node clockwise</text> <text class="mono" x="600" y="160" data-label="count" data-astro-cid-lxwadxrc>3 nodes · 6 keys</text> <text class="sub" x="600" y="230" data-astro-cid-lxwadxrc>K1–K6 = keys · colour = owning node</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ConsistentHashingScene.astro", void 0);

const $$HotPartitionScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "even" },
      labels: {
        key: "10,000 writes/s \xB7 keys hash evenly",
        note: "Four partitions, about 2,500 writes/s each",
        "load-0": "\u2248 2,500/s",
        "load-1": "\u2248 2,500/s",
        "load-2": "\u2248 2,500/s",
        "load-3": "\u2248 2,500/s"
      },
      title: "Load is spread across partitions",
      text: "The cluster takes 10,000 writes per second, and each of the four partitions holds a share of the keys. Each partition handles about 2,500 writes per second, so no node is busier than the others."
    },
    {
      attrs: { stage: "hot" },
      labels: {
        key: "post 42 gets 6,000 of the 10,000 writes/s",
        note: "All 6,000 hash to one key, so they hit partition 2",
        "load-0": "\u2248 1,000/s",
        "load-1": "\u2248 1,000/s",
        "load-2": "\u2248 7,000/s",
        "load-3": "\u2248 1,000/s"
      },
      title: "One key overloads its partition",
      text: "Post 42 receives 6,000 likes per second, and every one of them hashes to the same key. Partition 2 takes about 7,000 writes per second while the others take about 1,000 each. Adding a fifth partition would not help, because the hot key still maps to one partition."
    },
    {
      attrs: { stage: "salted" },
      labels: {
        key: "likes:post42#0 \u2026 likes:post42#15",
        note: "The 16 sub-keys hash to all four partitions",
        "load-0": "\u2248 2,500/s",
        "load-1": "\u2248 2,500/s",
        "load-2": "\u2248 2,500/s",
        "load-3": "\u2248 2,500/s"
      },
      title: "Split the hot key into 16 sub-keys",
      text: "Each like picks one of 16 sub-keys at random, so about 375 writes per second land on each sub-key. The suffix changes the hash, so the sub-keys spread across the partitions: four per partition, about 1,500 per second from post 42. With the normal 1,000 per second, each partition runs at about 2,500. Reads add up all 16 sub-keys."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated hot partition walkthrough", "data-astro-cid-ojjdlfrw": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="hp-title" data-astro-cid-ojjdlfrw> <title id="hp-title">Four partitions. One hot key overloads partition 2, then it is split into 16 sub-keys that spread the load evenly across all four partitions</title> <text class="mono" x="400" y="26" data-label="key" data-astro-cid-ojjdlfrw>10,000 writes/s · keys hash evenly</text> <text class="sub" x="400" y="46" data-label="note" data-astro-cid-ojjdlfrw>Four partitions, about 2,500 writes/s each</text> <g class="hp-part hp-part-0" data-astro-cid-ojjdlfrw> <rect x="80" y="110" width="140" height="90" rx="12" data-astro-cid-ojjdlfrw></rect> <text class="lbl" x="150" y="136" data-astro-cid-ojjdlfrw>partition 0</text> <rect class="hp-bar hp-bar-0" x="90" y="176" width="42" height="14" rx="4" data-astro-cid-ojjdlfrw></rect> <text class="mono hp-load" x="150" y="222" data-label="load-0" data-astro-cid-ojjdlfrw>≈ 2,500/s</text> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="90" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="119" y="130" data-astro-cid-ojjdlfrw>#0</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="152" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="181" y="130" data-astro-cid-ojjdlfrw>#1</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="90" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="119" y="152" data-astro-cid-ojjdlfrw>#2</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="152" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="181" y="152" data-astro-cid-ojjdlfrw>#3</text></g> </g> <g class="hp-part hp-part-1" data-astro-cid-ojjdlfrw> <rect x="260" y="110" width="140" height="90" rx="12" data-astro-cid-ojjdlfrw></rect> <text class="lbl" x="330" y="136" data-astro-cid-ojjdlfrw>partition 1</text> <rect class="hp-bar hp-bar-1" x="270" y="176" width="42" height="14" rx="4" data-astro-cid-ojjdlfrw></rect> <text class="mono hp-load" x="330" y="222" data-label="load-1" data-astro-cid-ojjdlfrw>≈ 2,500/s</text> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="270" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="299" y="130" data-astro-cid-ojjdlfrw>#4</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="332" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="361" y="130" data-astro-cid-ojjdlfrw>#5</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="270" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="299" y="152" data-astro-cid-ojjdlfrw>#6</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="332" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="361" y="152" data-astro-cid-ojjdlfrw>#7</text></g> </g> <g class="hp-part hp-part-2" data-astro-cid-ojjdlfrw> <rect x="440" y="110" width="140" height="90" rx="12" data-astro-cid-ojjdlfrw></rect> <text class="lbl" x="510" y="136" data-astro-cid-ojjdlfrw>partition 2</text> <rect class="hp-bar hp-bar-2" x="450" y="176" width="42" height="14" rx="4" data-astro-cid-ojjdlfrw></rect> <text class="mono hp-load" x="510" y="222" data-label="load-2" data-astro-cid-ojjdlfrw>≈ 2,500/s</text> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="450" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="479" y="130" data-astro-cid-ojjdlfrw>#8</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="512" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="541" y="130" data-astro-cid-ojjdlfrw>#9</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="450" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="479" y="152" data-astro-cid-ojjdlfrw>#10</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="512" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="541" y="152" data-astro-cid-ojjdlfrw>#11</text></g> </g> <g class="hp-part hp-part-3" data-astro-cid-ojjdlfrw> <rect x="620" y="110" width="140" height="90" rx="12" data-astro-cid-ojjdlfrw></rect> <text class="lbl" x="690" y="136" data-astro-cid-ojjdlfrw>partition 3</text> <rect class="hp-bar hp-bar-3" x="630" y="176" width="42" height="14" rx="4" data-astro-cid-ojjdlfrw></rect> <text class="mono hp-load" x="690" y="222" data-label="load-3" data-astro-cid-ojjdlfrw>≈ 2,500/s</text> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="630" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="659" y="130" data-astro-cid-ojjdlfrw>#12</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="692" y="118" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="721" y="130" data-astro-cid-ojjdlfrw>#13</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="630" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="659" y="152" data-astro-cid-ojjdlfrw>#14</text></g> <g class="hp-chip" data-astro-cid-ojjdlfrw><rect x="692" y="140" width="58" height="16" rx="4" data-astro-cid-ojjdlfrw></rect><text x="721" y="152" data-astro-cid-ojjdlfrw>#15</text></g> </g> <circle class="pk hp-pk hp-pk-0" cx="400" cy="70" r="7" data-astro-cid-ojjdlfrw></circle> <circle class="pk hp-pk hp-pk-1" cx="400" cy="70" r="7" data-astro-cid-ojjdlfrw></circle> <circle class="pk hp-pk hp-pk-2" cx="400" cy="70" r="7" data-astro-cid-ojjdlfrw></circle> <circle class="pk hp-pk hp-pk-3" cx="400" cy="70" r="7" data-astro-cid-ojjdlfrw></circle> <text class="mono" x="400" y="270" data-astro-cid-ojjdlfrw>bar length: writes per second for each partition (1px = 60 writes/s)</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/HotPartitionScene.astro", void 0);

const $$SplitBrainScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "healthy" },
      labels: { roleA: "leader \xB7 term 1", roleB: "follower", roleC: "follower", store: "last token 1", note: "One leader, term 1. Every write carries a fencing token." },
      title: "One leader, one active view",
      text: "Three nodes agree on a single leader for term 1. Each write carries the leader\u2019s fencing token, and storage remembers the highest token it has accepted."
    },
    {
      attrs: { stage: "partition" },
      labels: { roleA: "cut off \xB7 thinks it leads", roleB: "elected \xB7 term 2", roleC: "follower", store: "last token 2", note: "The network splits. The majority side elects node-B for term 2 and keeps writing. node-A cannot reach a quorum." },
      title: "The network splits and two leaders appear",
      text: "node-A is cut off from the others, but it has not noticed. It still believes it is the leader. The majority side elects node-B with a higher term and accepts its writes with token 2."
    },
    {
      attrs: { stage: "fenced" },
      labels: { roleA: "stale leader \xB7 term 1", roleB: "leader \xB7 term 2", roleC: "follower", store: "rejected token 1", note: "The network heals. node-A\u2019s delayed write carries token 1, but storage has already seen token 2, so the write is rejected." },
      title: "The old leader\u2019s write is fenced off",
      text: "The stale write reaches storage after the partition heals. Storage compares tokens, sees that token 1 is older than token 2, and refuses the write. Only the current leader can change data."
    },
    {
      attrs: { stage: "healed" },
      labels: { roleA: "follower \xB7 term 2", roleB: "leader \xB7 term 2", roleC: "follower", store: "last token 2", note: "node-A sees term 2 and steps down. Only node-B\u2019s writes were kept." },
      title: "The cluster converges on one leader",
      text: "node-A learns about term 2 from the other nodes and becomes a follower. The cluster is back to one leader, and the conflicting write was never applied."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated split brain walkthrough", "data-astro-cid-sun5dclq": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="sb-title" data-astro-cid-sun5dclq> <title id="sb-title">Three nodes split by a network partition, with storage that rejects a write carrying an older fencing token</title> <line class="sb-wall" x1="335" y1="40" x2="335" y2="250" data-astro-cid-sun5dclq></line> <g class="sb-a" data-astro-cid-sun5dclq> <rect x="40" y="110" width="200" height="90" rx="14" data-astro-cid-sun5dclq></rect> <text class="lbl" x="140" y="138" data-astro-cid-sun5dclq>node-A</text> <text class="sub" x="140" y="158" data-label="roleA" data-astro-cid-sun5dclq>leader · term 1</text> </g> <g class="sb-b" data-astro-cid-sun5dclq> <rect x="400" y="60" width="180" height="80" rx="14" data-astro-cid-sun5dclq></rect> <text class="lbl" x="490" y="88" data-astro-cid-sun5dclq>node-B</text> <text class="sub" x="490" y="108" data-label="roleB" data-astro-cid-sun5dclq>follower</text> </g> <g class="sb-c" data-astro-cid-sun5dclq> <rect x="400" y="160" width="180" height="80" rx="14" data-astro-cid-sun5dclq></rect> <text class="lbl" x="490" y="188" data-astro-cid-sun5dclq>node-C</text> <text class="sub" x="490" y="208" data-label="roleC" data-astro-cid-sun5dclq>follower</text> </g> <g class="sb-store" data-astro-cid-sun5dclq> <rect x="620" y="100" width="150" height="110" rx="14" data-astro-cid-sun5dclq></rect> <text class="lbl" x="695" y="128" data-astro-cid-sun5dclq>storage</text> <text class="mono" x="695" y="152" data-label="store" data-astro-cid-sun5dclq>last token 1</text> <text class="sb-x mono" x="695" y="190" data-astro-cid-sun5dclq>✕ write refused</text> </g> <circle class="pk sb-pa" cx="230" cy="155" r="7" data-astro-cid-sun5dclq></circle> <circle class="pk sb-pb" cx="400" cy="100" r="7" data-astro-cid-sun5dclq></circle> <text class="mono" x="400" y="270" data-astro-cid-sun5dclq>storage accepts the highest fencing token and refuses older ones</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/SplitBrainScene.astro", void 0);

const $$ClockSkewScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "skew" },
      labels: { clockA: "clock reads 10:00:02 \xB7 2 s fast", clockB: "clock reads 10:00:00 \xB7 accurate", store: "empty" },
      title: "Two clocks disagree",
      text: "Both nodes are at the same real moment, but node-A\u2019s clock runs 2 seconds fast. Timestamps taken from wall clocks on different machines cannot be trusted to say which event happened first."
    },
    {
      attrs: { stage: "lww" },
      labels: { clockA: "stamps write at 10:00:03", clockB: "stamps write at 10:00:02", wa: "x = 1 \xB7 stamp 10:00:03", wb: "x = 2 \xB7 stamp 10:00:02", store: "x = 1 kept \xB7 x = 2 lost" },
      title: "Last-write-wins keeps the older value",
      text: "node-A writes x = 1 first, at real time 10:00:01. node-B writes x = 2 a second later. Last-write-wins compares the stamps, and node-A\u2019s fast clock stamps its older write higher, so x = 2 is silently dropped."
    },
    {
      attrs: { stage: "hlc" },
      labels: { clockA: "physical 10:00:03", clockB: "hybrid clock 10:00:03 + counter", wa: "x = 1 \xB7 stamp 10:00:03.0", wb: "x = 2 \xB7 stamp 10:00:03.1", store: "x = 2 kept" },
      title: "A hybrid logical clock orders the writes",
      text: "node-B has already received node-A\u2019s write, so its hybrid logical clock moves past that stamp and adds a counter. Its write now sorts after node-A\u2019s, so the newer value wins without trusting the wall clocks to agree."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated clock skew walkthrough", "data-astro-cid-k3as5hhw": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="cs-title" data-astro-cid-k3as5hhw> <title id="cs-title">Two nodes with disagreeing clocks writing to shared storage, where last-write-wins loses the newer value</title> <g class="cs-a" data-astro-cid-k3as5hhw> <rect x="60" y="40" width="270" height="110" rx="14" data-astro-cid-k3as5hhw></rect> <text class="lbl" x="195" y="68" data-astro-cid-k3as5hhw>node-A</text> <text class="sub" x="195" y="88" data-label="clockA" data-astro-cid-k3as5hhw>clock reads 10:00:02 · 2 s fast</text> <text class="mono cs-wa" x="195" y="122" data-label="wa" data-astro-cid-k3as5hhw>x = 1</text> </g> <g class="cs-b" data-astro-cid-k3as5hhw> <rect x="470" y="40" width="270" height="110" rx="14" data-astro-cid-k3as5hhw></rect> <text class="lbl" x="605" y="68" data-astro-cid-k3as5hhw>node-B</text> <text class="sub" x="605" y="88" data-label="clockB" data-astro-cid-k3as5hhw>clock reads 10:00:00 · accurate</text> <text class="mono cs-wb" x="605" y="122" data-label="wb" data-astro-cid-k3as5hhw>x = 2</text> </g> <g class="cs-store" data-astro-cid-k3as5hhw> <rect x="250" y="190" width="300" height="60" rx="14" data-astro-cid-k3as5hhw></rect> <text class="lbl" x="400" y="214" data-astro-cid-k3as5hhw>shared row</text> <text class="mono" x="400" y="236" data-label="store" data-astro-cid-k3as5hhw>empty</text> </g> <circle class="pk cs-pa" cx="195" cy="150" r="7" data-astro-cid-k3as5hhw></circle> <circle class="pk cs-pb" cx="605" cy="150" r="7" data-astro-cid-k3as5hhw></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/ClockSkewScene.astro", void 0);

const patternScenes = {
  "circuit-breaker": $$CircuitBreakerScene,
  "retry-with-backoff": $$RetryWithBackoffScene,
  "bulkhead": $$BulkheadScene,
  "transactional-outbox": $$TransactionalOutboxScene,
  "saga": $$SagaScene,
  "idempotent-consumer": $$IdempotentConsumerScene,
  "cache-aside": $$CacheAsideScene,
  "rate-limiter": $$RateLimiterScene,
  "dead-letter-queue": $$DeadLetterQueueScene,
  "api-gateway": $$ApiGatewayScene,
  "backend-for-frontend": $$BackendForFrontendScene,
  "database-per-service": $$DatabasePerServiceScene,
  "cqrs": $$CqrsScene,
  "competing-consumers": $$CompetingConsumersScene,
  "load-shedding": $$LoadSheddingScene,
  "canary-release": $$CanaryReleaseScene,
  "sharding": $$ShardingScene,
  "strangler-fig": $$StranglerFigScene,
  "service-discovery": $$ServiceDiscoveryScene,
  "service-mesh-sidecar": $$ServiceMeshSidecarScene,
  "api-composition": $$ApiCompositionScene,
  "event-sourcing": $$EventSourcingScene,
  "read-replicas": $$ReadReplicasScene,
  "claim-check": $$ClaimCheckScene,
  "hedged-requests": $$HedgedRequestsScene,
  "health-checks": $$HealthChecksScene,
  "distributed-tracing": $$DistributedTracingScene,
  "feature-toggles": $$FeatureTogglesScene,
  "leader-election": $$LeaderElectionScene,
  "consistent-hashing": $$ConsistentHashingScene,
  "hot-partition": $$HotPartitionScene,
  "split-brain": $$SplitBrainScene,
  "clock-skew": $$ClockSkewScene
};

const $$Astro = createAstro("https://www.sambasiva.dev");
const $$PatternArticle = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$PatternArticle;
  const { slug } = Astro2.props;
  const pattern = getPatternBySlug(slug);
  if (!pattern) throw new Error(`Unknown system design pattern: ${slug}`);
  const Scene = patternScenes[pattern.slug];
  const formatText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  return renderTemplate`${maybeRenderHead()}<div class="pattern-article" data-astro-cid-al3yobe6> <div class="pattern-block" data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>THE PROBLEM</p> <h2 data-astro-cid-al3yobe6>${pattern.problem.title}</h2> <p data-astro-cid-al3yobe6>${pattern.problem.scenario}</p> <ul data-astro-cid-al3yobe6> ${pattern.problem.points.map((point) => renderTemplate`<li data-astro-cid-al3yobe6>${unescapeHTML(formatText(point))}</li>`)} </ul> </div> <div class="pattern-block" data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>SEE IT IN MOTION</p> ${Scene ? renderTemplate`${renderComponent($$result, "Scene", Scene, { "data-astro-cid-al3yobe6": true })}` : renderTemplate`<p class="muted-small" data-astro-cid-al3yobe6>An animated walkthrough for this pattern is coming soon.</p>`} </div> <div class="pattern-block" data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>THE SOLUTION</p> <h2 data-astro-cid-al3yobe6>How the pattern contains the problem</h2> <p data-astro-cid-al3yobe6>${unescapeHTML(formatText(pattern.solution.intro))}</p> <ul data-astro-cid-al3yobe6> ${pattern.solution.points.map((point) => renderTemplate`<li data-astro-cid-al3yobe6>${unescapeHTML(formatText(point))}</li>`)} </ul> </div> ${pattern.code && renderTemplate`<div class="pattern-block" data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>IMPLEMENTATION</p> ${pattern.implementationIntro?.map((paragraph) => renderTemplate`<p data-astro-cid-al3yobe6>${unescapeHTML(formatText(paragraph))}</p>`)} ${renderComponent($$result, "CodeTabs", $$CodeTabs, { "examples": pattern.code, "data-astro-cid-al3yobe6": true })} </div>`} <div class="pattern-block pattern-two-col" data-astro-cid-al3yobe6> <div data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>TRADE-OFFS</p> <ul data-astro-cid-al3yobe6> ${pattern.tradeoffs.map((item) => renderTemplate`<li data-astro-cid-al3yobe6>${unescapeHTML(formatText(item))}</li>`)} </ul> </div> <div data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>AVOID WHEN</p> <ul data-astro-cid-al3yobe6> ${pattern.avoidWhen.map((item) => renderTemplate`<li data-astro-cid-al3yobe6>${unescapeHTML(formatText(item))}</li>`)} </ul> </div> </div> ${pattern.alternatives && renderTemplate`<div class="pattern-block" data-astro-cid-al3yobe6> <p class="eyebrow" data-astro-cid-al3yobe6>ALTERNATIVES</p> <h2 data-astro-cid-al3yobe6>${pattern.alternatives.title}</h2> <p data-astro-cid-al3yobe6>${unescapeHTML(formatText(pattern.alternatives.intro))}</p> ${pattern.alternatives.options.map((option) => renderTemplate`<div class="alt-option" data-astro-cid-al3yobe6> <h3 data-astro-cid-al3yobe6>${unescapeHTML(formatText(option.title))}</h3> <p data-astro-cid-al3yobe6>${unescapeHTML(formatText(option.body))}</p> <p class="alt-meta" data-astro-cid-al3yobe6><strong data-astro-cid-al3yobe6>Fits when:</strong> <span data-astro-cid-al3yobe6>${unescapeHTML(formatText(option.fitsWhen))}</span></p> <p class="alt-meta" data-astro-cid-al3yobe6><strong data-astro-cid-al3yobe6>Watch out:</strong> <span data-astro-cid-al3yobe6>${unescapeHTML(formatText(option.watchOut))}</span></p> ${option.code && renderTemplate`${renderComponent($$result, "CodeTabs", $$CodeTabs, { "examples": option.code, "data-astro-cid-al3yobe6": true })}`} </div>`)} ${pattern.alternatives.choose && renderTemplate`${renderComponent($$result, "Fragment", Fragment, { "data-astro-cid-al3yobe6": true }, { "default": ($$result2) => renderTemplate` <p class="eyebrow" data-astro-cid-al3yobe6>WHICH ONE TO CHOOSE</p> <ul data-astro-cid-al3yobe6> ${pattern.alternatives.choose.map((item) => renderTemplate`<li data-astro-cid-al3yobe6>${unescapeHTML(formatText(item))}</li>`)} </ul> ` })}`} ${pattern.alternatives.reading && renderTemplate`${renderComponent($$result, "Fragment", Fragment, { "data-astro-cid-al3yobe6": true }, { "default": ($$result2) => renderTemplate` <p class="eyebrow" data-astro-cid-al3yobe6>FURTHER READING</p> <ul data-astro-cid-al3yobe6> ${pattern.alternatives.reading.map((link) => renderTemplate`<li data-astro-cid-al3yobe6><a${addAttribute(link.href, "href")} data-astro-cid-al3yobe6>${link.label}</a></li>`)} </ul> ` })}`} </div>`} </div> `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PatternArticle.astro", void 0);

export { $$PatternArticle as $ };
