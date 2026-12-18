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
      notes: [
        '**How the leader is picked:** every instance runs a `LockRegistryLeaderInitiator` that keeps trying to take the lock for this role. The database grants the lock to one instance, and Spring publishes `OnGrantedEvent` on that instance only. The others stay followers and keep retrying in the background.',
        '**Who runs the job:** the scheduled method runs on every node at 02:00, but it returns at once unless this node holds the leader flag.',
        '**Failover:** if the leader crashes, its lock is released and another instance is granted leadership. A leader that loses the lock while still running gets `OnRevokedEvent`. The timing depends on the lock repository settings.',
        '**Not guaranteed:** a leader paused for longer than the lock allows can still act after another node has taken over. Use a fencing token on the writes if that can happen.'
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
      label: 'Spring WebFlux (Java)',
      language: 'java',
      notes: [
        '**How the leader is picked:** every instance runs `tryLead()` every 5 seconds. Each call sends `SET leader:billing-nightly <own UUID> NX PX 15000`. Redis accepts only one, so the first instance to succeed is the leader.',
        '**Followers:** when `SET NX` fails, the instance runs the Lua renew script. The script extends the key only if the stored value is its own ID, so followers stay followers.',
        '**The leader keeps the role:** it renews every 5 seconds, which keeps the 15-second lease alive. The role is not handed back when the old leader returns.',
        '**Failover:** if the leader stops renewing, the key expires after 15 seconds and the next successful `SET NX` wins. The winner is whichever instance reaches Redis first, not the one that has waited longest.',
        '**Errors step the node down:** a Redis error sets the flag to false, so a node that cannot reach Redis does not run the job.',
        '**Not guaranteed:** a paused leader can keep its flag until its next renewal, and Redis is a single point of failure for this election.'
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
      label: '.NET (C#)',
      language: 'csharp',
      notes: [
        '**How the leader is picked:** each instance runs `ExecuteAsync` and, every 5 seconds, runs one `INSERT ... ON CONFLICT` statement against the `leader_lease` table. It takes the lease if no unexpired owner exists, or renews it if this instance owns it. A row that comes back with its own ID means `IsLeader` is true.',
        '**Followers:** each instance has its own ID (machine name plus a GUID). While another unexpired owner holds the lease, the statement returns no row, so `IsLeader` stays false.',
        '**The leader keeps the role:** it renews every 5 seconds. If it stops, `expires_at` passes and the next instance to run the statement takes over. Expiry is checked against the database clock (`now()`), not each machine clock.',
        '**Who runs the job:** `NightlyInvoiceJob` checks `IsLeader` every minute and runs the job once a day, in the 02:00 hour, on whichever instance is leader at that time.',
        '**Errors step the node down:** an `NpgsqlException` sets `IsLeader` to false.',
        '**Not guaranteed:** a paused leader can keep `IsLeader` true until its next renewal. Fence the writes if that matters.'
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      notes: [
        '**How the leader is picked:** each process has a random `instanceId`. `electOnce()` runs at startup and then every 5 seconds. One atomic `INSERT ... ON CONFLICT` statement either takes the lease (free or expired) or renews it (owned by this process). The row it returns tells the process whether it is leader.',
        '**Followers:** the other processes run the same statement, find the lease held by an unexpired owner, get no row back, and set `leader` to false.',
        '**The leader keeps the role:** it renews every 5 seconds. If it dies, `expires_at` passes and the next process to run the statement takes over. Expiry is checked against the database clock (`now()`), so process clocks do not matter.',
        '**Who runs the job:** the 02:00 cron callback runs `generateInvoices()` only when `leader` is true on that process.',
        '**Errors step the node down:** a database error sets `leader` to false.',
        '**Not guaranteed:** a paused leader can keep `leader = true` until its next renewal. Fence the writes if duplicates matter.'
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
