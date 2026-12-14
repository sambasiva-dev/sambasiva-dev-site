import type { PatternCode } from '../system-design-patterns';

export const groupECode: Record<string, PatternCode[]> = {
  'claim-check': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'hedged-requests': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'health-checks': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component("database")
public class DatabaseReadinessIndicator implements ReactiveHealthIndicator {

    private final DatabaseClient db;

    public DatabaseReadinessIndicator(DatabaseClient db) {
        this.db = db;
    }

    @Override
    public Mono<Health> health() {
        // A bounded probe: a slow database is reported as down instead of hanging the endpoint.
        return db.sql("SELECT 1")
                .fetch()
                .one()
                .then(Mono.just(Health.up().build()))
                .timeout(Duration.ofMillis(500))
                .onErrorResume(ex -> Mono.just(Health.down().withException(ex).build()));
    }
}

// application.yml: include the indicator in readiness only, never in liveness.
// management.endpoint.health.group.readiness.include: readinessState,database`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `public sealed class WarmCacheHealthCheck(ProductCache cache) : IHealthCheck
{
    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context, CancellationToken ct = default)
    {
        return Task.FromResult(cache.IsWarm
            ? HealthCheckResult.Healthy("cache warm")
            : HealthCheckResult.Unhealthy("cache warming"));
    }
}

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHealthChecks()
    .AddCheck<WarmCacheHealthCheck>("warm-cache", tags: new[] { "ready" }, timeout: TimeSpan.FromSeconds(2));

var app = builder.Build();

// Liveness: no checks run, so a response at all means the process is alive.
app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });

// Readiness: only checks tagged "ready" decide whether traffic is routed here.
app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';
import { Pool } from 'pg';

const app = Fastify();
const pool = new Pool();
let cacheWarm = false;
let draining = false;

// Fails the check if the work takes longer than the limit.
async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('health check timed out')), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

// Liveness: no dependencies, so a database outage never restarts the process.
app.get('/health/live', async () => ({ status: 'alive' }));

// Readiness: fails during warm-up and shutdown, so traffic moves to other instances.
app.get('/health/ready', async (_req, reply) => {
  try {
    await withTimeout(pool.query('SELECT 1'), 500);
    if (!cacheWarm || draining) throw new Error('not accepting traffic');
    return { status: 'ready' };
  } catch (err) {
    return reply.code(503).send({ status: 'not ready', reason: (err as Error).message });
  }
});

process.on('SIGTERM', () => { draining = true; });
void app.listen({ port: 8080, host: '0.0.0.0' });`
    }
  ],
  'distributed-tracing': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component
public class TraceContextFilter implements WebFilter {

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        // Reuse the caller's trace ID, or start a new trace at the edge.
        String incoming = exchange.getRequest().getHeaders().getFirst("traceparent");
        String traceparent = incoming != null ? incoming : newTraceparent();
        return chain.filter(exchange).contextWrite(Context.of("traceparent", traceparent));
    }

    private static String newTraceparent() {
        String id = UUID.randomUUID().toString().replace("-", "");
        return "00-" + id + "-" + id.substring(0, 16) + "-01";
    }
}

@Configuration
public class PaymentsClientConfig {

    @Bean
    WebClient paymentsClient(WebClient.Builder builder) {
        // Copies the trace context from the reactive subscriber into every outgoing call.
        return builder.baseUrl("http://payments:8080")
                .filter((request, next) -> Mono.deferContextual(ctx -> next.exchange(
                        ClientRequest.from(request)
                                .header("traceparent", ctx.getOrDefault("traceparent", ""))
                                .build())))
                .build();
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `// Program.cs: ASP.NET Core and HttpClient spans, exported over OTLP.
builder.Services.AddOpenTelemetry()
    .WithTracing(tracing => tracing
        .AddSource("Checkout.Payments")
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddOtlpExporter());

// PaymentClient.cs: a named span around the outgoing call.
public sealed class PaymentClient(IHttpClientFactory factory)
{
    private static readonly ActivitySource Source = new("Checkout.Payments");

    public async Task<PaymentResponse?> ChargeAsync(PaymentRequest request, CancellationToken ct)
    {
        // The HttpClient instrumentation adds the traceparent header to this request.
        using var span = Source.StartActivity("charge-payment", ActivityKind.Client);
        span?.SetTag("payment.amount", request.Amount);

        var client = factory.CreateClient("payments");
        using var response = await client.PostAsJsonAsync("/payments", request, ct);
        span?.SetTag("http.response.status_code", (int)response.StatusCode);

        return await response.Content.ReadFromJsonAsync<PaymentResponse>(ct);
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `// Load the OpenTelemetry SDK with auto-instrumentation before the app code, so fetch
// calls get a traceparent header and incoming requests join the caller's trace.
import { trace, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('checkout-service');

export async function chargePayment(request: PaymentRequest): Promise<PaymentResponse> {
  return tracer.startActiveSpan('charge-payment', async (span) => {
    try {
      span.setAttribute('payment.amount', request.amount);
      const res = await fetch('http://payments:8080/payments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(request)
      });
      span.setAttribute('http.response.status_code', res.status);
      if (!res.ok) throw new Error('payment failed: ' + res.status);
      return (await res.json()) as PaymentResponse;
    } catch (err) {
      span.recordException(err as Error);
      span.setStatus({ code: SpanStatusCode.ERROR });
      throw err;
    } finally {
      span.end();
    }
  });
}

// Put the trace ID in logs so they can be searched alongside the trace.
export function traceId(): string | undefined {
  return trace.getActiveSpan()?.spanContext().traceId;
}`
    }
  ],
  'feature-toggles': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'leader-election': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Configuration
@EnableScheduling
public class LeaderConfig {

    @Bean
    LockRegistry lockRegistry(DataSource dataSource) {
        return new JdbcLockRegistry(new DefaultLockRepository(dataSource));
    }

    // Competes for the lock. Spring publishes OnGrantedEvent and OnRevokedEvent as leadership changes.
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

    @Scheduled(cron = "0 0 2 * * *")
    public void run() {
        // Followers skip the run. A crashed leader's lock is released so another node takes over.
        if (leader.get()) {
            invoices.runNightly();
        }
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Component
public class ReactiveLeaderElector {

    private static final String KEY = "leader:billing-nightly";
    private static final Duration LEASE = Duration.ofSeconds(15);
    private static final Duration RENEW_EVERY = Duration.ofSeconds(5);

    private final ReactiveStringRedisTemplate redis;
    private final String instanceId = UUID.randomUUID().toString();
    private final AtomicBoolean leader = new AtomicBoolean(false);

    public ReactiveLeaderElector(ReactiveStringRedisTemplate redis) {
        this.redis = redis;
    }

    // Acquire the lease if it is free, or renew it if this instance already holds it.
    public Mono<Boolean> heartbeat() {
        return redis.opsForValue().setIfAbsent(KEY, instanceId, LEASE)
                .flatMap(acquired -> Boolean.TRUE.equals(acquired)
                        ? Mono.just(true)
                        : redis.opsForValue().get(KEY)
                                .filter(instanceId::equals)
                                .flatMap(owner -> redis.expire(KEY, LEASE)));
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        Flux.interval(RENEW_EVERY)
                .concatMap(tick -> heartbeat().defaultIfEmpty(false).onErrorReturn(false))
                .subscribe(leader::set);   // a Redis error steps this instance down
    }

    public boolean isLeader() {
        return leader.get();
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `public sealed class LeaderElectionService(IConnectionMultiplexer redis, ILogger<LeaderElectionService> log)
    : BackgroundService
{
    private const string Key = "leader:billing-nightly";
    private const string RenewScript =
        "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end";
    private static readonly TimeSpan Lease = TimeSpan.FromSeconds(15);
    private readonly string _id = Environment.MachineName + ":" + Guid.NewGuid();
    private volatile bool _isLeader;

    public bool IsLeader => _isLeader;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var db = redis.GetDatabase();
        using var timer = new PeriodicTimer(Lease / 3);

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                // Take the lease if it is free. Otherwise renew it only when this instance holds it.
                _isLeader = await db.StringSetAsync(Key, _id, Lease, When.NotExists)
                    || (long)await db.ScriptEvaluateAsync(RenewScript,
                        new RedisKey[] { Key },
                        new RedisValue[] { _id, (long)Lease.TotalMilliseconds }) == 1;
            }
            catch (RedisException ex)
            {
                _isLeader = false;   // step down when the store is unreachable
                log.LogWarning(ex, "Leader lease check failed");
            }
        }
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';

const KEY = 'leader:billing-nightly';
const LEASE_MS = 15000;
const instanceId = randomUUID();
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
const RENEW = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end";

let leader = false;

async function electOnce(): Promise<void> {
  try {
    // SET with NX succeeds only when no leader holds the key. PX makes the lease expire.
    const acquired = await redis.set(KEY, instanceId, 'PX', LEASE_MS, 'NX');
    if (acquired === 'OK') {
      leader = true;
      return;
    }
    // Renew only if this instance is still the owner.
    leader = (await redis.eval(RENEW, 1, KEY, instanceId, LEASE_MS)) === 1;
  } catch {
    leader = false; // an unreachable store means no leadership
  }
}

// Renew several times per lease, so one missed tick does not lose leadership.
void electOnce();
setInterval(() => void electOnce(), LEASE_MS / 3);

export async function runNightlyIfLeader(): Promise<void> {
  if (!leader) return;
  await generateInvoices();
}`
    }
  ]
};
