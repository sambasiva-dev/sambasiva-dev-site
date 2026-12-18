import type { PatternCode } from '../system-design-patterns';

// Every tab is the same shop service with the same contract:
//   GET  /browse/**  low priority, shed first (simulated 200 ms of work)
//   POST /checkout   critical, keeps reserved capacity (simulated 200 ms of work)
// Capacity is 200 requests in flight. Non-critical requests stop at 150, so 50 permits stay free for checkout.
// Requests over the limit get 503 with Retry-After at once, before any handler, database or upstream call runs.
// The permit is returned when the response finishes, even if the request failed or the client disconnected.

export const loadSheddingCode: PatternCode[] = [
  {
    label: 'Spring Boot (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-web`. The filter runs before the controller, so refused requests never reach it.',
      'Capacity and reserve come from `application.yml`. Change them after measuring real throughput.'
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
        name: 'src/main/java/com/example/shop/LoadShedder.java',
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
        name: 'src/main/java/com/example/shop/LoadSheddingFilter.java',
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
        name: 'src/main/java/com/example/shop/ShopController.java',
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
        name: 'src/main/resources/application.yml',
        code: `shed:
  capacity: 200                # max requests in flight
  reserved-for-critical: 50    # permits only /checkout may use`
      }
    ]
  },
  {
    label: 'Spring WebFlux (Java)',
    language: 'java',
    notes: [
      'Needs `spring-boot-starter-webflux`. Requests are not tied to threads, so the counter tracks requests in flight, not threads.',
      '`doFinally` releases the permit on completion, error or cancellation. A client that disconnects still frees its slot.'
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
        name: 'src/main/java/com/example/shop/LoadShedder.java',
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
        name: 'src/main/java/com/example/shop/LoadSheddingWebFilter.java',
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
        name: 'src/main/java/com/example/shop/ShopController.java',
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
        name: 'src/main/resources/application.yml',
        code: `shed:
  capacity: 200                # max requests in flight
  reserved-for-critical: 50    # permits only /checkout may use`
      }
    ]
  },
  {
    label: '.NET (C#)',
    language: 'csharp',
    notes: [
      'Targets .NET 8 or later. The middleware is plain code, so it works the same on every ASP.NET Core version.',
      'The built-in `AddConcurrencyLimiter` is an alternative, but it splits budgets into separate pools. The reserve here shares one pool, so checkout always gets its headroom.'
    ],
    files: [
      {
        name: 'src/Program.cs',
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
        name: 'src/LoadShedder.cs',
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
        name: 'src/LoadSheddingMiddleware.cs',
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
        name: 'appsettings.json',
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
    label: 'Node.js (TypeScript)',
    language: 'typescript',
    notes: [
      'Needs `npm install fastify`. Run with `tsx src/server.ts` or compile with `tsc` first.',
      'Node runs JavaScript on one thread, so a plain counter is safe. The release listens for the response `close` event, which fires on finish and on client disconnect.'
    ],
    files: [
      {
        name: 'src/load-shedder.ts',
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
        name: 'src/server.ts',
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
