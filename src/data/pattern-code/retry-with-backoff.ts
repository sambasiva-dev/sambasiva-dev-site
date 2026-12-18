import type { PatternCode } from '../system-design-patterns';

// Every tab is the same checkout service with the same contract:
//   POST /checkout  reserves stock by calling the inventory service
// Retried: timeouts, connection failures, 5xx and 429. Up to 4 attempts in total, waiting about 500 ms, 1 s, then 2 s, with jitter.
// Not retried: other 4xx errors. They are returned as "rejected" at once.
// When retries run out, the reservation is "deferred" for a later job instead of failing the order.

export const retryWithBackoffCode: PatternCode[] = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-web`, `spring-boot-starter-aop` and `io.github.resilience4j:resilience4j-spring-boot3`. The AOP starter is what makes `@Retry` work.',
      'Resilience4j retries only the exceptions listed under `retryExceptions`. Other exceptions go straight to the fallback.'
    ],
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
        name: 'src/main/java/com/example/checkout/InventoryClient.java',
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
        name: 'src/main/java/com/example/checkout/CheckoutController.java',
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
        name: 'src/main/resources/application.yml',
        lang: 'yaml',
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
    label: 'Spring WebFlux (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-webflux` and `io.github.resilience4j:resilience4j-reactor`. Reactor has its own retry operator, so no Resilience4j retry starter is needed here.',
      'The retry is attached to the `Mono`, so each attempt re-sends the request. The request body is a plain object, so it can be sent again safely.'
    ],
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
        name: 'src/main/java/com/example/checkout/InventoryClient.java',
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
        name: 'src/main/java/com/example/checkout/CheckoutController.java',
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
    label: '.NET (C#)',
    language: 'csharp',
    notes: [
      'Needs the NuGet package `Polly.Core` (Polly v8). The retry wraps `HttpClient` directly. Target .NET 8 or later.',
      'The pipeline is a singleton with the client, so every request shares the same retry policy and nothing is re-created per call.'
    ],
    files: [
      {
        name: 'src/Program.cs',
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
        name: 'src/Checkout/InventoryClient.cs',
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
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    notes: [
      'Needs Node 20 or later, `express` 5 and their type packages. Set `INVENTORY_URL` to override the default address.',
      'The retry helper is generic, so it can wrap any async call. Only the inventory call decides which errors are worth retrying.'
    ],
    files: [
      {
        name: 'src/retry.ts',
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
        name: 'src/inventory.ts',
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
        name: 'src/server.ts',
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
