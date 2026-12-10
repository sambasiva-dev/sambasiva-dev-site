import { d as createAstro, c as createComponent, m as maybeRenderHead, b as addAttribute, f as renderSlot, a as renderTemplate, e as renderScript, r as renderComponent } from './astro/server-Cw8o-LKw.js';
import 'piccolore';
import 'clsx';
/* empty css                        */

const patternCategories = ["Resilience", "Data Consistency", "Scale & Traffic", "Messaging"];
const systemPatterns = [
  {
    slug: "circuit-breaker",
    title: "Circuit Breaker",
    category: "Resilience",
    summary: "Stop calling a failing dependency so its failures do not take down every caller.",
    problem: {
      title: "One slow dependency takes down the whole system",
      scenario: "The checkout service calls a payment service on every order. The payment service starts timing out. Each checkout request now waits for a timeout, threads pile up, and the checkout service runs out of capacity even though it is healthy.",
      points: [
        "Callers keep sending requests to a service that is already failing.",
        "Each failed call holds a thread or connection until its timeout expires.",
        "The failure spreads upstream, so unrelated features stop working too.",
        "The struggling service gets no room to recover because it is still under full load."
      ]
    },
    solution: {
      intro: "A circuit breaker sits between the caller and the dependency. It watches recent results and moves through three states.",
      points: [
        "**Closed:** calls pass through normally. Failures are counted in a sliding window.",
        "**Open:** once the failure rate crosses a threshold, calls fail immediately without reaching the dependency.",
        "**Half-open:** after a wait period, a few trial calls are allowed. If they succeed, the breaker closes. If they fail, it opens again.",
        'A fallback response (cached data, a default, or a "pending" status) lets the caller degrade gracefully instead of failing outright.'
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Service
public class PaymentClient {

    private final RestClient restClient;

    public PaymentClient(RestClient restClient) {
        this.restClient = restClient;
    }

    @CircuitBreaker(name = "payment", fallbackMethod = "chargeFallback")
    public PaymentResponse charge(PaymentRequest request) {
        return restClient.post()
                .uri("/payments")
                .body(request)
                .retrieve()
                .body(PaymentResponse.class);
    }

    // Runs when the breaker is open or the call fails.
    PaymentResponse chargeFallback(PaymentRequest request, Throwable cause) {
        return PaymentResponse.pending(request.orderId());
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `resilience4j:
  circuitbreaker:
    instances:
      payment:
        slidingWindowSize: 20
        failureRateThreshold: 50
        waitDurationInOpenState: 30s
        permittedNumberOfCallsInHalfOpenState: 3`
      }
    ],
    tradeoffs: [
      "Adds configuration to tune: window size, failure threshold, and wait time all need values that match real traffic.",
      'Fallbacks need a product decision. A "pending" payment is only acceptable if the business can handle it later.',
      "Breaker state is usually per instance, so each node learns about failures separately unless you share state."
    ],
    avoidWhen: [
      "The call is local and cannot fail partially, such as an in-memory computation.",
      "Failures are rare and the dependency has no reasonable fallback, so the breaker would only hide errors."
    ],
    related: [
      { href: "/blog/load-balancer-basics/", label: "Load balancer basics" },
      { href: "/blog/kong-plugin-engineering/", label: "Kong plugin engineering" }
    ]
  },
  {
    slug: "retry-with-backoff",
    title: "Retry with Backoff and Jitter",
    category: "Resilience",
    summary: "Retry only transient failures, wait longer each time, and randomise the wait so clients do not retry in lockstep.",
    problem: {
      title: "A brief blip turns into an outage",
      scenario: "The checkout service calls inventory. A short deploy causes a few 503 responses. Checkout retries immediately, three times, from every instance at once. The retries land on a service that is still recovering, and they fail too.",
      points: [
        "Retries sent straight away hit the service before it has recovered.",
        "Every client retrying on the same schedule creates a thundering herd: a spike at each retry time.",
        "Retrying errors that cannot succeed, such as a 400 for bad input, only adds load.",
        "Without a cap, a retry loop can hold a thread far longer than the user will wait."
      ]
    },
    solution: {
      intro: "Retry only errors that may succeed later, wait exponentially longer between attempts, add random jitter to each wait, and stop after a fixed number of attempts or a total time budget.",
      points: [
        "**Classify:** retry timeouts, 503, 429 and connection resets. Do not retry 4xx errors that describe bad input.",
        "**Back off:** wait 500 ms, then 1 s, then 2 s. Each wait is longer than the last, which gives the service room to recover.",
        "**Add jitter:** randomise each wait (for example by ±50%) so retries spread across a window instead of landing at one moment.",
        "**Cap it:** limit attempts and total time, then fail or fall back. Pair with a circuit breaker so a dead service is not retried at all."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Service
public class InventoryClient {

    private final RestClient restClient;

    public InventoryClient(RestClient restClient) {
        this.restClient = restClient;
    }

    @Retry(name = "inventory", fallbackMethod = "reserveFallback")
    public Reservation reserve(ReserveRequest request) {
        return restClient.post()
                .uri("/reservations")
                .body(request)
                .retrieve()
                .body(Reservation.class);
    }

    // Runs after the last attempt fails.
    Reservation reserveFallback(ReserveRequest request, Throwable cause) {
        return Reservation.deferred(request.orderId());
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `resilience4j:
  retry:
    instances:
      inventory:
        maxAttempts: 4
        waitDuration: 500ms
        enableExponentialBackoff: true
        exponentialBackoffMultiplier: 2
        enableRandomizedWait: true
        randomizedWaitFactor: 0.5
        retryExceptions:
          - org.springframework.web.client.HttpServerErrorException
          - org.springframework.web.client.ResourceAccessException
        ignoreExceptions:
          - org.springframework.web.client.HttpClientErrorException`
      }
    ],
    tradeoffs: [
      "Retries add load during a real outage. Keep attempts low and pair them with a circuit breaker.",
      "Retried calls must be idempotent. A retried payment without an idempotency key can charge twice.",
      "Latency grows with each attempt, so the total time budget matters as much as the attempt count."
    ],
    avoidWhen: [
      "The operation is not idempotent and the downstream API has no idempotency key.",
      "The failure is a validation or authorisation error. Retrying will not change the result.",
      "The caller has already used its time budget, so another attempt would only be a late failure."
    ],
    related: [
      { href: "/patterns/circuit-breaker/", label: "Circuit breaker" },
      { href: "/patterns/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "bulkhead",
    title: "Bulkhead",
    category: "Resilience",
    summary: "Give each dependency or workload its own resource pool, so one slow part cannot consume what everything else needs.",
    problem: {
      title: "One slow report starves checkout",
      scenario: "The application uses one shared pool of eight threads. Nightly report queries against a slow reporting database start taking 20 seconds each. Their threads stay busy, so checkout requests, which only need the payment API, wait in the queue and time out.",
      points: [
        "Resources are shared by default, so one slow dependency can consume all of them.",
        "Healthy endpoints fail because the failing one holds the common resource.",
        "Queues grow without bound, and latency spikes spread through the whole service.",
        "A restart clears the pool but not the cause."
      ]
    },
    solution: {
      intro: "Split the shared resource into separate pools, one per dependency or workload class. A full pool rejects new work immediately, so the damage stays inside its compartment.",
      points: [
        "**Partition:** give checkout and reporting separate thread or connection pools, sized for their traffic.",
        "**Reject fast:** when a pool is full, fail or queue only that caller. Do not block it waiting for a slot.",
        '**Degrade on purpose:** reports can return "queued, check later" while checkout keeps working.',
        "**Size from load:** start from peak concurrency and expected latency, then set the limit with some headroom."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Service
public class ReportService {

    private final ReportQueryRepository repository;

    public ReportService(ReportQueryRepository repository) {
        this.repository = repository;
    }

    // At most five report queries run at once. Extra calls fail immediately.
    @Bulkhead(name = "reports", fallbackMethod = "reportsBusy")
    public ReportResponse generate(ReportRequest request) {
        return repository.runSalesReport(request);
    }

    ReportResponse reportsBusy(ReportRequest request, Throwable cause) {
        return ReportResponse.queued(request.reportId());
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `resilience4j:
  bulkhead:
    instances:
      reports:
        maxConcurrentCalls: 5
        maxWaitDuration: 0`
      }
    ],
    tradeoffs: [
      "Reserved pools sit idle when their workload is quiet, while another pool may be overloaded.",
      "Sizing is guesswork until you measure. Wrong numbers either waste capacity or reject good traffic.",
      "More pools mean more configuration and more metrics to watch."
    ],
    avoidWhen: [
      "The service has one dependency and one workload, so there is nothing to isolate.",
      "The work is CPU-bound in a single process. A separate pool does not add capacity."
    ],
    related: [{ href: "/patterns/circuit-breaker/", label: "Circuit breaker" }]
  },
  {
    slug: "transactional-outbox",
    title: "Transactional Outbox",
    category: "Data Consistency",
    summary: "Save the change and its event in one database transaction, then publish the event from a table, so the two can never disagree.",
    problem: {
      title: "Writing to a database and a broker is two writes",
      scenario: "An order service saves the order, then publishes OrderPlaced to Kafka. The database commit succeeds, but the process crashes before the publish. The order exists, the event never leaves, and inventory and email never react. Swapping the two steps only moves the failure.",
      points: [
        "A database and a message broker cannot share one transaction in practice.",
        "A crash between the two writes either loses the event or publishes one for an order that was never saved.",
        "Retry logic in the service cannot tell whether the first write already happened."
      ]
    },
    solution: {
      intro: "Write the event to an outbox table in the same transaction as the business data. A separate relay reads unpublished rows, sends them to the broker, and marks them as published.",
      points: [
        "**One commit:** the order row and the outbox row are saved together, or neither is.",
        "**Relay:** a poller, or a change-data-capture tool such as Debezium, reads pending rows and publishes them in order.",
        "**Mark after the ack:** set published_at only after the broker confirms. A crash causes a resend, not a loss.",
        "**Consumers deduplicate:** delivery is at least once, so consumers must tolerate duplicates."
      ]
    },
    code: [
      {
        label: "Write side",
        language: "java",
        code: `@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final OutboxRepository outboxRepository;
    private final ObjectMapper objectMapper;

    public OrderService(OrderRepository orderRepository,
                        OutboxRepository outboxRepository,
                        ObjectMapper objectMapper) {
        this.orderRepository = orderRepository;
        this.outboxRepository = outboxRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Order placeOrder(OrderRequest request) {
        Order order = orderRepository.save(Order.from(request));
        String payload = toJson(OrderPlaced.from(order));
        outboxRepository.save(new OutboxEvent("Order", order.getId(), "OrderPlaced", payload));
        return order; // both rows commit together, or neither does
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialise event", e);
        }
    }
}`
      },
      {
        label: "Relay",
        language: "java",
        code: `@Component
public class OutboxRelay {

    private final OutboxRepository outboxRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    public OutboxRelay(OutboxRepository outboxRepository,
                       KafkaTemplate<String, String> kafkaTemplate) {
        this.outboxRepository = outboxRepository;
        this.kafkaTemplate = kafkaTemplate;
    }

    @Scheduled(fixedDelay = 500)
    @Transactional(rollbackFor = Exception.class)
    public void publishPending() throws Exception {
        for (OutboxEvent event : outboxRepository.findTop100ByPublishedAtIsNullOrderByIdAsc()) {
            // Wait for the broker to confirm before marking the row.
            kafkaTemplate.send("orders.events", event.getAggregateId(), event.getPayload()).get();
            event.markPublished(Instant.now());
        }
    }
}`
      }
    ],
    tradeoffs: [
      "Delivery is at least once, so every consumer must be idempotent.",
      "Polling adds latency and load. Change-data-capture removes the polling but adds infrastructure.",
      "The outbox table grows. Archive or delete published rows on a schedule."
    ],
    avoidWhen: [
      "The event store is the database itself, as with event sourcing, so there is no second write.",
      "The operation publishes no event and no second system needs to stay in step."
    ],
    related: [
      { href: "/blog/transactional-outbox-pattern/", label: "Transactional outbox pattern (article)" },
      { href: "/patterns/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "saga",
    title: "Saga",
    category: "Data Consistency",
    summary: "Run a business process as a chain of local transactions, and undo the finished steps with compensating actions when a later step fails.",
    problem: {
      title: "A checkout spans three services with no shared transaction",
      scenario: "Placing an order reserves stock, charges the card and schedules shipping. Each service owns its own database. Shipping rejects the address after the card has been charged. Nothing refunds the payment, so the customer pays for an order that will never ship.",
      points: [
        "Two-phase commit across services is slow, fragile, and often unsupported by the tools in use.",
        "Each step commits locally, so a failure part way leaves partial state visible.",
        "Retrying the whole process can repeat steps that already succeeded."
      ]
    },
    solution: {
      intro: "Model the process as a saga. Each step is a local transaction with a compensating action that undoes it. If a step fails, the saga runs the compensations for the completed steps in reverse order.",
      points: [
        "**Local steps:** reserve stock, charge payment, schedule shipping. Each one commits in its own service.",
        "**Compensations:** release stock, refund payment. Each is a business action, not a database rollback.",
        "**Orchestrate:** one coordinator owns the sequence. In production it persists its progress so it can resume after a crash.",
        "**Accept eventual consistency:** between steps the system is in an intermediate state, so design the UI and support tools around that."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `public class OrderSaga {

    private final InventoryClient inventory;
    private final PaymentClient payment;
    private final ShippingClient shipping;

    public OrderSaga(InventoryClient inventory, PaymentClient payment, ShippingClient shipping) {
        this.inventory = inventory;
        this.payment = payment;
        this.shipping = shipping;
    }

    public void execute(Order order) {
        Deque<Runnable> compensations = new ArrayDeque<>();
        try {
            inventory.reserve(order);
            compensations.push(() -> inventory.release(order));

            payment.charge(order);
            compensations.push(() -> payment.refund(order));

            shipping.schedule(order);
        } catch (RuntimeException failure) {
            // Undo completed steps in reverse order.
            while (!compensations.isEmpty()) {
                compensations.pop().run();
            }
            throw new OrderFailedException(order.getId(), failure);
        }
    }
}`
      }
    ],
    tradeoffs: [
      'Users see intermediate states such as "payment taken, shipping pending". Design the UI and support tools around them.',
      "Compensations are business actions and cannot always be perfect. A parcel that has shipped cannot be un-shipped.",
      "Compensations can fail too. They need retries, idempotency, and an alert path."
    ],
    avoidWhen: [
      "All the data lives in one database, so a local transaction already gives atomicity.",
      "The process has no sensible undo. Redesign the steps first, or accept a manual process."
    ],
    related: [
      { href: "/patterns/transactional-outbox/", label: "Transactional outbox" },
      { href: "/patterns/idempotent-consumer/", label: "Idempotent consumer" }
    ]
  },
  {
    slug: "idempotent-consumer",
    title: "Idempotent Consumer",
    category: "Data Consistency",
    summary: "Make processing the same message twice produce the same result as processing it once.",
    problem: {
      title: "The same message arrives twice",
      scenario: "A payment service consumes PaymentRequested from a broker. It applies the debit, then the ack is lost in a network blip. The broker redelivers the message, and the customer is debited twice.",
      points: [
        "Brokers and HTTP retries usually guarantee at-least-once delivery, not exactly-once.",
        "Redelivery is normal after timeouts, consumer rebalances and crashes.",
        "Side effects such as debits, emails and shipments are not safe to repeat."
      ]
    },
    solution: {
      intro: "Give every message a unique ID. Before applying the effect, check whether that ID was already processed. Record the ID in the same transaction as the effect, so the two stay in step.",
      points: [
        "**Message ID:** the producer sets a unique ID, such as the order ID plus the event type.",
        "**Check and record:** look the ID up in a processed table. If it exists, return without side effects.",
        "**Same transaction:** write the effect and the processed ID together. A crash before commit means a clean retry.",
        "**Pass keys outward:** when calling an external API, send the same ID as its idempotency key."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Component
public class PaymentRequestedListener {

    private final ProcessedMessageRepository processedRepository;
    private final LedgerService ledger;

    public PaymentRequestedListener(ProcessedMessageRepository processedRepository,
                                    LedgerService ledger) {
        this.processedRepository = processedRepository;
        this.ledger = ledger;
    }

    @KafkaListener(topics = "payments.requested")
    @Transactional
    public void handle(PaymentRequested event) {
        if (processedRepository.existsById(event.messageId())) {
            return; // already applied; the broker redelivered it
        }
        ledger.post(event.accountId(), event.amount());
        // The primary key stops a concurrent duplicate from committing too.
        processedRepository.save(new ProcessedMessage(event.messageId()));
    }
}`
      }
    ],
    tradeoffs: [
      "The processed-ID table grows. Prune IDs older than the redelivery window.",
      "This works best when the effect and the ID live in one database. External effects need the provider to honour idempotency keys.",
      "Concurrent duplicates are stopped by a unique constraint on the ID, not by the existence check alone."
    ],
    avoidWhen: [
      'The operation is naturally idempotent, such as "set status to shipped".',
      "Your broker already gives end-to-end exactly-once processing for this use case, and you have verified it."
    ],
    related: [
      { href: "/patterns/transactional-outbox/", label: "Transactional outbox" },
      { href: "/patterns/saga/", label: "Saga" }
    ]
  },
  {
    slug: "cache-aside",
    title: "Cache-Aside",
    category: "Scale & Traffic",
    summary: "Read from the cache first, load from the database on a miss, and delete the cache key on every write.",
    problem: {
      title: "The same hot rows overload the database",
      scenario: "A product page reads product 42 about 4,000 times a minute. Every read goes to the database, which is now at 90% CPU. Indexes help a little, but the read volume keeps growing.",
      points: [
        "Hot data is read far more often than it changes, so most database work repeats the same answer.",
        "Writing to the cache on every update risks races that leave stale or missing values.",
        "A cache is a second source of truth, and the two can drift apart."
      ]
    },
    solution: {
      intro: "The application owns the cache. Reads check the cache first and load from the database on a miss, then store the result with a time to live. Writes update the database, then delete the cache key.",
      points: [
        "**Read path:** a hit returns immediately. A miss loads from the database and sets the key with a TTL.",
        "**Write path:** update the database first, then delete the key. The next read reloads the new value.",
        "**Bound staleness:** the TTL caps how long a missed invalidation can live.",
        "**Protect the database:** coalesce concurrent misses for hot keys, so an expiring key does not cause a stampede."
      ]
    },
    code: [
      {
        label: "Java / Spring Boot",
        language: "java",
        code: `@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // Miss: load from the database and store in Redis. Hit: return from Redis.
    @Cacheable(value = "products", key = "#id")
    public Product getProduct(String id) {
        return productRepository.findById(id).orElseThrow();
    }

    // Write to the database first, then drop the cached copy.
    @CacheEvict(value = "products", key = "#product.id")
    public Product updateProduct(Product product) {
        return productRepository.save(product);
    }
}`
      },
      {
        label: "application.yml",
        language: "yaml",
        code: `spring:
  cache:
    type: redis
    redis:
      time-to-live: 10m`
      }
    ],
    tradeoffs: [
      "Readers can see a value up to one TTL old if an invalidation fails.",
      "A popular key expiring at once sends a burst of misses to the database, which is a stampede.",
      "The cache is another moving part to run, monitor and size."
    ],
    avoidWhen: [
      "The data must be read-your-writes consistent, such as a balance the user has just changed.",
      "The database already answers the query in a few milliseconds and the load is low."
    ]
  },
  {
    slug: "rate-limiter",
    title: "Rate Limiter",
    category: "Scale & Traffic",
    summary: "Cap how many requests each client can make, allow short bursts, and reject the excess quickly so the rest of the system stays healthy.",
    problem: {
      title: "One client floods the API",
      scenario: "A partner integration has a retry bug and sends 2,000 search requests a second. The search service runs out of database connections, and every other client sees slow responses or errors.",
      points: [
        "Without limits, one client can use capacity that belongs to everyone.",
        "Overload spreads: slow requests hold resources, and the timeouts cause more retries.",
        "Paid third-party quotas can be used up in minutes."
      ]
    },
    solution: {
      intro: "Track each client’s budget with a token bucket. Each request spends a token, and tokens refill at a steady rate up to a capacity. A request with no token gets 429 Too Many Requests with a Retry-After header.",
      points: [
        "**Bucket per client:** the key is an API key, user ID or IP address, depending on the trust model.",
        "**Burst and rate:** the capacity allows short bursts, and the refill rate sets the sustained limit.",
        "**Reject early:** answer 429 at the edge, before the request reaches the expensive parts of the system.",
        "**Share the state:** with several instances, keep the counters in a shared store such as Redis, or accept per-instance limits."
      ]
    },
    code: [
      {
        label: "Java / Bucket4j",
        language: "java",
        code: `@RestController
@RequestMapping("/search")
public class SearchController {

    private final SearchService searchService;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping
    public ResponseEntity<SearchResults> search(@RequestHeader("X-Api-Key") String apiKey,
                                                @RequestParam String query) {
        Bucket bucket = buckets.computeIfAbsent(apiKey, key -> Bucket.builder()
                .addLimit(Bandwidth.builder()
                        .capacity(20)
                        .refillGreedy(10, Duration.ofSeconds(1))
                        .build())
                .build());

        if (!bucket.tryConsume(1)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header("Retry-After", "1")
                    .build();
        }
        return ResponseEntity.ok(searchService.search(query));
    }
}`
      }
    ],
    tradeoffs: [
      "The map of buckets grows with every client. Evict idle keys, or use a bounded cache.",
      "With per-instance buckets, N nodes allow N times the limit unless the state is shared.",
      "Clients must honour Retry-After, or they will be rejected over and over. Limits also need product input."
    ],
    avoidWhen: [
      "Internal batch jobs that must finish. Throttling only delays their work.",
      "Traffic is far below capacity, so the extra code is not earning its keep."
    ]
  },
  {
    slug: "dead-letter-queue",
    title: "Dead-Letter Queue",
    category: "Messaging",
    summary: "Move messages that keep failing out of the main flow into a separate queue, so one bad message cannot block everything behind it.",
    problem: {
      title: "One poison message blocks the whole partition",
      scenario: "Message P-7 has a payload the consumer cannot parse. Each attempt fails, and the broker redelivers it forever. Every message behind it in the same partition waits, and consumer lag keeps growing.",
      points: [
        "A message that always fails is a poison message, and endless retries stall the queue.",
        "Dropping failed messages silently loses data.",
        "Engineers need the message and the error to investigate, not just a line in a log."
      ]
    },
    solution: {
      intro: "After a bounded number of attempts, publish the failed message to a dead-letter topic or queue, along with the error and the original metadata. The main consumer moves on. Engineers inspect the dead-letter queue, fix the cause, and replay the messages.",
      points: [
        "**Bounded retries:** retry a few times with a short backoff to catch transient faults.",
        "**Park with context:** the dead-letter record keeps the payload, headers, exception and attempt count.",
        "**Alert and own it:** a growing dead-letter queue is an incident. Give it an owner, a dashboard and an alert.",
        "**Replay safely:** after a fix, move the messages back to the main topic. Consumers must be idempotent."
      ]
    },
    code: [
      {
        label: "Java / Spring Kafka",
        language: "java",
        code: `@Configuration
public class KafkaErrorConfig {

    @Bean
    public DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<Object, Object> template) {
        // After three retries, send the record to "<topic>-dlt" with error headers.
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template);
        return new DefaultErrorHandler(recoverer, new FixedBackOff(1000L, 3L));
    }
}`
      }
    ],
    tradeoffs: [
      "Replays change the order. A replayed message can arrive after newer messages for the same key.",
      "The dead-letter queue becomes a dumping ground unless someone watches it. Alert on its depth.",
      "Deserialisation failures happen before the listener runs, so they need an ErrorHandlingDeserializer."
    ],
    avoidWhen: [
      "Failures are always transient, and retrying until success is acceptable.",
      "No one will look at the dead-letter queue. Parking messages there only hides the problem."
    ],
    related: [
      { href: "/patterns/idempotent-consumer/", label: "Idempotent consumer" },
      { href: "/patterns/transactional-outbox/", label: "Transactional outbox" }
    ]
  }
];
const getPatternBySlug = (slug) => systemPatterns.find((pattern) => pattern.slug === slug);

const $$Astro = createAstro("https://www.sambasiva.dev");
const $$PatternScene = createComponent(($$result, $$props, $$slots) => {
  const Astro2 = $$result.createAstro($$Astro, $$props, $$slots);
  Astro2.self = $$PatternScene;
  const { steps, label } = Astro2.props;
  return renderTemplate`${maybeRenderHead()}<div class="pattern-scene" data-pattern-scene${addAttribute(JSON.stringify(steps), "data-steps")} data-interval="4500" role="group"${addAttribute(label, "aria-label")}> <div class="scene-stage">${renderSlot($$result, $$slots["default"])}</div> <div class="scene-caption" aria-live="polite"> <p class="scene-step-title" data-step-title>${steps[0].title}</p> <p class="scene-step-text" data-step-text>${steps[0].text}</p> </div> <div class="scene-controls"> <button type="button" class="scene-button" data-step-prev aria-label="Previous step">← Prev</button> <button type="button" class="scene-button scene-button-primary" data-step-toggle aria-pressed="true">Pause</button> <button type="button" class="scene-button" data-step-next aria-label="Next step">Next →</button> <ol class="scene-dots" aria-label="Steps"> ${steps.map((step, index) => renderTemplate`<li><button type="button" class="scene-dot"${addAttribute(index, "data-step-dot")}${addAttribute(`Step ${index + 1}: ${step.title}`, "aria-label")}></button></li>`)} </ol> </div> </div> ${renderScript($$result, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PatternScene.astro?astro&type=script&index=0&lang.ts")}`;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/PatternScene.astro", void 0);

const $$CircuitBreakerScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { state: "closed", service: "up", mode: "pass" },
      labels: { state: "CLOSED", hint: "calls flow through", service: "healthy" },
      title: "Normal traffic",
      text: "The breaker forwards each call to the payment service and records every result."
    },
    {
      attrs: { service: "down", mode: "fail-service" },
      labels: { service: "timing out" },
      title: "Failures begin",
      text: "The payment service starts timing out. The breaker counts each failure in its sliding window."
    },
    {
      attrs: { state: "open", mode: "trip" },
      labels: { state: "OPEN", hint: "calls fail fast" },
      title: "Breaker opens",
      text: "The failure rate passes the 50% threshold. The breaker opens and stops sending calls to the service."
    },
    {
      attrs: { mode: "fast-fail" },
      title: "Fail fast",
      text: "Callers get the fallback immediately instead of waiting on timeouts. The struggling service gets room to recover."
    },
    {
      attrs: { state: "half-open", service: "up", mode: "trial" },
      labels: { state: "HALF-OPEN", hint: "trial calls only", service: "healthy" },
      title: "Trial calls",
      text: "After the wait period, a few trial calls reach the service. The service has recovered, so they succeed."
    },
    {
      attrs: { state: "closed", mode: "pass" },
      labels: { state: "CLOSED", hint: "calls flow through" },
      title: "Traffic resumes",
      text: "Trial calls succeeded, so the breaker closes and normal traffic flows again."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated circuit breaker walkthrough", "data-astro-cid-gb2v53du": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 260" role="img" aria-labelledby="cb-title" data-astro-cid-gb2v53du> <title id="cb-title">Circuit breaker between a checkout service and a payment service</title> <line class="wire" x1="190" y1="130" x2="290" y2="130" data-astro-cid-gb2v53du></line> <line class="wire cb-link-out" x1="510" y1="130" x2="610" y2="130" data-astro-cid-gb2v53du></line> <rect x="40" y="90" width="150" height="80" rx="14" data-astro-cid-gb2v53du></rect> <text class="lbl" x="115" y="122" data-astro-cid-gb2v53du>Checkout</text> <text class="sub" x="115" y="146" data-astro-cid-gb2v53du>caller</text> <rect class="cb-breaker" x="290" y="60" width="220" height="140" rx="18" data-astro-cid-gb2v53du></rect> <text class="lbl" x="400" y="98" data-astro-cid-gb2v53du>Circuit breaker</text> <text class="cb-state" x="400" y="128" data-label="state" data-astro-cid-gb2v53du>CLOSED</text> <text class="sub" x="400" y="158" data-label="hint" data-astro-cid-gb2v53du>calls flow through</text> <rect class="cb-service" x="610" y="90" width="150" height="80" rx="14" data-astro-cid-gb2v53du></rect> <text class="lbl" x="685" y="122" data-astro-cid-gb2v53du>Payment</text> <text class="sub" x="685" y="146" data-label="service" data-astro-cid-gb2v53du>healthy</text> <circle class="pk cb-packet" cx="190" cy="130" r="8" data-astro-cid-gb2v53du></circle> <text class="sub cb-fallback" x="400" y="236" data-astro-cid-gb2v53du>fallback: "pending" response</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CircuitBreakerScene.astro", void 0);

const $$RetryWithBackoffScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { a1: "send", a2: "idle", a3: "idle", w1: "idle", w2: "idle", mode: "single" },
      labels: { result: "Attempt 1 sent", wait1: "wait \u2248 1s", wait2: "wait \u2248 2s" },
      title: "A call hits a transient failure",
      text: "The inventory service returns 503 during a brief deploy. The caller retries only errors that might succeed later, such as 503, 429 and timeouts."
    },
    {
      attrs: { a1: "fail", w1: "on" },
      labels: { result: "503 Service Unavailable \xB7 waiting" },
      title: "Wait before the next attempt",
      text: "A 400 for bad input would fail every time, so it is not retried. A 503 is worth another try after a short wait."
    },
    {
      attrs: { w1: "idle", a2: "send" },
      labels: { result: "Attempt 2 sent" },
      title: "Attempt 2 after 1 second",
      text: "The second attempt goes out. The service is still recovering."
    },
    {
      attrs: { a2: "fail", w2: "on" },
      labels: { result: "503 again \xB7 the wait doubles" },
      title: "The wait doubles: 1s, then 2s",
      text: "Each wait is longer than the last, so the caller gives the service more room to recover instead of adding pressure."
    },
    {
      attrs: { w2: "idle", a3: "send" },
      labels: { result: "Attempt 3 sent" },
      title: "Attempt 3 succeeds",
      text: "The service has recovered. The third attempt returns 200, and the caller stops retrying."
    },
    {
      attrs: { a3: "ok" },
      labels: { result: "200 OK \xB7 retries stop" },
      title: "Done after three attempts",
      text: "Backoff and a fixed attempt cap keep the retries bounded. Their total time is what the user waits for."
    },
    {
      attrs: { a1: "idle", a2: "idle", a3: "idle", mode: "herd" },
      labels: { result: "every client retries at the same moment" },
      title: "Without jitter, clients retry together",
      text: "If 200 clients fail at once and all use the same 1s, 2s, 4s schedule, they hit the service in the same instant again. That is a thundering herd."
    },
    {
      attrs: { mode: "jitter" },
      labels: { result: "retries spread across a window" },
      title: "Jitter spreads the retries out",
      text: "A random factor, such as \xB150%, moves each client\u2019s wait. The retries land across a window instead of one spike."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated retry with exponential backoff and jitter", "data-astro-cid-ypo6l7qw": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="rt-title" data-astro-cid-ypo6l7qw> <title id="rt-title">Retries with growing waits, then jitter spreading clients apart</title> <text class="lbl" x="400" y="24" data-label="result" data-astro-cid-ypo6l7qw>Attempt 1 sent</text> <rect x="40" y="40" width="140" height="70" rx="14" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="110" y="82" data-astro-cid-ypo6l7qw>Checkout</text> <rect x="620" y="40" width="140" height="70" rx="14" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="690" y="82" data-astro-cid-ypo6l7qw>Inventory</text> <line class="wire" x1="180" y1="75" x2="620" y2="75" data-astro-cid-ypo6l7qw></line> <circle class="pk rt-pk" cx="180" cy="75" r="7" data-astro-cid-ypo6l7qw></circle> <text class="rt-x" x="596" y="88" data-astro-cid-ypo6l7qw>✕</text> <text class="rt-ok" x="690" y="134" data-astro-cid-ypo6l7qw>✓ 200 OK</text> <g class="rt-attempt rt-a1" data-astro-cid-ypo6l7qw> <rect x="40" y="180" width="130" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="105" y="211" data-astro-cid-ypo6l7qw>Attempt 1</text> </g> <rect class="rt-track" x="180" y="200" width="120" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <rect class="rt-bar rt-w1" x="180" y="200" width="120" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <text class="sub" x="240" y="192" data-label="wait1" data-astro-cid-ypo6l7qw>wait ≈ 1s</text> <g class="rt-attempt rt-a2" data-astro-cid-ypo6l7qw> <rect x="320" y="180" width="130" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="385" y="211" data-astro-cid-ypo6l7qw>Attempt 2</text> </g> <rect class="rt-track" x="460" y="200" width="130" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <rect class="rt-bar rt-w2" x="460" y="200" width="130" height="10" rx="5" data-astro-cid-ypo6l7qw></rect> <text class="sub" x="525" y="192" data-label="wait2" data-astro-cid-ypo6l7qw>wait ≈ 2s</text> <g class="rt-attempt rt-a3" data-astro-cid-ypo6l7qw> <rect x="620" y="180" width="140" height="50" rx="10" data-astro-cid-ypo6l7qw></rect> <text class="lbl" x="690" y="211" data-astro-cid-ypo6l7qw>Attempt 3</text> </g> <g class="rt-clients" data-astro-cid-ypo6l7qw> <text class="sub" x="400" y="252" data-astro-cid-ypo6l7qw>six clients retrying the same failed call</text> <circle class="rt-dot" style="--j: 0" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 1" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 2" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 3" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 4" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <circle class="rt-dot" style="--j: 5" cx="400" cy="276" r="8" data-astro-cid-ypo6l7qw></circle> <text class="sub" x="750" y="296" data-astro-cid-ypo6l7qw>time →</text> </g> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/RetryWithBackoffScene.astro", void 0);

const $$BulkheadScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { mode: "shared", load: "normal" },
      labels: {
        pool: "one shared pool \xB7 8 threads",
        checkout: "checkout waits for a free thread",
        reports: "slow report queries hold every thread"
      },
      title: "One shared pool",
      text: "Every endpoint borrows threads from the same pool. Slow report queries take all eight threads and never give them back quickly."
    },
    {
      labels: { checkout: "checkout requests time out" },
      title: "Unrelated traffic fails too",
      text: "Checkout only needs the payment API, which is healthy. But it cannot get a thread, so its requests time out anyway."
    },
    {
      attrs: { mode: "isolated" },
      labels: {
        pool: "two pools \xB7 4 threads each",
        checkout: "checkout: 4 of 4 threads free",
        reports: "reports: 4 of 4 threads busy"
      },
      title: "Give each workload its own pool",
      text: "Checkout and reporting get separate pools. The reports pool can fill up without touching checkout\u2019s threads."
    },
    {
      attrs: { load: "heavy" },
      labels: {
        reports: "reports pool full \u2192 fail fast",
        checkout: "checkout: unaffected"
      },
      title: "The full pool rejects new work at once",
      text: 'When the reports pool is full, extra report requests get an immediate 503 or a "queued" response. Checkout keeps its own capacity.'
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated bulkhead walkthrough", "data-astro-cid-e5rb36zz": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="bh-title" data-astro-cid-e5rb36zz> <title id="bh-title">Shared thread pool compared with separate pools per workload</title> <rect x="40" y="90" width="150" height="60" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="115" y="118" data-astro-cid-e5rb36zz>Checkout</text> <text class="sub" x="115" y="140" data-astro-cid-e5rb36zz>fast endpoint</text> <rect x="40" y="165" width="150" height="50" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="115" y="195" data-astro-cid-e5rb36zz>Reports</text> <line class="wire" x1="190" y1="120" x2="262" y2="120" data-astro-cid-e5rb36zz></line> <line class="wire" x1="190" y1="190" x2="262" y2="190" data-astro-cid-e5rb36zz></line> <rect class="bh-frame" x="260" y="30" width="280" height="240" rx="18" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="400" y="56" data-label="pool" data-astro-cid-e5rb36zz>one shared pool · 8 threads</text> <text class="sub" x="400" y="88" data-label="checkout" data-astro-cid-e5rb36zz>checkout waits for a free thread</text> <rect class="bh-slot bh-c" x="290" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="352" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="414" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-c" x="476" y="100" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="290" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="352" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="414" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <rect class="bh-slot bh-r" x="476" y="170" width="52" height="40" rx="8" data-astro-cid-e5rb36zz></rect> <text class="sub" x="400" y="232" data-label="reports" data-astro-cid-e5rb36zz>slow report queries hold every thread</text> <rect x="600" y="90" width="150" height="60" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="675" y="118" data-astro-cid-e5rb36zz>Payment API</text> <text class="sub" x="675" y="140" data-astro-cid-e5rb36zz>usually fast</text> <rect x="600" y="165" width="150" height="50" rx="14" data-astro-cid-e5rb36zz></rect> <text class="lbl" x="675" y="195" data-astro-cid-e5rb36zz>Reports DB</text> <line class="wire" x1="540" y1="120" x2="600" y2="120" data-astro-cid-e5rb36zz></line> <line class="wire" x1="540" y1="190" x2="600" y2="190" data-astro-cid-e5rb36zz></line> <circle class="pk bh-pk-c" cx="190" cy="120" r="8" data-astro-cid-e5rb36zz></circle> <circle class="pk bh-pk-r" cx="190" cy="190" r="8" data-astro-cid-e5rb36zz></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/BulkheadScene.astro", void 0);

const $$TransactionalOutboxScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "dual" },
      labels: {
        sql: "two separate writes: database, then broker",
        row: "outbox: not used yet",
        warn: "crash here \u2192 event lost"
      },
      title: "The dual-write problem",
      text: "Saving the order and publishing an event are two separate writes. If the process crashes between them, the order exists but the event never leaves."
    },
    {
      attrs: { stage: "tx" },
      labels: { sql: "BEGIN; INSERT orders; INSERT outbox; COMMIT", row: "outbox: pending" },
      title: "Write both rows in one transaction",
      text: "The order and its event go into the same database transaction. Either both are saved or neither is."
    },
    {
      attrs: { stage: "relay" },
      labels: { sql: "SELECT \u2026 WHERE published_at IS NULL" },
      title: "A relay reads unsent events",
      text: "A separate relay polls the outbox for unpublished rows and sends them to the broker. The database is the single source of truth."
    },
    {
      attrs: { stage: "sent" },
      labels: { sql: "UPDATE outbox SET published_at = now()", row: "outbox: published" },
      title: "Mark the row only after the broker confirms",
      text: "The relay sets published_at after the broker acknowledges the event. The event is delivered and the row is no longer picked up."
    },
    {
      attrs: { stage: "retry" },
      labels: { sql: "crash before UPDATE \u2192 row stays pending", row: "outbox: pending again" },
      title: "A crash causes a resend, not a loss",
      text: "If the relay dies after publishing but before marking the row, the event is sent again. Delivery is at least once, so consumers must be idempotent."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated transactional outbox walkthrough", "data-astro-cid-lofnutmv": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 310" role="img" aria-labelledby="ob-title" data-astro-cid-lofnutmv> <title id="ob-title">Order service writing an outbox row in the same transaction, and a relay publishing it to Kafka</title> <rect class="ob-frame" x="30" y="40" width="230" height="230" rx="16" data-astro-cid-lofnutmv></rect> <text class="lbl" x="145" y="66" data-astro-cid-lofnutmv>Order service</text> <rect class="ob-db" x="50" y="90" width="190" height="140" rx="12" data-astro-cid-lofnutmv></rect> <text class="sub" x="145" y="112" data-astro-cid-lofnutmv>Order database</text> <rect class="ob-row ob-order" x="66" y="124" width="158" height="34" rx="8" data-astro-cid-lofnutmv></rect> <text class="mono" x="145" y="146" data-astro-cid-lofnutmv>orders</text> <rect class="ob-row ob-outbox" x="66" y="172" width="158" height="34" rx="8" data-astro-cid-lofnutmv></rect> <text class="mono" x="145" y="194" data-label="row" data-astro-cid-lofnutmv>outbox: pending</text> <line class="ob-direct-line" x1="262" y1="100" x2="520" y2="100" data-astro-cid-lofnutmv></line> <text class="sub ob-warn" x="390" y="90" data-label="warn" data-astro-cid-lofnutmv>crash here → event lost</text> <rect class="ob-relay" x="300" y="120" width="110" height="90" rx="14" data-astro-cid-lofnutmv></rect> <text class="lbl" x="355" y="160" data-astro-cid-lofnutmv>Relay</text> <text class="sub" x="355" y="184" data-astro-cid-lofnutmv>polls outbox</text> <rect x="520" y="60" width="240" height="190" rx="16" data-astro-cid-lofnutmv></rect> <text class="lbl" x="640" y="92" data-astro-cid-lofnutmv>Kafka topic</text> <text class="sub" x="640" y="114" data-astro-cid-lofnutmv>orders.events</text> <rect class="ob-event" x="560" y="140" width="160" height="34" rx="17" data-astro-cid-lofnutmv></rect> <text class="mono" x="640" y="162" data-astro-cid-lofnutmv>OrderPlaced #1042</text> <rect class="ob-event ob-event-dup" x="560" y="190" width="160" height="34" rx="17" data-astro-cid-lofnutmv></rect> <text class="mono" x="640" y="212" data-astro-cid-lofnutmv>duplicate #1042</text> <text class="mono" x="400" y="296" data-label="sql" data-astro-cid-lofnutmv>BEGIN; INSERT orders; INSERT outbox; COMMIT</text> <circle class="pk ob-pk" cx="226" cy="189" r="7" data-astro-cid-lofnutmv></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/TransactionalOutboxScene.astro", void 0);

const $$SagaScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { s1: "idle", s2: "idle", s3: "idle", dir: "none" },
      labels: { st1: "waiting", st2: "waiting", st3: "waiting", outcome: "order saga started" },
      title: "A saga is a chain of local steps",
      text: "Each service commits its own change. There is no transaction across services, so the saga needs a way to undo finished steps."
    },
    {
      attrs: { s1: "done", dir: "fwd" },
      labels: { st1: "stock reserved", outcome: "step 1 committed" },
      title: "Step 1: reserve stock",
      text: "Inventory holds the items in its own database and commits."
    },
    {
      attrs: { s2: "done" },
      labels: { st2: "payment captured", outcome: "step 2 committed" },
      title: "Step 2: charge payment",
      text: "The card is charged and the payment service commits. Money has moved, so this step now needs an undo."
    },
    {
      attrs: { s3: "failed", dir: "none" },
      labels: { st3: "address invalid", outcome: "step 3 failed \u2192 start compensations" },
      title: "Step 3 fails",
      text: "Shipping rejects the address. The order cannot complete, so the saga runs the compensations for the completed steps."
    },
    {
      attrs: { s2: "undone", dir: "back" },
      labels: { st2: "refund issued", outcome: "compensate in reverse: refund first" },
      title: "Compensate: refund the payment",
      text: "The payment service refunds the charge. The refund is a new business action, not a database rollback."
    },
    {
      attrs: { s1: "undone" },
      labels: { st1: "stock released", outcome: "consistent: no stock held, no money taken" },
      title: "Compensate: release the stock",
      text: "Inventory releases the reservation. The system ends in a consistent state, and the order is marked as failed."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated saga walkthrough with compensations", "data-astro-cid-tfxesmb7": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="sg-title" data-astro-cid-tfxesmb7> <title id="sg-title">Saga with inventory, payment and shipping steps, and compensations run in reverse</title> <rect class="sg-orch" x="40" y="24" width="720" height="40" rx="12" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="400" y="50" data-astro-cid-tfxesmb7>Saga orchestrator · OrderSaga</text> <rect class="sg-box sg-1" x="40" y="110" width="190" height="110" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="135" y="152" data-astro-cid-tfxesmb7>Inventory</text> <text class="sub" x="135" y="176" data-astro-cid-tfxesmb7>reserve / release</text> <text class="sub sg-status" x="135" y="250" data-label="st1" data-astro-cid-tfxesmb7>waiting</text> <rect class="sg-box sg-2" x="305" y="110" width="190" height="110" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="400" y="152" data-astro-cid-tfxesmb7>Payment</text> <text class="sub" x="400" y="176" data-astro-cid-tfxesmb7>charge / refund</text> <text class="sub sg-status" x="400" y="250" data-label="st2" data-astro-cid-tfxesmb7>waiting</text> <rect class="sg-box sg-3" x="570" y="110" width="190" height="110" rx="14" data-astro-cid-tfxesmb7></rect> <text class="lbl" x="665" y="152" data-astro-cid-tfxesmb7>Shipping</text> <text class="sub" x="665" y="176" data-astro-cid-tfxesmb7>schedule / cancel</text> <text class="sub sg-status" x="665" y="250" data-label="st3" data-astro-cid-tfxesmb7>waiting</text> <line class="sg-link sg-link-1" x1="230" y1="165" x2="305" y2="165" data-astro-cid-tfxesmb7></line> <line class="sg-link sg-link-2" x1="495" y1="165" x2="570" y2="165" data-astro-cid-tfxesmb7></line> <text class="lbl sg-outcome" x="400" y="290" data-label="outcome" data-astro-cid-tfxesmb7>order saga started</text> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/SagaScene.astro", void 0);

const $$IdempotentConsumerScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "deliver" },
      labels: {
        balance: "$100",
        decision: "broker delivers PAY M-42",
        rule: "processed IDs: M-41",
        ledgernote: "balance before the charge"
      },
      title: "At-least-once delivery",
      text: "Brokers usually guarantee that a message arrives at least once. It can arrive more than once, for example when an ack is lost on the network."
    },
    {
      attrs: { stage: "apply" },
      labels: {
        balance: "$150",
        decision: "apply $50 and record M-42",
        rule: "one transaction for both writes",
        ledgernote: "M-42 posted once"
      },
      title: "Apply the change and record the ID",
      text: "The ledger update and the processed-ID insert commit together. If the commit fails, nothing is half-applied and the message is redelivered."
    },
    {
      attrs: { stage: "dup" },
      labels: {
        decision: "ack lost \u2192 broker redelivers M-42",
        rule: "same message ID arrives again",
        ledgernote: "balance unchanged so far"
      },
      title: "The duplicate arrives",
      text: "The consumer\u2019s ack never reached the broker, so the broker sends M-42 again. The consumer cannot tell this apart from a new message without checking."
    },
    {
      attrs: { stage: "skip" },
      labels: {
        decision: "M-42 already processed \u2192 skip",
        rule: "no second debit",
        ledgernote: "customer charged once"
      },
      title: "Recognise the ID and skip",
      text: "The consumer finds M-42 in the processed table and returns without touching the balance. The customer is charged exactly once."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated idempotent consumer walkthrough", "data-astro-cid-q4fwdrhj": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 280" role="img" aria-labelledby="id-title" data-astro-cid-q4fwdrhj> <title id="id-title">Broker redelivers a payment message, and the consumer skips the duplicate using its processed ID</title> <rect x="30" y="50" width="220" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="140" y="82" data-astro-cid-q4fwdrhj>Broker queue</text> <text class="sub" x="140" y="102" data-astro-cid-q4fwdrhj>at-least-once</text> <rect class="id-msg id-m41" x="56" y="120" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="142" data-astro-cid-q4fwdrhj>PAY M-41 · $20</text> <rect class="id-msg id-m42" x="56" y="165" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="187" data-astro-cid-q4fwdrhj>PAY M-42 · $50</text> <rect class="id-msg id-m42dup" x="56" y="210" width="168" height="34" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="140" y="232" data-astro-cid-q4fwdrhj>PAY M-42 · redelivered</text> <line class="wire" x1="250" y1="182" x2="290" y2="182" data-astro-cid-q4fwdrhj></line> <rect x="290" y="50" width="230" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="405" y="82" data-astro-cid-q4fwdrhj>Consumer</text> <text class="sub" x="405" y="102" data-astro-cid-q4fwdrhj>processed IDs</text> <g class="id-chip id-chip-41" data-astro-cid-q4fwdrhj> <rect x="310" y="118" width="90" height="30" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="355" y="138" data-astro-cid-q4fwdrhj>M-41</text> </g> <g class="id-chip id-chip-42" data-astro-cid-q4fwdrhj> <rect x="410" y="118" width="90" height="30" rx="8" data-astro-cid-q4fwdrhj></rect> <text class="mono" x="455" y="138" data-astro-cid-q4fwdrhj>M-42</text> </g> <text class="mono" x="405" y="190" data-label="decision" data-astro-cid-q4fwdrhj>broker delivers PAY M-42</text> <text class="sub" x="405" y="214" data-label="rule" data-astro-cid-q4fwdrhj>processed IDs: M-41</text> <line class="wire id-post" x1="520" y1="182" x2="580" y2="182" data-astro-cid-q4fwdrhj></line> <rect x="580" y="50" width="190" height="200" rx="16" data-astro-cid-q4fwdrhj></rect> <text class="lbl" x="675" y="82" data-astro-cid-q4fwdrhj>Ledger</text> <text class="sub" x="675" y="102" data-astro-cid-q4fwdrhj>account balance</text> <text class="id-balance" x="675" y="160" data-label="balance" data-astro-cid-q4fwdrhj>$100</text> <text class="sub" x="675" y="204" data-label="ledgernote" data-astro-cid-q4fwdrhj>balance before the charge</text> <circle class="pk id-pk" cx="224" cy="182" r="8" data-astro-cid-q4fwdrhj></circle> <circle class="pk id-pk2" cx="224" cy="227" r="8" data-astro-cid-q4fwdrhj></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/IdempotentConsumerScene.astro", void 0);

const $$CacheAsideScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "miss" },
      labels: { cmd: "GET product:42 \u2192 MISS, read the database", cache: "empty", dbrow: "product 42 \xB7 $19" },
      title: "Cache miss",
      text: "The app checks the cache first. The key is not there, so it reads the database instead."
    },
    {
      attrs: { stage: "fill" },
      labels: { cmd: "SET product:42 EX 600", cache: "cached \xB7 TTL 10 min" },
      title: "Fill the cache on the way back",
      text: "The app stores the result with a time to live, so later reads can be served from memory."
    },
    {
      attrs: { stage: "hit" },
      labels: { cmd: "GET product:42 \u2192 HIT", cache: "served from memory" },
      title: "Cache hit: the database is untouched",
      text: "Repeat reads never reach the database, so load drops sharply for hot keys."
    },
    {
      attrs: { stage: "write" },
      labels: { cmd: "UPDATE product 42, then DEL product:42", cache: "key deleted", dbrow: "product 42 \xB7 $24" },
      title: "Write the database, then invalidate",
      text: "On update, the database changes first and then the cache key is deleted. The next read cannot return the old price."
    },
    {
      attrs: { stage: "refill" },
      labels: { cmd: "GET product:42 \u2192 MISS, reload", cache: "cached \xB7 new price" },
      title: "The next read refills the cache",
      text: "The miss loads the fresh row and caches it again. If an invalidation is ever missed, the TTL bounds how stale the value can get."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated cache-aside walkthrough", "data-astro-cid-r4ygzgs2": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="ca-title" data-astro-cid-r4ygzgs2> <title id="ca-title">App reading through a cache and writing to the database, with invalidation on update</title> <rect x="40" y="70" width="150" height="140" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="115" y="125" data-astro-cid-r4ygzgs2>Checkout app</text> <text class="sub" x="115" y="148" data-astro-cid-r4ygzgs2>cache-aside</text> <line class="wire ca-wire-c" x1="190" y1="105" x2="320" y2="105" data-astro-cid-r4ygzgs2></line> <line class="wire ca-wire-d" x1="190" y1="178" x2="616" y2="178" data-astro-cid-r4ygzgs2></line> <rect x="320" y="40" width="200" height="110" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="420" y="74" data-astro-cid-r4ygzgs2>Redis cache</text> <g class="ca-chip-g" data-astro-cid-r4ygzgs2> <rect x="345" y="86" width="150" height="26" rx="8" data-astro-cid-r4ygzgs2></rect> <text class="mono" x="420" y="104" data-astro-cid-r4ygzgs2>product:42</text> </g> <text class="sub" x="420" y="140" data-label="cache" data-astro-cid-r4ygzgs2>empty</text> <g class="ca-db" data-astro-cid-r4ygzgs2> <rect x="600" y="40" width="160" height="170" rx="14" data-astro-cid-r4ygzgs2></rect> <text class="lbl" x="680" y="74" data-astro-cid-r4ygzgs2>Database</text> <rect class="ca-row" x="616" y="160" width="128" height="36" rx="8" data-astro-cid-r4ygzgs2></rect> <text class="mono" x="680" y="183" data-label="dbrow" data-astro-cid-r4ygzgs2>product 42 · $19</text> </g> <text class="mono" x="400" y="270" data-label="cmd" data-astro-cid-r4ygzgs2>GET product:42 → MISS, read the database</text> <circle class="pk ca-pk-c" cx="190" cy="105" r="8" data-astro-cid-r4ygzgs2></circle> <circle class="pk ca-pk-d" cx="190" cy="178" r="8" data-astro-cid-r4ygzgs2></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/CacheAsideScene.astro", void 0);

const $$RateLimiterScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { mode: "full" },
      vars: { "--tokens": "5" },
      labels: { tokens: "5 of 5 tokens", result: "bucket full" },
      title: "A token bucket starts full",
      text: "Each client gets a bucket with room for 5 tokens. Every request takes one token, and tokens refill at a steady rate."
    },
    {
      attrs: { mode: "burst" },
      vars: { "--tokens": "0" },
      labels: { tokens: "0 of 5 tokens", result: "5 requests pass \xB7 bucket empty" },
      title: "A burst uses up the tokens",
      text: "Five requests arrive at once and all pass, because the bucket had room. Bursts are allowed, but they spend the budget."
    },
    {
      attrs: { mode: "refill" },
      vars: { "--tokens": "2" },
      labels: { tokens: "2 of 5 tokens", result: "refill: 10 tokens per second" },
      title: "Tokens refill steadily",
      text: "The bucket gets 10 tokens per second, up to its capacity. A client that pauses earns its budget back."
    },
    {
      attrs: { mode: "flood" },
      vars: { "--tokens": "0" },
      labels: { tokens: "0 of 5 tokens", result: "429 Too Many Requests \xB7 Retry-After: 1" },
      title: "Requests beyond the budget are rejected",
      text: "A flood finds an empty bucket. The API answers 429 immediately, so the backend never sees the excess load."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated token bucket rate limiter walkthrough", "data-astro-cid-vbllbfha": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 300" role="img" aria-labelledby="rl-title" data-astro-cid-vbllbfha> <title id="rl-title">Client requests passing a token bucket, with excess requests rejected by a 429 response</title> <text class="lbl" x="400" y="26" data-label="result" data-astro-cid-vbllbfha>bucket full</text> <rect x="30" y="110" width="120" height="130" rx="14" data-astro-cid-vbllbfha></rect> <text class="lbl" x="90" y="160" data-astro-cid-vbllbfha>Client</text> <text class="sub" x="90" y="184" data-astro-cid-vbllbfha>bursty traffic</text> <line class="wire" x1="150" y1="200" x2="300" y2="200" data-astro-cid-vbllbfha></line> <rect class="rl-bucket" x="300" y="90" width="200" height="170" rx="22" data-astro-cid-vbllbfha></rect> <text class="lbl" x="400" y="78" data-astro-cid-vbllbfha>token bucket</text> <circle class="rl-tok" style="--k: 1" cx="344" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 2" cx="372" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 3" cx="400" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 4" cx="428" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-tok" style="--k: 5" cx="456" cy="210" r="11" data-astro-cid-vbllbfha></circle> <circle class="rl-drop" cx="400" cy="120" r="6" data-astro-cid-vbllbfha></circle> <text class="mono" x="400" y="290" data-label="tokens" data-astro-cid-vbllbfha>5 of 5 tokens</text> <line class="wire" x1="500" y1="200" x2="580" y2="200" data-astro-cid-vbllbfha></line> <rect x="580" y="110" width="180" height="130" rx="14" data-astro-cid-vbllbfha></rect> <text class="lbl" x="670" y="166" data-astro-cid-vbllbfha>API</text> <text class="sub" x="670" y="190" data-astro-cid-vbllbfha>backend</text> <circle class="pk rl-req" style="--d: 0s" cx="170" cy="170" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-req" style="--d: .25s" cx="170" cy="200" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-req" style="--d: .5s" cx="170" cy="230" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: 0s" cx="500" cy="190" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: .25s" cx="500" cy="210" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-ok" style="--d: .5s" cx="500" cy="230" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: 0s" cx="296" cy="170" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: .25s" cx="296" cy="200" r="7" data-astro-cid-vbllbfha></circle> <circle class="pk rl-no" style="--d: .5s" cx="296" cy="230" r="7" data-astro-cid-vbllbfha></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/RateLimiterScene.astro", void 0);

const $$DeadLetterQueueScene = createComponent(($$result, $$props, $$slots) => {
  const steps = [
    {
      attrs: { stage: "flow", parked: "no" },
      vars: { "--attempts": "0" },
      labels: { status: "processing \xB7 ok" },
      title: "Healthy messages keep moving",
      text: "The consumer processes messages in order. Most messages succeed on the first attempt."
    },
    {
      attrs: { stage: "poison" },
      vars: { "--attempts": "1" },
      labels: { status: "attempt 1 \xB7 parse error" },
      title: "A poison message arrives",
      text: "Message P-7 has a payload the consumer cannot parse. It will fail every time, no matter how often it is retried."
    },
    {
      attrs: { stage: "retry" },
      vars: { "--attempts": "2" },
      labels: { status: "attempt 2 \xB7 same error" },
      title: "A few retries with a fixed backoff",
      text: "Short retries catch transient faults. This error is not transient, so the retries fail too."
    },
    {
      vars: { "--attempts": "3" },
      labels: { status: "attempt 3 \xB7 giving up" },
      title: "Retries are exhausted",
      text: "After the configured attempts, the consumer stops retrying this message. Without a limit, the partition would be blocked forever."
    },
    {
      attrs: { stage: "dead", parked: "yes" },
      labels: { status: "moved to the dead-letter topic" },
      title: "Park it in the dead-letter queue",
      text: "P-7 goes to orders.events-dlt with its payload, headers and error. The consumer moves on to the next message."
    },
    {
      attrs: { stage: "flow" },
      vars: { "--attempts": "0" },
      labels: { status: "processing \xB7 ok" },
      title: "The queue moves on",
      text: "The rest of the queue is no longer blocked. Engineers can inspect P-7 at their own pace."
    },
    {
      attrs: { stage: "replay" },
      labels: { status: "fixed \xB7 replaying P-7" },
      title: "Fix the cause, then replay",
      text: "Once the bug is fixed, the message is moved back to the main topic. Replays need idempotent consumers, because part of the work may already have run."
    },
    {
      attrs: { stage: "flow", parked: "no" },
      labels: { status: "P-7 processed" },
      title: "Replayed and processed",
      text: "P-7 is processed successfully and leaves the dead-letter queue for good."
    }
  ];
  return renderTemplate`${renderComponent($$result, "PatternScene", $$PatternScene, { "steps": steps, "label": "Animated dead-letter queue walkthrough", "data-astro-cid-7j73k2v6": true }, { "default": ($$result2) => renderTemplate` ${maybeRenderHead()}<svg viewBox="0 0 800 290" role="img" aria-labelledby="dl-title" data-astro-cid-7j73k2v6> <title id="dl-title">Consumer retrying a poison message, parking it in a dead-letter topic, and replaying it after a fix</title> <rect x="30" y="60" width="230" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="145" y="88" data-astro-cid-7j73k2v6>orders.events</text> <text class="sub" x="145" y="106" data-astro-cid-7j73k2v6>main topic</text> <g class="dl-poison" data-astro-cid-7j73k2v6> <rect class="dl-poison-box" x="56" y="118" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="140" data-astro-cid-7j73k2v6>P-7 · malformed JSON</text> </g> <rect class="dl-row" x="56" y="164" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="186" data-astro-cid-7j73k2v6>O-104 · ok</text> <rect class="dl-row" x="56" y="208" width="178" height="34" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="145" y="230" data-astro-cid-7j73k2v6>O-105 · ok</text> <line class="wire" x1="260" y1="181" x2="320" y2="181" data-astro-cid-7j73k2v6></line> <rect class="dl-consumer" x="320" y="60" width="180" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="410" y="88" data-astro-cid-7j73k2v6>Consumer</text> <text class="sub" x="410" y="130" data-label="status" data-astro-cid-7j73k2v6>processing · ok</text> <circle class="dl-att" style="--k: 1" cx="370" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <circle class="dl-att" style="--k: 2" cx="410" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <circle class="dl-att" style="--k: 3" cx="450" cy="180" r="14" data-astro-cid-7j73k2v6></circle> <text class="sub" x="410" y="222" data-astro-cid-7j73k2v6>retry attempts</text> <line class="wire dl-dead-line" x1="500" y1="162" x2="570" y2="162" data-astro-cid-7j73k2v6></line> <rect x="570" y="60" width="200" height="190" rx="16" data-astro-cid-7j73k2v6></rect> <text class="lbl" x="670" y="88" data-astro-cid-7j73k2v6>Dead-letter topic</text> <text class="sub" x="670" y="106" data-astro-cid-7j73k2v6>orders.events-dlt</text> <g class="dl-dlq" data-astro-cid-7j73k2v6> <rect class="dl-dlq-box" x="590" y="140" width="160" height="44" rx="8" data-astro-cid-7j73k2v6></rect> <text class="mono" x="670" y="167" data-astro-cid-7j73k2v6>P-7 + error headers</text> </g> <circle class="pk dl-ok" cx="236" cy="181" r="7" data-astro-cid-7j73k2v6></circle> <circle class="pk dl-bad" cx="236" cy="135" r="7" data-astro-cid-7j73k2v6></circle> <circle class="pk dl-back" cx="590" cy="162" r="7" data-astro-cid-7j73k2v6></circle> </svg> ` })} `;
}, "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/components/patterns/DeadLetterQueueScene.astro", void 0);

const patternScenes = {
  "circuit-breaker": $$CircuitBreakerScene,
  "retry-with-backoff": $$RetryWithBackoffScene,
  "bulkhead": $$BulkheadScene,
  "transactional-outbox": $$TransactionalOutboxScene,
  "saga": $$SagaScene,
  "idempotent-consumer": $$IdempotentConsumerScene,
  "cache-aside": $$CacheAsideScene,
  "rate-limiter": $$RateLimiterScene,
  "dead-letter-queue": $$DeadLetterQueueScene
};

export { patternCategories as a, getPatternBySlug as g, patternScenes as p, systemPatterns as s };
