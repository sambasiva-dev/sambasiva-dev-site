import type { PatternCode } from '../system-design-patterns';

// Each tab is a checkout service that calls a payments service. The same four things happen in every stack:
//   1. The inbound request joins the caller's trace (traceparent header), or starts a new one at the edge.
//   2. The service records its own span around local work.
//   3. The outgoing call carries traceparent, so the payments service joins the same trace.
//   4. Every log line carries the trace ID, so logs and traces can be searched together.

export const distributedTracingCode: PatternCode[] = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    files: [
      {
        name: 'src/main/java/com/example/checkout/CheckoutApplication.java',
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
        name: 'src/main/java/com/example/checkout/CheckoutRequest.java',
        code: `package com.example.checkout;

import java.math.BigDecimal;
import java.util.List;

public record CheckoutRequest(String customerId, List<Item> items) {

    public record Item(String sku, int quantity, BigDecimal unitPrice) {}
}`
      },
      {
        name: 'src/main/java/com/example/checkout/CheckoutController.java',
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
        name: 'src/main/java/com/example/checkout/PaymentClient.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
      'Dependencies: `spring-boot-starter-web`, `spring-boot-starter-actuator`, `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp`.',
      'Test the join with `curl -X POST localhost:8080/checkout -H "traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" -H "content-type: application/json" -d \'{"customerId":"c1","items":[]}\'`. The logs and the backend should show the trace ID from the header.'
    ]
  },
  {
    label: 'Spring WebFlux (Java)',
    language: 'java',
    files: [
      {
        name: 'src/main/java/com/example/checkout/CheckoutApplication.java',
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
        name: 'src/main/java/com/example/checkout/CheckoutRequest.java',
        code: `package com.example.checkout;

import java.math.BigDecimal;
import java.util.List;

public record CheckoutRequest(String customerId, List<Item> items) {

    public record Item(String sku, int quantity, BigDecimal unitPrice) {}
}`
      },
      {
        name: 'src/main/java/com/example/checkout/CheckoutController.java',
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
        name: 'src/main/java/com/example/checkout/PaymentClient.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
      'Without `spring.reactor.context-propagation: auto`, the MDC is empty on most log lines, because reactive code switches threads. Context propagation keeps the trace ID on each log line.',
      'Dependencies: `spring-boot-starter-webflux`, `spring-boot-starter-actuator`, `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp`.'
    ]
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    files: [
      {
        name: 'Program.cs',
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
        name: 'CheckoutTracing.cs',
        code: `using System.Diagnostics;

public static class CheckoutTracing
{
    public const string SourceName = "Checkout";

    // Spans created from this source are exported with the rest of the request trace.
    public static readonly ActivitySource Source = new(SourceName);
}`
      },
      {
        name: 'CheckoutRequest.cs',
        code: `public sealed record CheckoutRequest(string CustomerId, List<CartItem> Items);

public sealed record CartItem(string Sku, int Quantity, decimal UnitPrice);`
      },
      {
        name: 'PaymentClient.cs',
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
        name: 'appsettings.json',
        lang: 'json',
        code: `{
  "Tracing": { "SamplingRatio": 0.1 },
  "Logging": {
    "LogLevel": { "Default": "Information" }
  }
}`
      }
    ],
    notes: [
      'Packages: `OpenTelemetry.Extensions.Hosting`, `OpenTelemetry.Instrumentation.AspNetCore`, `OpenTelemetry.Instrumentation.Http` and `OpenTelemetry.Exporter.OpenTelemetryProtocol`.',
      'Set `OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318` in the environment. The `ActivitySource` name must match the name passed to `AddSource`, or the spans are dropped.'
    ]
  },
  {
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    files: [
      {
        name: 'src/tracing.ts',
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
        name: 'src/server.ts',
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
        name: 'src/payments.ts',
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
      'Packages: `@opentelemetry/api`, `@opentelemetry/sdk-node`, `@opentelemetry/sdk-trace-base`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/exporter-trace-otlp-http`, `fastify` and `typescript`.',
      'Set `OTEL_SERVICE_NAME=checkout` and `OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318`. With CommonJS output, load the tracing file first with `node -r ./dist/tracing.js ./dist/server.js`.'
    ]
  }
];
