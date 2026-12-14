import type { PatternCode } from '../system-design-patterns';

export const groupBCode: Record<string, PatternCode[]> = {
  'cache-aside': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      notes: ['**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`.']
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
      notes: ['**Do not commit:** `.env` holds local connection strings. Keep it out of source control.']
    }
  ],
  'rate-limiter': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'dead-letter-queue': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Component
public class PaymentEventsListener {

    private static final Logger log = LoggerFactory.getLogger(PaymentEventsListener.class);
    private final BillingService billing;

    public PaymentEventsListener(BillingService billing) {
        this.billing = billing;
    }

    // Retries with backoff, then Spring Kafka publishes the record to "payment-events-dlt".
    @RetryableTopic(attempts = "4", dltTopicSuffix = "-dlt")
    @KafkaListener(topics = "payment-events", groupId = "billing")
    public void handle(PaymentEvent event) {
        billing.apply(event);  // idempotent: a replayed message may arrive again
    }

    @DltHandler
    public void parkForReview(PaymentEvent event,
                              @Header(KafkaHeaders.EXCEPTION_MESSAGE) String reason) {
        log.error("Dead-lettered payment event {}: {}", event.id(), reason);
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Service
public class PaymentEventConsumer {

    private static final String DLT = "payment-events-dlt";
    private final KafkaReceiver<String, PaymentEvent> receiver;
    private final KafkaSender<String, PaymentEvent> sender;
    private final BillingService billing;

    public PaymentEventConsumer(KafkaReceiver<String, PaymentEvent> receiver,
                                KafkaSender<String, PaymentEvent> sender,
                                BillingService billing) {
        this.receiver = receiver;
        this.sender = sender;
        this.billing = billing;
    }

    @PostConstruct
    void start() {
        receiver.receive()
                .concatMap(record -> billing.apply(record.value())  // Mono<Void>
                        .retryWhen(Retry.backoff(3, Duration.ofSeconds(1)))
                        .onErrorResume(ex -> park(record, ex))
                        // Acknowledge after success or after parking, so the partition moves on.
                        .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge())))
                .subscribe();
    }

    private Mono<Void> park(ReceiverRecord<String, PaymentEvent> record, Throwable ex) {
        ProducerRecord<String, PaymentEvent> dlt =
                new ProducerRecord<>(DLT, record.key(), record.value());
        dlt.headers().add("x-error", String.valueOf(ex.getMessage()).getBytes(StandardCharsets.UTF_8));
        return sender.send(Mono.just(SenderRecord.create(dlt, record.key()))).then();
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `public class PaymentEventWorker(IConsumer<string, string> consumer,
                                IProducer<string, string> dlt,
                                BillingService billing) : BackgroundService
{
    private const int MaxAttempts = 3;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        consumer.Subscribe("payment-events");  // EnableAutoCommit = false
        while (!stoppingToken.IsCancellationRequested)
        {
            ConsumeResult<string, string> record = consumer.Consume(stoppingToken);
            Exception? failure = null;

            for (int attempt = 1; attempt <= MaxAttempts; attempt++)
            {
                try
                {
                    PaymentEvent evt = JsonSerializer.Deserialize<PaymentEvent>(record.Message.Value)!;
                    await billing.ApplyAsync(evt);
                    failure = null;
                    break;
                }
                catch (Exception ex)
                {
                    failure = ex;
                    await Task.Delay(TimeSpan.FromSeconds(attempt), stoppingToken);
                }
            }

            if (failure is not null)
            {
                // Park the record with the error, so engineers can inspect and replay it.
                var parked = new Message<string, string> { Key = record.Message.Key, Value = record.Message.Value };
                parked.Headers = new Headers { { "x-error", Encoding.UTF8.GetBytes(failure.Message) } };
                await dlt.ProduceAsync("payment-events-dlt", parked, stoppingToken);
            }

            consumer.Commit(record);  // move on, whether the record succeeded or was parked
        }
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import { Kafka } from 'kafkajs';

const kafka = new Kafka({ clientId: 'billing', brokers: ['localhost:9092'] });
const consumer = kafka.consumer({ groupId: 'billing' });
const producer = kafka.producer();
const MAX_ATTEMPTS = 3;

export async function start(): Promise<void> {
  await Promise.all([consumer.connect(), producer.connect()]);
  await consumer.subscribe({ topic: 'payment-events' });

  await consumer.run({
    eachMessage: async ({ message }) => {
      let lastError: unknown = null;
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
          const event = JSON.parse(message.value!.toString());
          await applyPayment(event);
          return;  // success: returning lets KafkaJS commit the offset
        } catch (err) {
          lastError = err;
          await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
        }
      }

      // Park the record with the error. Returning then commits the offset.
      await producer.send({
        topic: 'payment-events-dlt',
        messages: [{ key: message.key, value: message.value, headers: { 'x-error': String(lastError) } }]
      });
    }
  });
}`
    }
  ],
  'database-per-service': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
