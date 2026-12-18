import type { PatternCode } from '../system-design-patterns';

export const groupACode: Record<string, PatternCode[]> = {
  'circuit-breaker': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
        '**Closed:** the request goes to the payment service. Results are recorded in the last 20 calls.',
        '**Open:** when 50% of those calls fail, the breaker opens. For 30 seconds, the operator fails the `Mono` at once with `CallNotPermittedException`, and no HTTP request is sent.',
        '**Fallback:** `onErrorResume` turns that error, or any failed call, into `PaymentResponse.pending(...)`. The caller gets a normal response instead of an error.',
        '**Half-open:** after 30 seconds, 3 trial calls are let through. If at least half fail, the breaker opens again; otherwise it closes.'
      ]
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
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
        '**How it works here:** `AddCircuitBreaker` builds the breaker inside a Polly resilience pipeline. Every `_pipeline.ExecuteAsync` call goes through it, so there is no separate config file. The values are set in code.',
        '**Closed:** calls go to `/payments`. Polly counts results over a 30-second sampling window (`SamplingDuration`).',
        '**Open:** the breaker opens when 50% of calls fail (`FailureRatio = 0.5`), but only after at least 20 calls (`MinimumThroughput = 20`), so a few early errors cannot trip it. While open, `ExecuteAsync` throws `BrokenCircuitException` without calling the payment service.',
        '**What counts as a failure:** `ShouldHandle` counts network errors, timeouts and HTTP 5xx responses. A 4xx response is not counted, because the payment service is working; the request itself was wrong.',
        '**Half-open:** after `BreakDuration` (30 seconds), a trial call is let through. Success closes the breaker. Failure opens it again for another 30 seconds.',
        '**Fallback:** the `catch` returns `PaymentResponse.Pending` when the breaker is open or the call fails, so checkout continues.'
      ]
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
        '**How it works here:** `new CircuitBreaker(chargePayment, options)` wraps the function. Callers use `breaker.fire(request)`, never `chargePayment` directly, so every call is tracked.',
        '**Slow calls count as failures:** `timeout: 3000` fails any call that takes longer than 3 seconds. A hung payment service trips the breaker just like an error does.',
        '**Closed:** calls go through and opossum records each success or failure.',
        '**Open:** once at least 20 calls have run (`volumeThreshold`) and 50% of them failed (`errorThresholdPercentage`), the breaker opens. `fire()` then skips `chargePayment` and runs the fallback at once, returning `{ status: \'pending\' }`.',
        '**Half-open:** after `resetTimeout` (30 seconds), one trial call is let through. If it succeeds, the breaker closes. If it fails, the breaker opens again.'
      ]
    }
  ],
  'transactional-outbox': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
  'idempotent-consumer': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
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
      label: '.NET (C#)',
      language: 'csharp',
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
      label: 'Node.js (TypeScript)',
      language: 'typescript',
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
