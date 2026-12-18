import type { PatternCode } from '../system-design-patterns';

// Every tab is the same small shop service with the same contract:
//   GET  /reports/sales  slow report query, in a compartment of 5 concurrent calls, no waiting
//   POST /checkout       payment call, in its own compartment of 20 concurrent calls
// A full report compartment answers 503 with Retry-After. Checkout never shares those permits.

export const bulkheadCode: PatternCode[] = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-web`, `spring-boot-starter-jdbc`, `spring-boot-starter-aop` and `io.github.resilience4j:resilience4j-spring-boot3`. The AOP starter is what makes `@Bulkhead` work.',
      'In production, give the report repository its own `DataSource`, so the report pool is isolated at the database as well as in the service.'
    ],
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
        name: 'src/main/java/com/example/shop/SalesReportRepository.java',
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
        name: 'src/main/java/com/example/shop/ReportService.java',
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
        name: 'src/main/java/com/example/shop/PaymentClient.java',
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
        name: 'src/main/java/com/example/shop/ShopController.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
    label: 'Spring WebFlux (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-webflux`, `spring-boot-starter-data-r2dbc`, `r2dbc-postgresql` and `io.github.resilience4j:resilience4j-reactor`.',
      'The bulkheads are created in code with `BulkheadRegistry`, so there is no Resilience4j YAML. `BulkheadOperator` applies a compartment to any `Mono` or `Flux`.'
    ],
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
        name: 'src/main/java/com/example/shop/ShopConfig.java',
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
        name: 'src/main/java/com/example/shop/SalesReportRepository.java',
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
        name: 'src/main/java/com/example/shop/ReportService.java',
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
        name: 'src/main/java/com/example/shop/PaymentClient.java',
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
        name: 'src/main/java/com/example/shop/ShopController.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
        code: `spring:
  r2dbc:
    url: r2dbc:postgresql://reporting-replica:5432/shop
    username: shop
    password: \${DB_PASSWORD}`
      }
    ]
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    notes: [
      'Needs NuGet packages `Npgsql`, `Polly.Core` and `Polly.RateLimiting` (Polly v8). Target .NET 8 or later.',
      'The pipelines and the payment client are singletons on purpose. A bulkhead that is created per request limits nothing.'
    ],
    files: [
      {
        name: 'src/Program.cs',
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
        name: 'src/Shop/SalesReportRepository.cs',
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
        name: 'src/Shop/ReportService.cs',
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
        name: 'src/Shop/PaymentClient.cs',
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
        name: 'appsettings.json',
        lang: 'json',
        code: `{
  "ConnectionStrings": {
    "ReportingReplica": "Host=reporting-replica;Database=shop;Username=shop;Password=from-secret-store"
  }
}`
      }
    ]
  },
  {
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    notes: [
      'Needs Node 20 or later, `express` 5, `pg` and their type packages. Set `REPORTING_DATABASE_URL` and `PAYMENTS_URL`.',
      'Node runs one thread, so the counter needs no lock. The limit caps in-flight async work, which is what holds database connections and sockets.'
    ],
    files: [
      {
        name: 'src/bulkhead.ts',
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
        name: 'src/reports.ts',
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
        name: 'src/payments.ts',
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
        name: 'src/server.ts',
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
