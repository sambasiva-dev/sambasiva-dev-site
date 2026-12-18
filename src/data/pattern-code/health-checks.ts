import type { PatternCode } from '../system-design-patterns';

// Each tab is a complete service with the same contract:
//   /health/live   process is alive (no dependencies)
//   /health/ready  ready for traffic (database reachable, cache warm, not shutting down)
// Every stack loads its cache after the server is listening, so liveness passes while readiness waits.

export const healthChecksCode: PatternCode[] = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    files: [
      {
        name: 'src/main/java/com/example/shop/ShopApplication.java',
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
        name: 'src/main/java/com/example/shop/ProductCache.java',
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
        name: 'src/main/java/com/example/shop/WarmCacheHealthIndicator.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
      'Spring marks readiness as REFUSING_TRAFFIC when shutdown starts, so the pod leaves rotation before it stops. Check it with `curl localhost:8080/actuator/health/readiness`.',
      'The `db` contributor is Spring Boot\'s built-in DataSource check. Only the readiness group includes it, so a database outage removes the pod from rotation and does not restart it.'
    ]
  },
  {
    label: 'Spring WebFlux (Java)',
    language: 'java',
    files: [
      {
        name: 'src/main/java/com/example/shop/ShopApplication.java',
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
        name: 'src/main/java/com/example/shop/ProductCache.java',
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
        name: 'src/main/java/com/example/shop/DatabaseReadinessIndicator.java',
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
        name: 'src/main/java/com/example/shop/WarmCacheHealthIndicator.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
      'The same probes work under WebFlux. The handlers are reactive, so a slow check never blocks a request thread.',
      'Only the readiness group includes `database` and `warmCache`. Liveness checks only the process.'
    ]
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    files: [
      {
        name: 'Program.cs',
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
        name: 'ProductCache.cs',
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
        name: 'CacheWarmUpService.cs',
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
        name: 'DatabaseHealthCheck.cs',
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
        name: 'TrafficReadinessCheck.cs',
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
        name: 'appsettings.json',
        lang: 'json',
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
      'Packages: `Npgsql.DependencyInjection` for `AddNpgsqlDataSource`. Set the database password through the environment (`ConnectionStrings__Shop`), not in `appsettings.json`.',
      'Check it with `curl -i localhost:8080/health/ready`. A 503 means at least one ready check failed. Add a custom `ResponseWriter` if you want the reasons in the body.'
    ]
  },
  {
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    files: [
      {
        name: 'src/db.ts',
        code: `import { Pool } from 'pg';

// connectionTimeoutMillis bounds the readiness database check: no connection in 1 s means not ready.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 1000
});`
      },
      {
        name: 'src/cache.ts',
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
        name: 'src/health.ts',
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
        name: 'src/server.ts',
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
      'Packages: `npm install fastify pg`, plus `typescript` and `@types/pg` for the build. Set `DATABASE_URL` in the environment.',
      'Warm-up that fails leaves the instance out of rotation. Add retry with backoff in `warmUp` if a restart is not the right response.'
    ]
  }
];
