import type { PatternCode } from '../system-design-patterns';

export const groupDCode: Record<string, PatternCode[]> = {
  'service-discovery': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'service-mesh-sidecar': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'api-composition': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'event-sourcing': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'read-replicas': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  ],
  'consistent-hashing': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@ConfigurationProperties(prefix = "cache.ring")
public record RingProperties(List<String> nodes, int virtualNodes) {}

@Component
public class CacheRouter {

    private final NavigableMap<Integer, String> ring = new TreeMap<>();

    public CacheRouter(RingProperties props) {
        for (String node : props.nodes()) {
            for (int i = 0; i < props.virtualNodes(); i++) {
                ring.put(hash(node + "#" + i), node);
            }
        }
    }

    // The first node clockwise from the key owns it. Wrap to the start past the end.
    public String nodeFor(String key) {
        Map.Entry<Integer, String> entry = ring.ceilingEntry(hash(key));
        return (entry != null ? entry : ring.firstEntry()).getValue();
    }

    private static int hash(String value) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(value.getBytes(StandardCharsets.UTF_8));
            return ((d[0] & 0xFF) << 24) | ((d[1] & 0xFF) << 16) | ((d[2] & 0xFF) << 8) | (d[3] & 0xFF);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component
public class ReactiveCacheRouter {

    private final NavigableMap<Integer, String> ring = new TreeMap<>();
    private final Map<String, ReactiveStringRedisTemplate> nodes; // bean names are node names

    public ReactiveCacheRouter(Map<String, ReactiveStringRedisTemplate> nodes) {
        this.nodes = nodes;
        for (String node : nodes.keySet()) {
            for (int i = 0; i < 150; i++) {
                ring.put(hash(node + "#" + i), node);
            }
        }
    }

    // Read from the owning node. A slow or failed node falls back to the database.
    public Mono<String> get(String key, Function<String, Mono<String>> loadFromDb) {
        return nodes.get(nodeFor(key)).opsForValue().get(key)
                .timeout(Duration.ofMillis(50))
                .onErrorResume(ex -> Mono.empty())
                .switchIfEmpty(Mono.defer(() -> loadFromDb.apply(key)));
    }

    private String nodeFor(String key) {
        Map.Entry<Integer, String> entry = ring.ceilingEntry(hash(key));
        return (entry != null ? entry : ring.firstEntry()).getValue();
    }

    private static int hash(String value) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(value.getBytes(StandardCharsets.UTF_8));
            return ((d[0] & 0xFF) << 24) | ((d[1] & 0xFF) << 16) | ((d[2] & 0xFF) << 8) | (d[3] & 0xFF);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using System.Text;
using StackExchange.Redis;

public sealed class ConsistentHashRing
{
    private readonly List<uint> _points = new();
    private readonly Dictionary<uint, string> _owner = new();

    public ConsistentHashRing(IEnumerable<string> nodes, int virtualNodes = 150)
    {
        foreach (var node in nodes)
            for (var i = 0; i < virtualNodes; i++)
            {
                var point = Hash(node + "#" + i);
                _owner[point] = node;
                _points.Add(point);
            }
        _points.Sort();
    }

    // The first point clockwise from the key's hash owns the key.
    public string NodeFor(string key)
    {
        var index = _points.BinarySearch(Hash(key));
        if (index < 0) index = ~index;          // insertion point: next point clockwise
        if (index == _points.Count) index = 0;  // wrap around the ring
        return _owner[_points[index]];
    }

    public Task<RedisValue> GetAsync(string key, IReadOnlyDictionary<string, IDatabase> nodes) =>
        nodes[NodeFor(key)].StringGetAsync(key);

    private static uint Hash(string value)
    {
        var bytes = System.Security.Cryptography.MD5.HashData(Encoding.UTF8.GetBytes(value));
        return BitConverter.ToUInt32(bytes, 0);
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import { createHash } from 'node:crypto';
import Redis from 'ioredis';

function hash(value: string): number {
  return createHash('md5').update(value).digest().readUInt32BE(0);
}

export class HashRing {
  private points: number[] = [];
  private owner = new Map<number, string>();

  constructor(nodes: string[], virtualNodes = 150) {
    for (const node of nodes) {
      for (let i = 0; i < virtualNodes; i++) {
        const point = hash(node + '#' + i);
        this.owner.set(point, node);
        this.points.push(point);
      }
    }
    this.points.sort((a, b) => a - b);
  }

  // The first point clockwise from the key's hash owns the key. Wrap past the end.
  nodeFor(key: string): string {
    const h = hash(key);
    let lo = 0, hi = this.points.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (this.points[mid] < h) lo = mid + 1; else hi = mid;
    }
    return this.owner.get(this.points[lo === this.points.length ? 0 : lo])!;
  }
}

const addresses = ['cache-a:6379', 'cache-b:6379', 'cache-c:6379'];
const ring = new HashRing(addresses);
const clients = new Map<string, Redis>();
for (const addr of addresses) {
  clients.set(addr, new Redis('redis://' + addr));
}

// Only the keys on a changed arc move when a node is added or removed.
export function getCached(key: string): Promise<string | null> {
  return clients.get(ring.nodeFor(key))!.get(key);
}`
    }
  ]
};
