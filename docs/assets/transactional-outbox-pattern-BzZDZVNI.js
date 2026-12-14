import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$CodeTabs } from './CodeTabs-sCMhr1x8.js';
import 'clsx';

const frontmatter = {
  "title": "The Transactional Outbox Pattern: Reliable Events Without Distributed Transactions",
  "description": "How the outbox pattern lets a service update its database and publish an event without losing either one. Includes the problem, the design, working examples in Java, JavaScript and .NET, and the use cases where it fits.",
  "pubDate": "2026-11-06T00:00:00.000Z",
  "tags": ["Outbox Pattern", "Microservices", "Event-Driven", "Distributed Systems", "Kafka", "Java", "JavaScript", ".NET"],
  "category": ["Architecture", "Microservices", "System Design", "Data Consistency"],
  "draft": false,
  "featured": false,
  "readingTime": "16 min read"
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "quick-glossary",
    "text": "Quick glossary"
  }, {
    "depth": 2,
    "slug": "the-problem-the-dual-write",
    "text": "The problem: the dual write"
  }, {
    "depth": 2,
    "slug": "the-solution-write-the-event-in-the-same-transaction",
    "text": "The solution: write the event in the same transaction"
  }, {
    "depth": 2,
    "slug": "the-outbox-table",
    "text": "The outbox table"
  }, {
    "depth": 2,
    "slug": "implementation",
    "text": "Implementation"
  }, {
    "depth": 2,
    "slug": "consumers-must-be-idempotent",
    "text": "Consumers must be idempotent"
  }, {
    "depth": 2,
    "slug": "ordering",
    "text": "Ordering"
  }, {
    "depth": 2,
    "slug": "choosing-how-the-relay-runs",
    "text": "Choosing how the relay runs"
  }, {
    "depth": 2,
    "slug": "where-the-relay-runs",
    "text": "Where the relay runs"
  }, {
    "depth": 2,
    "slug": "tools-and-frameworks",
    "text": "Tools and frameworks"
  }, {
    "depth": 2,
    "slug": "use-cases",
    "text": "Use cases"
  }, {
    "depth": 2,
    "slug": "operational-concerns",
    "text": "Operational concerns"
  }, {
    "depth": 2,
    "slug": "when-not-to-use-it",
    "text": "When not to use it"
  }, {
    "depth": 2,
    "slug": "summary",
    "text": "Summary"
  }];
}
const examples = [{
  label: 'Java',
  language: 'java',
  code: [`// 1. The outbox table as a JPA entity
@Entity
@Table(name = "outbox_events")
public class OutboxEvent {

    @Id
    private UUID id;

    @Column(insertable = false, updatable = false) // assigned by the database; read-only here
    private Long seq;

    private String aggregateType;
    private String aggregateId;
    private String eventType;

    @Column(columnDefinition = "TEXT")
    private String payload;

    private Instant createdAt;
    private String status;          // PENDING, PUBLISHED or FAILED
    private int attempts;
    private String lastError;
    private Instant nextAttemptAt;
    private Instant publishedAt;

    protected OutboxEvent() { }  // JPA needs a no-argument constructor

    public OutboxEvent(String aggregateType, String aggregateId, String eventType, String payload) {
        this.id = UUID.randomUUID();
        this.aggregateType = aggregateType;
        this.aggregateId = aggregateId;
        this.eventType = eventType;
        this.payload = payload;
        this.createdAt = Instant.now();
        this.status = "PENDING";
        this.nextAttemptAt = Instant.now();
    }

    public void markPublished() {
        this.status = "PUBLISHED";
        this.publishedAt = Instant.now();
    }

    // Counts the failure, schedules the next attempt with exponential backoff (capped at 5 minutes),
    // and marks the row FAILED once maxAttempts is reached.
    public void recordFailure(String error, int maxAttempts) {
        this.attempts++;
        this.lastError = error;
        if (attempts >= maxAttempts) {
            this.status = "FAILED";
        } else {
            long delaySeconds = Math.min(1L << attempts, 300);
            this.nextAttemptAt = Instant.now().plusSeconds(delaySeconds);
        }
    }

    // getters omitted for brevity
}`, `public interface OutboxRepository extends JpaRepository<OutboxEvent, UUID> {

    // Claims up to batchSize rows. Rows locked by another node are skipped. A row is eligible only
    // if no earlier event for the same aggregate is still unpublished, so each order stays in sequence.
    @Query(value = """
            SELECT o.* FROM outbox_events o
             WHERE o.status = 'PENDING'
               AND o.next_attempt_at <= timezone('UTC', now())
               AND NOT EXISTS (
                     SELECT 1 FROM outbox_events earlier
                      WHERE earlier.aggregate_id = o.aggregate_id
                        AND earlier.status <> 'PUBLISHED'
                        AND earlier.seq < o.seq)
             ORDER BY o.seq
             LIMIT :batchSize
             FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<OutboxEvent> claimPending(@Param("batchSize") int batchSize);
}`, `// 2. Write the order and its event in ONE local transaction
public record OrderPlaced(UUID orderId, String customerId, BigDecimal total) { }

@Service
public class OrderService {

    private final OrderRepository orders;
    private final OutboxRepository outbox;
    private final ObjectMapper json;

    public OrderService(OrderRepository orders, OutboxRepository outbox, ObjectMapper json) {
        this.orders = orders;
        this.outbox = outbox;
        this.json = json;
    }

    @Transactional
    public Order placeOrder(PlaceOrderCommand command) {
        Order order = Order.create(command.customerId(), command.items());
        orders.save(order);

        var event = new OrderPlaced(order.getId(), order.getCustomerId(), order.getTotal());
        outbox.save(new OutboxEvent("Order", order.getId().toString(), "OrderPlaced", toJson(event)));

        return order; // the commit writes the order and the event together, or neither
    }

    private String toJson(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialise event", e);
        }
    }
}`, `// 3. The relay publishes pending events and marks each one only after the broker confirms it
@Component
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final String TOPIC = "order-events";
    private static final int MAX_ATTEMPTS = 10;

    private final OutboxRepository outbox;
    private final KafkaTemplate<String, String> kafka;

    public OutboxRelay(OutboxRepository outbox, KafkaTemplate<String, String> kafka) {
        this.outbox = outbox;
        this.kafka = kafka;
    }

    // Runs on every node. The row locks from claimPending last until this transaction commits,
    // so no other node can claim the same rows while this node is publishing them.
    @Scheduled(fixedDelay = 1000)
    @Transactional
    public void publishPending() {
        for (OutboxEvent event : outbox.claimPending(100)) {
            try {
                var record = new ProducerRecord<>(TOPIC, event.getAggregateId(), event.getPayload());
                record.headers().add("event-id", event.getId().toString().getBytes(StandardCharsets.UTF_8));
                kafka.send(record).get(5, TimeUnit.SECONDS); // wait for the broker's acknowledgement
                event.markPublished();
            } catch (Exception ex) {
                event.recordFailure(ex.getMessage(), MAX_ATTEMPTS);
                log.warn("Could not publish outbox event {} (attempt {}); retrying with backoff", event.getId(), event.getAttempts(), ex);
                return; // stop here so later events for the same order are not sent out of order
            }
        }
    }
}`, `// 4. Wiring: enable scheduling in the application class
@SpringBootApplication
@EnableScheduling
public class OrdersApplication {
    public static void main(String[] args) {
        SpringApplication.run(OrdersApplication.class, args);
    }
}`],
  notes: [`**Java and Spring Boot.** \`@Transactional\` on \`placeOrder\` puts the order insert and the outbox insert in one database transaction. The relay uses \`@Scheduled\`, which needs \`@EnableScheduling\`. Calling \`get\` on the send future makes the relay wait for the broker's acknowledgement before it marks the row, so a row is never marked as published unless the broker has it. Spring Kafka 3 returns a \`CompletableFuture\` from \`send\`, so the \`get\` call with a timeout is what turns an asynchronous send into a synchronous confirmation. \`claimPending\` uses \`FOR UPDATE SKIP LOCKED\`, so with ten nodes each one locks a different batch and skips the rows the others hold. The locks last until the transaction commits, which is why the method is \`@Transactional\`. The query also returns only the earliest unpublished event per order, so events for one order stay in order across nodes.`]
}, {
  label: 'JavaScript',
  language: 'javascript',
  code: [`import { randomUUID } from 'node:crypto';
import { Kafka, logLevel } from 'kafkajs';

// 1. Write the order and its event in ONE database transaction
export async function placeOrder(pool, command) {
  const order = {
    id: randomUUID(),
    customerId: command.customerId,
    total: command.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'INSERT INTO orders (id, customer_id, total) VALUES ($1, $2, $3)',
      [order.id, order.customerId, order.total]
    );
    await client.query(
      \`INSERT INTO outbox_events (id, aggregate_type, aggregate_id, event_type, payload, created_at)
       VALUES ($1, 'Order', $2, 'OrderPlaced', $3, timezone('UTC', now()))\`,
      [randomUUID(), order.id, JSON.stringify({ orderId: order.id, customerId: order.customerId, total: order.total })]
    );
    await client.query('COMMIT');
    return order;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}`, `// 2. The producer. Idempotent mode stops the producer itself from writing duplicates on its own retries.
const kafka = new Kafka({ clientId: 'orders-service', brokers: ['localhost:9092'], logLevel: logLevel.WARN });
const producer = kafka.producer({ idempotent: true });

// 3. The relay polls the outbox and publishes pending events in order
const MAX_ATTEMPTS = 10;
export async function startOutboxRelay(pool, { intervalMs = 1000, batchSize = 100 } = {}) {
  await producer.connect();
  let busy = false;

  const timer = setInterval(async () => {
    if (busy) return; // skip this tick if the previous run is still going
    busy = true;
    try {
      await publishPending(pool, batchSize);
    } catch (err) {
      console.error('Outbox relay failed', err);
    } finally {
      busy = false;
    }
  }, intervalMs);

  return async () => {
    clearInterval(timer);
    await producer.disconnect();
  };
}`, `async function publishPending(pool, batchSize) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // FOR UPDATE SKIP LOCKED lets several relay instances run safely: each one claims different rows
    const { rows } = await client.query(
      \`SELECT o.id, o.aggregate_id, o.event_type, o.payload
         FROM outbox_events o
        WHERE o.status = 'PENDING'
          AND o.next_attempt_at <= timezone('UTC', now())
          AND NOT EXISTS (
                SELECT 1 FROM outbox_events earlier
                 WHERE earlier.aggregate_id = o.aggregate_id
                   AND earlier.status <> 'PUBLISHED'
                   AND earlier.seq < o.seq)
        ORDER BY o.seq
        LIMIT $1
        FOR UPDATE SKIP LOCKED\`,
      [batchSize]
    );

    for (const event of rows) {
      try {
        await producer.send({
          topic: 'order-events',
          messages: [{
            key: event.aggregate_id,
            value: event.payload,
            headers: { 'event-id': event.id, 'event-type': event.event_type },
          }],
        });
      } catch (err) {
        // record the failure and back off; stop so later events for this order wait behind it
        await client.query(
          \`UPDATE outbox_events
              SET attempts = attempts + 1,
                  last_error = $2,
                  status = CASE WHEN attempts + 1 >= $3 THEN 'FAILED' ELSE status END,
                  next_attempt_at = timezone('UTC', now()) + make_interval(secs => LEAST(POWER(2, attempts + 1), 300))
            WHERE id = $1\`,
          [event.id, err.message, MAX_ATTEMPTS]
        );
        console.warn(\`Could not publish \${event.id}; retrying with backoff\`, err);
        break;
      }
      await client.query(\`UPDATE outbox_events SET status = 'PUBLISHED', published_at = timezone('UTC', now()) WHERE id = $1\`, [event.id]);
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}`],
  notes: [`**JavaScript.** Node.js has no built-in transaction helper, so the code takes a connection from the pool and issues \`BEGIN\`, \`COMMIT\` and \`ROLLBACK\` directly. The relay uses \`FOR UPDATE SKIP LOCKED\`. If you run two relay instances, each one claims a different set of rows, so no event is published twice in normal operation. Without this clause, the second instance would block on rows the first one holds. The \`NOT EXISTS\` condition also keeps events for one order in sequence across instances. The \`busy\` flag stops a slow run from overlapping with the next tick.`]
}, {
  label: '.NET',
  language: 'csharp',
  code: [`using System.Text;
using System.Text.Json;
using Confluent.Kafka;
using Microsoft.EntityFrameworkCore;

// 1. The outbox table as an EF Core entity
public class OutboxEvent
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public long Seq { get; private set; } // assigned by the database; read-only here
    public required string AggregateType { get; init; }
    public required string AggregateId { get; init; }
    public required string EventType { get; init; }
    public required string Payload { get; init; }
    public string Status { get; private set; } = "PENDING"; // PENDING, PUBLISHED or FAILED
    public int Attempts { get; private set; }
    public string? LastError { get; private set; }
    public DateTime NextAttemptAtUtc { get; private set; } = DateTime.UtcNow;
    public DateTime CreatedAtUtc { get; init; } = DateTime.UtcNow;
    public DateTime? PublishedAtUtc { get; private set; }

    public void MarkPublished()
    {
        Status = "PUBLISHED";
        PublishedAtUtc = DateTime.UtcNow;
    }

    // Counts the failure, schedules the next attempt with exponential backoff (capped at 5 minutes),
    // and marks the row FAILED once maxAttempts is reached.
    public void RecordFailure(string error, int maxAttempts)
    {
        Attempts++;
        LastError = error;
        if (Attempts >= maxAttempts)
        {
            Status = "FAILED";
        }
        else
        {
            NextAttemptAtUtc = DateTime.UtcNow.AddSeconds(Math.Min(Math.Pow(2, Attempts), 300));
        }
    }
}`, `public record OrderPlaced(Guid OrderId, string CustomerId, decimal Total);

public class OrdersDbContext(DbContextOptions<OrdersDbContext> options) : DbContext(options)
{
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OutboxEvent> OutboxEvents => Set<OutboxEvent>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<OutboxEvent>().HasKey(e => e.Id);
        modelBuilder.Entity<OutboxEvent>().Property(e => e.Seq).ValueGeneratedOnAdd();
        modelBuilder.Entity<OutboxEvent>().HasIndex(e => new { e.AggregateId, e.Seq });
    }
}`, `// 2. Write the order and its event with ONE SaveChanges call, which runs as one transaction
public class OrderService(OrdersDbContext db)
{
    public async Task<Order> PlaceOrderAsync(PlaceOrderCommand command, CancellationToken ct = default)
    {
        var order = Order.Create(command.CustomerId, command.Items);
        db.Orders.Add(order);

        db.OutboxEvents.Add(new OutboxEvent
        {
            AggregateType = "Order",
            AggregateId = order.Id.ToString(),
            EventType = "OrderPlaced",
            Payload = JsonSerializer.Serialize(new OrderPlaced(order.Id, order.CustomerId, order.Total)),
        });

        await db.SaveChangesAsync(ct); // EF Core wraps both inserts in a single transaction
        return order;
    }
}`, `// 3. A background service that publishes pending events and marks each one after the broker confirms it
public class OutboxRelay(
    IServiceScopeFactory scopes,
    IProducer<string, string> producer,
    ILogger<OutboxRelay> logger) : BackgroundService
{
    private const int MaxAttempts = 10;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await PublishPendingAsync(stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Outbox relay failed");
            }

            await Task.Delay(TimeSpan.FromSeconds(1), stoppingToken);
        }
    }

    private async Task PublishPendingAsync(CancellationToken ct)
    {
        // A background service is a singleton, but DbContext is scoped, so create a scope per run
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrdersDbContext>();

        // Every node runs this. The transaction keeps the row locks until commit, and SKIP LOCKED
        // makes this node skip rows that another node has already claimed.
        await using var tx = await db.Database.BeginTransactionAsync(ct);

        var batch = await db.OutboxEvents
            .FromSqlRaw(@"SELECT o.* FROM ""OutboxEvents"" o
                           WHERE o.""Status"" = 'PENDING'
                             AND o.""NextAttemptAtUtc"" <= timezone('UTC', now())
                             AND NOT EXISTS (
                                   SELECT 1 FROM ""OutboxEvents"" earlier
                                    WHERE earlier.""AggregateId"" = o.""AggregateId""
                                      AND earlier.""Status"" <> 'PUBLISHED'
                                      AND earlier.""Seq"" < o.""Seq"")
                           ORDER BY o.""Seq""
                           LIMIT 100
                           FOR UPDATE SKIP LOCKED")
            .ToListAsync(ct);

        foreach (var evt in batch)
        {
            try
            {
                var message = new Message<string, string>
                {
                    Key = evt.AggregateId,
                    Value = evt.Payload,
                    Headers = new Headers { { "event-id", Encoding.UTF8.GetBytes(evt.Id.ToString()) } },
                };
                await producer.ProduceAsync("order-events", message, ct); // completes after the broker acknowledges
            }
            catch (ProduceException<string, string> ex)
            {
                evt.RecordFailure(ex.Error.Reason, MaxAttempts); // saved by the SaveChanges below
                logger.LogWarning(ex, "Could not publish {EventId} (attempt {Attempt}); retrying with backoff", evt.Id, evt.Attempts);
                break; // stop instead of skipping ahead, so events for one order stay in order
            }

            evt.MarkPublished();
            await db.SaveChangesAsync(ct);
        }

        await db.SaveChangesAsync(ct); // saves any failure recorded above
        await tx.CommitAsync(ct); // releases the row locks; events already marked stay marked
    }
}`, `// 4. Wiring in Program.cs
builder.Services.AddDbContext<OrdersDbContext>(o => o.UseNpgsql(connectionString));
builder.Services.AddScoped<OrderService>();
builder.Services.AddSingleton<IProducer<string, string>>(_ => new ProducerBuilder<string, string>(
    new ProducerConfig
    {
        BootstrapServers = "localhost:9092",
        EnableIdempotence = true,
        Acks = Acks.All,
    }).Build());
builder.Services.AddHostedService<OutboxRelay>();`],
  notes: [`**.NET.** \`SaveChangesAsync\` wraps every change in one call in a single transaction, so the order and the outbox row need no extra code. The relay is a \`BackgroundService\`. It must create a DI scope for each run, because \`DbContext\` is scoped and the background service is a singleton. The claim query uses raw SQL with \`FOR UPDATE SKIP LOCKED\` inside an explicit transaction (\`BeginTransactionAsync\`). EF Core's LINQ cannot express the lock clause, and the transaction keeps the locks until \`CommitAsync\`. The query also returns only the earliest unpublished event per order, so ordering holds across nodes. \`ProduceAsync\` throws \`ProduceException\` when the broker rejects the message, which is what the \`catch\` block handles. The producer uses \`EnableIdempotence\` and \`Acks.All\`, so the broker does not keep duplicates from producer retries and waits for all in-sync replicas.`]
}];
function _createMdxContent(props) {
  const _components = {
    button: "button",
    code: "code",
    div: "div",
    figcaption: "figcaption",
    figure: "figure",
    h2: "h2",
    li: "li",
    link: "link",
    ol: "ol",
    p: "p",
    pre: "pre",
    script: "script",
    span: "span",
    strong: "strong",
    table: "table",
    tbody: "tbody",
    td: "td",
    th: "th",
    thead: "thead",
    tr: "tr",
    ul: "ul",
    ...props.components
  };
  return createVNode(Fragment, {
    children: [createVNode("figure", {
      class: "post-figure post-figure-hero",
      children: [createVNode("img", {
        src: "/blog/transactional-outbox-pattern/hero.svg",
        alt: "Diagram: the order service writes the order and an outbox event in one transaction, a relay publishes the event to a broker, and the broker delivers it to inventory and shipping.",
        width: "1200",
        height: "630"
      }), createVNode("figcaption", {
        children: "One transaction writes the data and the event together. A relay delivers the event later."
      })]
    }), "\n", createVNode(_components.p, {
      children: ["A customer places an order. The order service saves the order to its database, then publishes an ", createVNode(_components.code, {
        children: "OrderPlaced"
      }), " event so that inventory can reserve stock and shipping can prepare a parcel. The database save succeeds. The broker is down for two seconds, and the publish fails. The order exists, but no other service knows about it. Stock is never reserved, and the customer waits for a parcel that nobody is preparing."]
    }), "\n", createVNode(_components.p, {
      children: "Now reverse the order. You publish the event first, and the database write fails. Inventory reserves stock for an order that does not exist."
    }), "\n", createVNode(_components.p, {
      children: ["Both failures come from the same mistake: the code writes to two systems, a database and a message broker, and there is no single transaction that covers both. The ", createVNode(_components.strong, {
        children: "transactional outbox pattern"
      }), " fixes this without a distributed transaction. You write the event into the same database, in the same transaction, as the data that caused it. A separate process reads those events and publishes them."]
    }), "\n", createVNode(_components.p, {
      children: "This article explains the problem, walks through the pattern, shows working implementations in Java (Spring Boot), JavaScript (Node.js) and .NET (ASP.NET Core), and covers the use cases, trade-offs and mistakes to avoid."
    }), "\n", createVNode(_components.h2, {
      id: "quick-glossary",
      children: "Quick glossary"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Dual write:"
        }), " writing to two systems (for example, a database and a broker) as separate steps. Either step can fail after the other one succeeds."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Outbox:"
        }), " a table in your own database that holds the events your service intends to publish. It is written in the same transaction as the business data."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Relay (or publisher):"
        }), " a process that reads unpublished rows from the outbox and sends them to the broker."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "At-least-once delivery:"
        }), " every event is delivered one or more times. Duplicates are possible, so consumers must handle them."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Message broker:"
        }), " the system that carries events between services, such as Kafka, RabbitMQ, Azure Service Bus or Amazon SNS/SQS."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "the-problem-the-dual-write",
      children: "The problem: the dual write"
    }), "\n", createVNode(_components.p, {
      children: "Most services that publish events follow this shape:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: [createVNode(_components.link, {
        rel: "stylesheet",
        href: "/assets/ec.y0rd3.css"
      }), createVNode(_components.script, {
        type: "module",
        src: "/assets/ec.0vx5m.js"
      }), createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "text",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "1. save the order to the database"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#e1e4e8",
                    "--1": "#24292e"
                  },
                  children: "2. publish OrderPlaced to the broker"
                })
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "1. save the order to the database2. publish OrderPlaced to the broker",
            children: createVNode(_components.div, {})
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "The two steps cannot be made atomic. Here is what each failure mode looks like:"
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "What fails"
          }), createVNode(_components.th, {
            children: "Result"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Step 2 fails after step 1 succeeds"
          }), createVNode(_components.td, {
            children: "The order exists, but no event was sent. Downstream services are out of date and never recover on their own."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "Step 1 fails after step 2 succeeds"
          }), createVNode(_components.td, {
            children: "An event describes an order that does not exist. Consumers act on data that was never committed."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: "The process crashes between the two steps"
          }), createVNode(_components.td, {
            children: "Same as the first row, and it is hard to detect because no error is logged."
          })]
        })]
      })]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/transactional-outbox-pattern/dual-write.svg",
        alt: "Two lanes. Saving the order then publishing fails at the broker, leaving an order with no event. Publishing then saving fails at the database, leaving an event for an order that was never saved.",
        width: "960",
        height: "480",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Either order of the two writes can leave the systems out of step."
      })]
    }), "\n", createVNode(_components.p, {
      children: "You might try to fix this with a two-phase commit (XA transactions) across the database and the broker. Many brokers and most modern databases do not support it well, and it couples the availability of your service to every participant in the transaction. Most teams avoid it for these reasons."
    }), "\n", createVNode(_components.p, {
      children: "Another common attempt is to publish the event first and roll back the database if the publish fails. That makes the second failure mode less likely, but it does not remove it. If the process crashes after the publish and before the commit, the event is still out there."
    }), "\n", createVNode(_components.p, {
      children: "The outbox pattern avoids the problem by making the event a row in the same database as the data it describes."
    }), "\n", createVNode(_components.h2, {
      id: "the-solution-write-the-event-in-the-same-transaction",
      children: "The solution: write the event in the same transaction"
    }), "\n", createVNode(_components.p, {
      children: "The idea has two parts:"
    }), "\n", createVNode(_components.ol, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "In the business transaction"
        }), ", write the order and an ", createVNode(_components.code, {
          children: "OrderPlaced"
        }), " row into an ", createVNode(_components.code, {
          children: "outbox_events"
        }), " table. The database guarantees that both rows are saved, or neither is."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "In a separate relay process"
        }), ", read unpublished rows from ", createVNode(_components.code, {
          children: "outbox_events"
        }), ", send each one to the broker, and mark it as published."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The broker is no longer part of the business transaction. If the broker is down, the order is still saved, and the relay sends the event when the broker recovers. If the relay crashes, the unpublished rows stay in the table until the next run."
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "mermaid",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "flowchart LR"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "subgraph svc[\"Order service\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "api[\"placeOrder()\"] -->|\"1. one transaction\"| db[(\"orders + outbox_events\")]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "    "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "relay[\"Outbox relay\"] -->|\"2. read unpublished rows\"| db"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "end"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "relay -->|\"3. publish, then mark as published\"| broker[\"Message broker\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "broker --> inv[\"Inventory service\"]"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "broker --> ship[\"Shipping service\"]"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "flowchart LR  subgraph svc[\"Order service\"]    api[\"placeOrder()\"] -->|\"1. one transaction\"| db[(\"orders + outbox_events\")]    relay[\"Outbox relay\"] -->|\"2. read unpublished rows\"| db  end  relay -->|\"3. publish, then mark as published\"| broker[\"Message broker\"]  broker --> inv[\"Inventory service\"]  broker --> ship[\"Shipping service\"]",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "The pattern turns an unreliable dual write into two steps that each have a clear guarantee:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: "The business change and its event are atomic, because they share one local transaction."
      }), "\n", createVNode(_components.li, {
        children: "The publish is retried until it succeeds, because the unpublished row remains in the database until the broker confirms receipt."
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: ["The cost is that delivery becomes ", createVNode(_components.strong, {
        children: "at least once"
      }), " rather than exactly once. If the relay publishes an event and crashes before it marks the row, the event is sent again on the next run. Consumers need to tolerate duplicates. The section on consumers below shows how."]
    }), "\n", createVNode(_components.h2, {
      id: "the-outbox-table",
      children: "The outbox table"
    }), "\n", createVNode(_components.p, {
      children: "The schema is small. The examples below use PostgreSQL, but any relational database works."
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "sql",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "CREATE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TABLE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "outbox_events"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ("
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "id              UUID "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "PRIMARY KEY"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ","
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "seq             "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "BIGINT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "GENERATED"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "ALWAYS"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "AS"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "IDENTITY"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "UNIQUE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- write order; the relay sorts by this"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "aggregate_type  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VARCHAR"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "100"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- the kind of entity, e.g. 'Order'"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "aggregate_id    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VARCHAR"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "100"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- the entity's ID; used as the message key"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "event_type      "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VARCHAR"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "100"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- e.g. 'OrderPlaced'"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "payload         "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TEXT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",          "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- the event body, usually JSON"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "          "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VARCHAR"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "20"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "DEFAULT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'PENDING'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- PENDING, PUBLISHED or FAILED"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "attempts        "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "INT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "DEFAULT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "0"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- failed publish attempts so far"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "last_error      "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TEXT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",              "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- the most recent publish error"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "next_attempt_at "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TIMESTAMP"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "DEFAULT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " timezone("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'UTC'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "now"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()), "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- not before this time"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "created_at      "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TIMESTAMP"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",     "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- UTC"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "published_at    "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TIMESTAMP"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ",         "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- set when status becomes PUBLISHED"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: "  "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "CHECK"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#9ECBFF",
                    "--1": "#032F62"
                  },
                  children: "'PUBLISHED'"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "="
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " (published_at "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "IS NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "))"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ");"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "CREATE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "INDEX"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "idx_outbox_pending"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "ON"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " outbox_events ("
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "status"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ", seq);"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "CREATE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "INDEX"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "idx_outbox_aggregate"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "ON"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " outbox_events (aggregate_id, seq);"
                })]
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "CREATE TABLE outbox_events (  id              UUID PRIMARY KEY,  seq             BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE, -- write order; the relay sorts by this  aggregate_type  VARCHAR(100) NOT NULL,  -- the kind of entity, e.g. 'Order'  aggregate_id    VARCHAR(100) NOT NULL,  -- the entity's ID; used as the message key  event_type      VARCHAR(100) NOT NULL,  -- e.g. 'OrderPlaced'  payload         TEXT NOT NULL,          -- the event body, usually JSON  status          VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, PUBLISHED or FAILED  attempts        INT NOT NULL DEFAULT 0, -- failed publish attempts so far  last_error      TEXT NULL,              -- the most recent publish error  next_attempt_at TIMESTAMP NOT NULL DEFAULT timezone('UTC', now()), -- not before this time  created_at      TIMESTAMP NOT NULL,     -- UTC  published_at    TIMESTAMP NULL,         -- set when status becomes PUBLISHED  CHECK ((status = 'PUBLISHED') = (published_at IS NOT NULL)));CREATE INDEX idx_outbox_pending ON outbox_events (status, seq);CREATE INDEX idx_outbox_aggregate ON outbox_events (aggregate_id, seq);",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "A few design decisions here matter:"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: [createVNode(_components.code, {
            children: "aggregate_id"
          }), " is the message key."]
        }), " Brokers such as Kafka keep messages with the same key in order within one partition. Keying by the order ID means all events for one order are delivered in the order they were written."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: [createVNode(_components.code, {
            children: "status"
          }), " and ", createVNode(_components.code, {
            children: "published_at"
          }), " record progress."]
        }), " ", createVNode(_components.code, {
          children: "status"
        }), " is the state: ", createVNode(_components.code, {
          children: "PENDING"
        }), ", ", createVNode(_components.code, {
          children: "PUBLISHED"
        }), " or ", createVNode(_components.code, {
          children: "FAILED"
        }), ". ", createVNode(_components.code, {
          children: "published_at"
        }), " is when the row was published. The ", createVNode(_components.code, {
          children: "CHECK"
        }), " constraint keeps the two consistent. Keeping published rows, rather than deleting them, gives you an audit trail and makes it easy to replay or debug."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The payload is the public contract."
        }), " Once consumers depend on it, changing it is a breaking change. Version your event types, for example ", createVNode(_components.code, {
          children: "OrderPlaced.v1"
        }), "."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "implementation",
      children: "Implementation"
    }), "\n", createVNode(_components.p, {
      children: ["Each tab below has the same four parts: an outbox entity, the business operation that writes the order and the event in one transaction, a relay that publishes pending events, and the wiring. The ", createVNode(_components.code, {
        children: "Order"
      }), " entity and command types are assumed to exist and are not shown."]
    }), "\n", "\n", createVNode($$CodeTabs, {
      examples: examples
    }), "\n", createVNode(_components.p, {
      children: ["In all three versions, the relay marks a row ", createVNode(_components.code, {
        children: "PUBLISHED"
      }), " only after the broker accepts it. When a send fails, it records the error in ", createVNode(_components.code, {
        children: "last_error"
      }), ", increments ", createVNode(_components.code, {
        children: "attempts"
      }), ", and schedules the next try in ", createVNode(_components.code, {
        children: "next_attempt_at"
      }), ". The delay doubles after each failure, up to five minutes. The batch then stops, which keeps the events in order. After ten failed attempts the row becomes ", createVNode(_components.code, {
        children: "FAILED"
      }), ". A ", createVNode(_components.code, {
        children: "FAILED"
      }), " row blocks later events for the same order, so alert on it. Once the cause is fixed, reset the row with ", createVNode(_components.code, {
        children: "UPDATE outbox_events SET status = 'PENDING', attempts = 0, last_error = NULL, next_attempt_at = timezone('UTC', now()) WHERE id = '...';"
      }), ". Do not delete the row or skip it quietly."]
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/transactional-outbox-pattern/lifecycle.svg",
        alt: "State diagram of an outbox row: PENDING retries with backoff until the broker accepts it and it becomes PUBLISHED, or after ten failed attempts it becomes FAILED.",
        width: "960",
        height: "420",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Each outbox row moves from PENDING to PUBLISHED, or to FAILED when it needs a person."
      })]
    }), "\n", createVNode(_components.h2, {
      id: "consumers-must-be-idempotent",
      children: "Consumers must be idempotent"
    }), "\n", createVNode(_components.p, {
      children: "Because the relay can publish an event twice, every consumer must treat a repeated event as a no-op. The event ID in the header is the key to this. Store the IDs of the events you have already processed, and do the check in the same transaction as the business change:"
    }), "\n", createVNode(_components.div, {
      class: "expressive-code",
      children: createVNode(_components.figure, {
        class: "frame",
        children: [createVNode(_components.figcaption, {
          class: "header"
        }), createVNode(_components.pre, {
          "data-language": "sql",
          children: createVNode(_components.code, {
            children: [createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "CREATE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TABLE"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#B392F0",
                    "--1": "#6F42C1"
                  },
                  children: "processed_events"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ("
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "event_id     UUID "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "PRIMARY KEY"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ","
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  class: "indent",
                  children: createVNode(_components.span, {
                    style: {
                      "--0": "#E1E4E8",
                      "--1": "#24292E"
                    },
                    children: "  "
                  })
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "processed_at "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "TIMESTAMP"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOT NULL"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "DEFAULT"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "NOW"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: "()"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ");"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: "\n"
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- inside the consumer's transaction, before changing any business data"
                })
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: [createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "INSERT INTO"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " processed_events (event_id) "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "VALUES"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " ($"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#79B8FF",
                    "--1": "#005CC5"
                  },
                  children: "1"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: ") "
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#F97583",
                    "--1": "#BF3441"
                  },
                  children: "ON"
                }), createVNode(_components.span, {
                  style: {
                    "--0": "#E1E4E8",
                    "--1": "#24292E"
                  },
                  children: " CONFLICT DO NOTHING;"
                })]
              })
            }), createVNode(_components.div, {
              class: "ec-line",
              children: createVNode(_components.div, {
                class: "code",
                children: createVNode(_components.span, {
                  style: {
                    "--0": "#99A0A6",
                    "--1": "#616972"
                  },
                  children: "-- if the statement affected 0 rows, the event was already handled: skip it and commit"
                })
              })
            })]
          })
        }), createVNode(_components.div, {
          class: "copy",
          children: [createVNode(_components.div, {
            "aria-live": "polite"
          }), createVNode(_components.button, {
            title: "Copy to clipboard",
            "data-copied": "Copied!",
            "data-code": "CREATE TABLE processed_events (  event_id     UUID PRIMARY KEY,  processed_at TIMESTAMP NOT NULL DEFAULT NOW());-- inside the consumer's transaction, before changing any business dataINSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING;-- if the statement affected 0 rows, the event was already handled: skip it and commit",
            children: createVNode(_components.div, {})
          })]
        })]
      })
    }), "\n", createVNode(_components.p, {
      children: "Put the insert in the same transaction as the business change. If you record the event ID in a separate step, a crash between the two steps can leave you in a state where the event is marked as done but its effect was never applied."
    }), "\n", createVNode(_components.p, {
      children: ["Some operations are naturally idempotent. Setting a status to ", createVNode(_components.code, {
        children: "SHIPPED"
      }), " can run twice without harm. Adding one to a counter cannot. Design the event so that handling it twice gives the same result, or use the table above."]
    }), "\n", createVNode(_components.h2, {
      id: "ordering",
      children: "Ordering"
    }), "\n", createVNode(_components.p, {
      children: "Brokers guarantee order only within one partition or queue. Using the aggregate ID as the message key sends all events for one order to the same partition, so the broker keeps them in the order they were produced."
    }), "\n", createVNode(_components.p, {
      children: ["The relay’s job is to produce them in that order. With several nodes, plain ", createVNode(_components.code, {
        children: "SKIP LOCKED"
      }), " creates a gap. Node A can lock the first event of order X, while node B skips that locked row and claims the second event of order X. If B publishes first, consumers see the second event before the first."]
    }), "\n", createVNode(_components.p, {
      children: ["The claim queries close that gap. A row is eligible only if no earlier event for the same ", createVNode(_components.code, {
        children: "aggregate_id"
      }), " is still unpublished. A ", createVNode(_components.code, {
        children: "FAILED"
      }), " event counts as unpublished, so it holds back later events for its order until someone fixes it. Node B therefore cannot claim the second event until the first one has been published and committed. Events are sorted by ", createVNode(_components.code, {
        children: "seq"
      }), ", an identity column that records the order in which they were written. The relay does not sort by ", createVNode(_components.code, {
        children: "created_at"
      }), ", because two events written in one transaction can share a timestamp."]
    }), "\n", createVNode(_components.p, {
      children: "The trade-off is throughput per order. Each poll returns at most one event per order, so an order with three pending events takes three polling cycles to drain, which is about three seconds at the default interval. Different orders are still processed in parallel across the cluster. If one order needs lower latency, shorten the interval."
    }), "\n", createVNode(_components.p, {
      children: ["Two other approaches are worth knowing if you cannot change the claim query. Make consumers order-aware by including an aggregate version in each event and having consumers hold or ignore events that are out of sequence. Or assign partitions to nodes through leader election, so that one node owns each partition. The first pushes ordering logic into every consumer. The second gives up the shared-queue throughput that ", createVNode(_components.code, {
        children: "SKIP LOCKED"
      }), " provides."]
    }), "\n", createVNode(_components.p, {
      children: "Ordering across different orders is not guaranteed, and you should not design for it. Each order is its own stream. If a consumer needs events from several aggregates in one sequence, that is usually a sign that the aggregate boundary is drawn in the wrong place."
    }), "\n", createVNode(_components.h2, {
      id: "choosing-how-the-relay-runs",
      children: "Choosing how the relay runs"
    }), "\n", createVNode(_components.p, {
      children: "The polling relay in the examples is the simplest option. There are three common ways to get rows out of the outbox."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Approach"
          }), createVNode(_components.th, {
            children: "How it works"
          }), createVNode(_components.th, {
            children: "Strengths"
          }), createVNode(_components.th, {
            children: "Weaknesses"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "Polling publisher"
            }), " (shown above)"]
          }), createVNode(_components.td, {
            children: "A job queries unpublished rows on a schedule"
          }), createVNode(_components.td, {
            children: "Simple, no extra infrastructure, easy to test"
          }), createVNode(_components.td, {
            children: "Adds latency equal to the polling interval. Constant polling adds load to the database."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "Change data capture"
            }), " (for example, Debezium)"]
          }), createVNode(_components.td, {
            children: "A connector reads the database’s transaction log and streams new outbox rows to the broker"
          }), createVNode(_components.td, {
            children: "Low latency, no polling load, no custom relay code"
          }), createVNode(_components.td, {
            children: "Another component to run and operate. Needs database permissions for log access."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Transaction log tailing in your own code"
            })
          }), createVNode(_components.td, {
            children: "Your code reads the log directly"
          }), createVNode(_components.td, {
            children: "Full control"
          }), createVNode(_components.td, {
            children: "Hard to build well. Usually not worth it compared with the options above."
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "Start with polling. It is enough for most systems, and you can move to change data capture later without changing the outbox table or the business code. The event format stays the same either way."
    }), "\n", createVNode(_components.h2, {
      id: "where-the-relay-runs",
      children: "Where the relay runs"
    }), "\n", createVNode(_components.p, {
      children: "The relay is a process, and it does not have to live inside the service that wrote the event. There are three common places to put it."
    }), "\n", createVNode("figure", {
      class: "post-figure",
      children: [createVNode("img", {
        src: "/blog/transactional-outbox-pattern/relay-placement.svg",
        alt: "Three cards: an in-process scheduler inside each service instance, a separate worker service that publishes from the outbox, and a pull API that consumers call with a sequence cursor.",
        width: "960",
        height: "480",
        loading: "lazy"
      }), createVNode("figcaption", {
        children: "Three places to run the relay. The outbox table and the event format do not change."
      })]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "1. In-process scheduler (the examples above)."
      }), " The relay runs inside every instance of the service, on a timer. It is the least code and the easiest to deploy, because it ships with the application. The cost is coupling. Publishing shares the service’s CPU, memory and release cycle, and a slow publish can slow the service down. Every replica runs the relay, so the claim query in the examples is required."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "2. Separate worker service."
      }), " The same relay code runs as its own deployment that only reads the outbox table and publishes. The API replicas handle requests, and the worker replicas handle publishing. You can scale the two independently, and a publishing problem does not slow the API. Several worker replicas still need ", createVNode(_components.code, {
        children: "SKIP LOCKED"
      }), ". The worker needs database access to the outbox table, so give it a database user that can read and update that table and nothing else."]
    }), "\n", createVNode(_components.p, {
      children: [createVNode(_components.strong, {
        children: "3. Pull API exposed by the owning service."
      }), " Instead of pushing to a broker, the service exposes an endpoint that consumers call to read new events, for example ", createVNode(_components.code, {
        children: "GET /outbox?after=1042&limit=100"
      }), ". Each consumer stores the last ", createVNode(_components.code, {
        children: "seq"
      }), " it has processed and asks for the next page. This suits consumers that cannot reach your broker, such as another team’s service or a partner outside your network. It has its own trade-offs:"]
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The read position moves to the consumer."
        }), " Each consumer keeps its own ", createVNode(_components.code, {
          children: "seq"
        }), " cursor, so one consumer cannot mark a row as published for all of them. Keep rows until the retention period has passed, instead of deleting them after one read."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: ["Reads come back in ", createVNode(_components.code, {
            children: "seq"
          }), " order."]
        }), " A single consumer receives each order’s events in sequence, so the claim query is not needed. Run one poller per consumer. Two pollers sharing one cursor can race, and events can be processed twice."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The endpoint is a public contract."
        }), " It needs authentication, a maximum page size, and an agreed event format."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Polling load lands on the owning service’s database."
        }), " Index ", createVNode(_components.code, {
          children: "seq"
        }), ", cap the page size, and watch the query cost."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The choice does not change the outbox table or the event format. Start with the in-process scheduler. Move to a separate worker when publishing needs to scale or be isolated from the service. Use a pull API when consumers cannot share your broker."
    }), "\n", createVNode(_components.h2, {
      id: "tools-and-frameworks",
      children: "Tools and frameworks"
    }), "\n", createVNode(_components.p, {
      children: "You do not have to build the outbox from scratch. Several tools provide the table, the relay, or both. The pattern stays the same. The tool decides who writes the rows and who publishes them."
    }), "\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n\n", createVNode(_components.table, {
      children: [createVNode(_components.thead, {
        children: createVNode(_components.tr, {
          children: [createVNode(_components.th, {
            children: "Tool"
          }), createVNode(_components.th, {
            children: "Stack"
          }), createVNode(_components.th, {
            children: "What it provides"
          }), createVNode(_components.th, {
            children: "Keep in mind"
          })]
        })
      }), createVNode(_components.tbody, {
        children: [createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "Debezium"
            }), " with the Outbox Event Router"]
          }), createVNode(_components.td, {
            children: "Java, Kafka Connect, any database Debezium supports"
          }), createVNode(_components.td, {
            children: "Change data capture on the outbox table, with a router that turns each row into a topic message"
          }), createVNode(_components.td, {
            children: "Needs Kafka Connect and database log access. This is the CDC option from the table above."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "MassTransit"
            }), " transactional outbox"]
          }), createVNode(_components.td, {
            children: ".NET, EF Core"
          }), createVNode(_components.td, {
            children: "Stores outgoing messages in the same database transaction as your changes and delivers them with a background delivery service"
          }), createVNode(_components.td, {
            children: "Tied to MassTransit’s messaging model. Check how it handles ordering for your broker."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "NServiceBus"
            }), " outbox"]
          }), createVNode(_components.td, {
            children: ".NET"
          }), createVNode(_components.td, {
            children: "The same idea: messages are stored with the business change and dispatched after commit, with deduplication on the receiving side"
          }), createVNode(_components.td, {
            children: "A commercial license applies to some editions. Check the current terms."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: [createVNode(_components.strong, {
              children: "Spring Modulith"
            }), " event publication registry"]
          }), createVNode(_components.td, {
            children: "Java, Spring"
          }), createVNode(_components.td, {
            children: "Records each event in the database within the same transaction and republishes events that never completed, for example after a crash"
          }), createVNode(_components.td, {
            children: "Designed for events inside a modular monolith, and it can be combined with a broker. Review its delivery model before using it across services."
          })]
        }), createVNode(_components.tr, {
          children: [createVNode(_components.td, {
            children: createVNode(_components.strong, {
              children: "Eventuate Tram"
            })
          }), createVNode(_components.td, {
            children: "Java, Spring"
          }), createVNode(_components.td, {
            children: "A transactional messaging library with an outbox and a relay built in"
          }), createVNode(_components.td, {
            children: "Another framework to learn and operate. Check that it fits your broker and your team’s skills."
          })]
        })]
      })]
    }), "\n", createVNode(_components.p, {
      children: "These tools are mature, and using one is often the right choice. Use a framework when your stack already has one and its delivery guarantees match your needs. Build the relay yourself when you need control over batching, ordering or monitoring, or when you are learning how the pattern works."
    }), "\n", createVNode(_components.h2, {
      id: "use-cases",
      children: "Use cases"
    }), "\n", createVNode(_components.p, {
      children: "The outbox pattern fits wherever a service must change its own data and tell other systems about it, and a lost or inconsistent event would cause a real problem."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Order and payment flows."
        }), " An order is saved, and events such as ", createVNode(_components.code, {
          children: "OrderPlaced"
        }), ", ", createVNode(_components.code, {
          children: "PaymentRequested"
        }), " and ", createVNode(_components.code, {
          children: "OrderCancelled"
        }), " drive inventory, payment and shipping. A lost event leaves a paid order that never ships, which is the failure this pattern prevents."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Microservices that share data through events."
        }), " Each service owns its data and publishes changes. Other services keep local copies or caches up to date without calling the owner on every request."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Sagas and long-running workflows."
        }), " A saga step writes its state and the command for the next step in one transaction. The outbox makes sure the next step is always requested, even after a crash."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Search indexes, caches and analytics."
        }), " When a product changes, an event updates the search index and the cache. The outbox keeps these in step with the source, so the indexes do not drift over time."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Sending notifications and webhooks."
        }), " An email, SMS or webhook should go out only after the business change is committed. Writing the notification to the outbox means it is sent if and only if the change was saved."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Integrating with systems you do not control."
        }), " A legacy application can write to the outbox table as part of its normal transaction, and a relay can publish those events to a modern broker without changing the legacy code’s transaction handling."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "operational-concerns",
      children: "Operational concerns"
    }), "\n", createVNode(_components.p, {
      children: "The pattern is simple to explain, but a few things need attention in production."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "The outbox table grows."
          }), " Published rows are not needed for delivery. Delete or archive them on a schedule:"]
        }), "\n", createVNode(_components.div, {
          class: "expressive-code",
          children: createVNode(_components.figure, {
            class: "frame",
            children: [createVNode(_components.figcaption, {
              class: "header"
            }), createVNode(_components.pre, {
              "data-language": "sql",
              children: createVNode(_components.code, {
                children: createVNode(_components.div, {
                  class: "ec-line",
                  children: createVNode(_components.div, {
                    class: "code",
                    children: [createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "DELETE"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "FROM"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " outbox_events "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "WHERE"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "status"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "="
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#9ECBFF",
                        "--1": "#032F62"
                      },
                      children: "'PUBLISHED'"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "AND"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " published_at "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "<"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " timezone("
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#9ECBFF",
                        "--1": "#032F62"
                      },
                      children: "'UTC'"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: ", "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "now"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: "()) "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#F97583",
                        "--1": "#BF3441"
                      },
                      children: "-"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: " INTERVAL "
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#9ECBFF",
                        "--1": "#032F62"
                      },
                      children: "'7 days'"
                    }), createVNode(_components.span, {
                      style: {
                        "--0": "#E1E4E8",
                        "--1": "#24292E"
                      },
                      children: ";"
                    })]
                  })
                })
              })
            }), createVNode(_components.div, {
              class: "copy",
              children: [createVNode(_components.div, {
                "aria-live": "polite"
              }), createVNode(_components.button, {
                title: "Copy to clipboard",
                "data-copied": "Copied!",
                "data-code": "DELETE FROM outbox_events WHERE status = 'PUBLISHED' AND published_at < timezone('UTC', now()) - INTERVAL '7 days';",
                children: createVNode(_components.div, {})
              })]
            })]
          })
        }), "\n", createVNode(_components.p, {
          children: "Keep enough history for replay and debugging, and make the retention period a setting."
        }), "\n"]
      }), "\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "Run the relay on every node."
          }), " A cluster of ten nodes can all run the relay. ", createVNode(_components.code, {
            children: "FOR UPDATE SKIP LOCKED"
          }), " makes each node claim its own batch, so a row is being published by at most one node at a time. If a node crashes, its locks are released when its connection closes, and the other nodes pick up its unpublished rows on their next run. A crash after the broker accepts a message but before the commit can still cause a duplicate, which is why consumers must be idempotent. Test with several nodes running at once, and watch for lock waits in the database."]
        }), "\n"]
      }), "\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "Monitor the lag and the failures."
          }), " Track the age of the oldest ", createVNode(_components.code, {
            children: "PENDING"
          }), " row. If it keeps growing, the relay is stuck, the broker is down, or the batch is too small for the write rate. Also alert on any ", createVNode(_components.code, {
            children: "FAILED"
          }), " rows. A growing lag or a failed row is the first sign of this pattern going wrong."]
        }), "\n"]
      }), "\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "Version the event contract."
          }), " Consumers depend on the payload. Add fields rather than renaming or removing them, and publish a new version of the event type for breaking changes."]
        }), "\n"]
      }), "\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "Keep payloads small."
          }), " Put the IDs and the facts that changed into the event. Put large documents in storage and reference them by URL. Large rows slow down the outbox and the broker."]
        }), "\n"]
      }), "\n", createVNode(_components.li, {
        children: ["\n", createVNode(_components.p, {
          children: [createVNode(_components.strong, {
            children: "Test the failure paths."
          }), " Write tests that stop the broker, kill the relay between publish and mark, and check that events are delivered once or more and never lost."]
        }), "\n"]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "when-not-to-use-it",
      children: "When not to use it"
    }), "\n", createVNode(_components.p, {
      children: "The pattern adds a table, a background process and a consumer-side rule. It is not always worth that cost."
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "The write does not need to reach another system."
        }), " If a service only changes its own data and no other service cares, the outbox adds complexity for nothing."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Losing an event is acceptable."
        }), " A metrics counter or a non-critical log can tolerate loss, and a fire-and-forget publish is simpler."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "You need synchronous answers."
        }), " If the caller must know right away whether the downstream system accepted the change, an asynchronous event is the wrong tool. Use a direct call, and handle its failures explicitly."]
      }), "\n", createVNode(_components.li, {
        children: [createVNode(_components.strong, {
          children: "Your database cannot run the transaction."
        }), " If the data and the event live in different stores with no shared transaction, the outbox cannot be applied as described. You then need a different design, such as an event-sourced store where the events are the primary record."]
      }), "\n"]
    }), "\n", createVNode(_components.h2, {
      id: "summary",
      children: "Summary"
    }), "\n", createVNode(_components.ul, {
      children: ["\n", createVNode(_components.li, {
        children: ["A ", createVNode(_components.strong, {
          children: "dual write"
        }), " (saving to a database and then publishing to a broker) can lose data or create events for changes that never happened, and it cannot be made atomic without fragile distributed transactions."]
      }), "\n", createVNode(_components.li, {
        children: ["The ", createVNode(_components.strong, {
          children: "transactional outbox"
        }), " writes the event to a table in the same database, in the same transaction as the business change. A relay publishes the rows afterwards and marks each one only after the broker confirms it."]
      }), "\n", createVNode(_components.li, {
        children: ["Delivery is ", createVNode(_components.strong, {
          children: "at least once"
        }), ", so consumers must be idempotent. Store processed event IDs in the same transaction as the business change."]
      }), "\n", createVNode(_components.li, {
        children: ["Frameworks such as ", createVNode(_components.strong, {
          children: "Debezium"
        }), ", ", createVNode(_components.strong, {
          children: "MassTransit"
        }), ", ", createVNode(_components.strong, {
          children: "NServiceBus"
        }), " and ", createVNode(_components.strong, {
          children: "Spring Modulith"
        }), " provide an outbox ready-made."]
      }), "\n", createVNode(_components.li, {
        children: ["The relay can run as a ", createVNode(_components.strong, {
          children: "scheduler inside each service"
        }), ", as a ", createVNode(_components.strong, {
          children: "separate worker service"
        }), ", or as a ", createVNode(_components.strong, {
          children: "pull API"
        }), " that consumers call. The outbox table and the event format stay the same in all three."]
      }), "\n", createVNode(_components.li, {
        children: ["Start with a ", createVNode(_components.strong, {
          children: "polling relay"
        }), ", and run it on every node. Each node claims rows with ", createVNode(_components.code, {
          children: "FOR UPDATE SKIP LOCKED"
        }), ", so no row is published by two nodes at once. The claim query publishes only the earliest unpublished event per order, so order holds across nodes too. Move to change data capture if latency or load demands it."]
      }), "\n", createVNode(_components.li, {
        children: ["Watch the ", createVNode(_components.strong, {
          children: "outbox lag"
        }), ", the ", createVNode(_components.strong, {
          children: "number of FAILED rows"
        }), " and the table size. All three are easy to neglect and all three cause trouble when ignored."]
      }), "\n"]
    }), "\n", createVNode(_components.p, {
      children: "The pattern costs one table and one background process. In return, a change to your data and the event that describes it are always saved together, and a broker outage delays events rather than losing them."
    })]
  });
}
function MDXContent(props = {}) {
  const {wrapper: MDXLayout} = props.components || ({});
  return MDXLayout ? createVNode(MDXLayout, {
    ...props,
    children: createVNode(_createMdxContent, {
      ...props
    })
  }) : _createMdxContent(props);
}

const url = "src/content/blog/transactional-outbox-pattern.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/transactional-outbox-pattern.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/transactional-outbox-pattern.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, examples, file, frontmatter, getHeadings, url };
