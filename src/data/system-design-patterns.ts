// System design patterns: each entry is one problem a system faces and the pattern that solves it.
// Add a pattern by adding an object here, then add its scene in src/components/patterns/scenes.ts.

export type PatternCategory = 'Resilience' | 'Data Consistency' | 'Scale & Traffic' | 'Messaging';

export const patternCategories: PatternCategory[] = ['Resilience', 'Data Consistency', 'Scale & Traffic', 'Messaging'];

export interface PatternCode {
  label: string;
  language: string;
  code: string;
}

export interface RelatedPost {
  href: string;
  label: string;
}

export interface SystemPattern {
  slug: string;
  title: string;
  category: PatternCategory;
  summary: string;
  problem: {
    title: string;
    scenario: string;
    points: string[];
  };
  solution: {
    intro: string;
    points: string[];
  };
  code?: PatternCode[];
  tradeoffs: string[];
  avoidWhen: string[];
  related?: RelatedPost[];
}

export const systemPatterns: SystemPattern[] = [
  {
    slug: 'circuit-breaker',
    title: 'Circuit Breaker',
    category: 'Resilience',
    summary: 'Stop calling a failing dependency so its failures do not take down every caller.',
    problem: {
      title: 'One slow dependency takes down the whole system',
      scenario:
        'The checkout service calls a payment service on every order. The payment service starts timing out. Each checkout request now waits for a timeout, threads pile up, and the checkout service runs out of capacity even though it is healthy.',
      points: [
        'Callers keep sending requests to a service that is already failing.',
        'Each failed call holds a thread or connection until its timeout expires.',
        'The failure spreads upstream, so unrelated features stop working too.',
        'The struggling service gets no room to recover because it is still under full load.'
      ]
    },
    solution: {
      intro:
        'A circuit breaker sits between the caller and the dependency. It watches recent results and moves through three states.',
      points: [
        '**Closed:** calls pass through normally. Failures are counted in a sliding window.',
        '**Open:** once the failure rate crosses a threshold, calls fail immediately without reaching the dependency.',
        '**Half-open:** after a wait period, a few trial calls are allowed. If they succeed, the breaker closes. If they fail, it opens again.',
        'A fallback response (cached data, a default, or a "pending" status) lets the caller degrade gracefully instead of failing outright.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
        label: 'application.yml',
        language: 'yaml',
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
      'Adds configuration to tune: window size, failure threshold, and wait time all need values that match real traffic.',
      'Fallbacks need a product decision. A "pending" payment is only acceptable if the business can handle it later.',
      'Breaker state is usually per instance, so each node learns about failures separately unless you share state.'
    ],
    avoidWhen: [
      'The call is local and cannot fail partially, such as an in-memory computation.',
      'Failures are rare and the dependency has no reasonable fallback, so the breaker would only hide errors.'
    ],
    related: [
      { href: '/blog/load-balancer-basics/', label: 'Load balancer basics' },
      { href: '/blog/kong-plugin-engineering/', label: 'Kong plugin engineering' }
    ]
  },
  {
    slug: 'retry-with-backoff',
    title: 'Retry with Backoff and Jitter',
    category: 'Resilience',
    summary: 'Retry only transient failures, wait longer each time, and randomise the wait so clients do not retry in lockstep.',
    problem: {
      title: 'A brief blip turns into an outage',
      scenario:
        'The checkout service calls inventory. A short deploy causes a few 503 responses. Checkout retries immediately, three times, from every instance at once. The retries land on a service that is still recovering, and they fail too.',
      points: [
        'Retries sent straight away hit the service before it has recovered.',
        'Every client retrying on the same schedule creates a thundering herd: a spike at each retry time.',
        'Retrying errors that cannot succeed, such as a 400 for bad input, only adds load.',
        'Without a cap, a retry loop can hold a thread far longer than the user will wait.'
      ]
    },
    solution: {
      intro:
        'Retry only errors that may succeed later, wait exponentially longer between attempts, add random jitter to each wait, and stop after a fixed number of attempts or a total time budget.',
      points: [
        '**Classify:** retry timeouts, 503, 429 and connection resets. Do not retry 4xx errors that describe bad input.',
        '**Back off:** wait 500 ms, then 1 s, then 2 s. Each wait is longer than the last, which gives the service room to recover.',
        '**Add jitter:** randomise each wait (for example by ±50%) so retries spread across a window instead of landing at one moment.',
        '**Cap it:** limit attempts and total time, then fail or fall back. Pair with a circuit breaker so a dead service is not retried at all.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
        label: 'application.yml',
        language: 'yaml',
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
      'Retries add load during a real outage. Keep attempts low and pair them with a circuit breaker.',
      'Retried calls must be idempotent. A retried payment without an idempotency key can charge twice.',
      'Latency grows with each attempt, so the total time budget matters as much as the attempt count.'
    ],
    avoidWhen: [
      'The operation is not idempotent and the downstream API has no idempotency key.',
      'The failure is a validation or authorisation error. Retrying will not change the result.',
      'The caller has already used its time budget, so another attempt would only be a late failure.'
    ],
    related: [
      { href: '/patterns/circuit-breaker/', label: 'Circuit breaker' },
      { href: '/patterns/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'bulkhead',
    title: 'Bulkhead',
    category: 'Resilience',
    summary: 'Give each dependency or workload its own resource pool, so one slow part cannot consume what everything else needs.',
    problem: {
      title: 'One slow report starves checkout',
      scenario:
        'The application uses one shared pool of eight threads. Nightly report queries against a slow reporting database start taking 20 seconds each. Their threads stay busy, so checkout requests, which only need the payment API, wait in the queue and time out.',
      points: [
        'Resources are shared by default, so one slow dependency can consume all of them.',
        'Healthy endpoints fail because the failing one holds the common resource.',
        'Queues grow without bound, and latency spikes spread through the whole service.',
        'A restart clears the pool but not the cause.'
      ]
    },
    solution: {
      intro:
        'Split the shared resource into separate pools, one per dependency or workload class. A full pool rejects new work immediately, so the damage stays inside its compartment.',
      points: [
        '**Partition:** give checkout and reporting separate thread or connection pools, sized for their traffic.',
        '**Reject fast:** when a pool is full, fail or queue only that caller. Do not block it waiting for a slot.',
        '**Degrade on purpose:** reports can return "queued, check later" while checkout keeps working.',
        '**Size from load:** start from peak concurrency and expected latency, then set the limit with some headroom.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
        label: 'application.yml',
        language: 'yaml',
        code: `resilience4j:
  bulkhead:
    instances:
      reports:
        maxConcurrentCalls: 5
        maxWaitDuration: 0`
      }
    ],
    tradeoffs: [
      'Reserved pools sit idle when their workload is quiet, while another pool may be overloaded.',
      'Sizing is guesswork until you measure. Wrong numbers either waste capacity or reject good traffic.',
      'More pools mean more configuration and more metrics to watch.'
    ],
    avoidWhen: [
      'The service has one dependency and one workload, so there is nothing to isolate.',
      'The work is CPU-bound in a single process. A separate pool does not add capacity.'
    ],
    related: [{ href: '/patterns/circuit-breaker/', label: 'Circuit breaker' }]
  },
  {
    slug: 'transactional-outbox',
    title: 'Transactional Outbox',
    category: 'Data Consistency',
    summary: 'Save the change and its event in one database transaction, then publish the event from a table, so the two can never disagree.',
    problem: {
      title: 'Writing to a database and a broker is two writes',
      scenario:
        'An order service saves the order, then publishes OrderPlaced to Kafka. The database commit succeeds, but the process crashes before the publish. The order exists, the event never leaves, and inventory and email never react. Swapping the two steps only moves the failure.',
      points: [
        'A database and a message broker cannot share one transaction in practice.',
        'A crash between the two writes either loses the event or publishes one for an order that was never saved.',
        'Retry logic in the service cannot tell whether the first write already happened.'
      ]
    },
    solution: {
      intro:
        'Write the event to an outbox table in the same transaction as the business data. A separate relay reads unpublished rows, sends them to the broker, and marks them as published.',
      points: [
        '**One commit:** the order row and the outbox row are saved together, or neither is.',
        '**Relay:** a poller, or a change-data-capture tool such as Debezium, reads pending rows and publishes them in order.',
        '**Mark after the ack:** set published_at only after the broker confirms. A crash causes a resend, not a loss.',
        '**Consumers deduplicate:** delivery is at least once, so consumers must tolerate duplicates.'
      ]
    },
    code: [
      {
        label: 'Write side',
        language: 'java',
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
        label: 'Relay',
        language: 'java',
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
      'Delivery is at least once, so every consumer must be idempotent.',
      'Polling adds latency and load. Change-data-capture removes the polling but adds infrastructure.',
      'The outbox table grows. Archive or delete published rows on a schedule.'
    ],
    avoidWhen: [
      'The event store is the database itself, as with event sourcing, so there is no second write.',
      'The operation publishes no event and no second system needs to stay in step.'
    ],
    related: [
      { href: '/blog/transactional-outbox-pattern/', label: 'Transactional outbox pattern (article)' },
      { href: '/patterns/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'saga',
    title: 'Saga',
    category: 'Data Consistency',
    summary: 'Run a business process as a chain of local transactions, and undo the finished steps with compensating actions when a later step fails.',
    problem: {
      title: 'A checkout spans three services with no shared transaction',
      scenario:
        'Placing an order reserves stock, charges the card and schedules shipping. Each service owns its own database. Shipping rejects the address after the card has been charged. Nothing refunds the payment, so the customer pays for an order that will never ship.',
      points: [
        'Two-phase commit across services is slow, fragile, and often unsupported by the tools in use.',
        'Each step commits locally, so a failure part way leaves partial state visible.',
        'Retrying the whole process can repeat steps that already succeeded.'
      ]
    },
    solution: {
      intro:
        'Model the process as a saga. Each step is a local transaction with a compensating action that undoes it. If a step fails, the saga runs the compensations for the completed steps in reverse order.',
      points: [
        '**Local steps:** reserve stock, charge payment, schedule shipping. Each one commits in its own service.',
        '**Compensations:** release stock, refund payment. Each is a business action, not a database rollback.',
        '**Orchestrate:** one coordinator owns the sequence. In production it persists its progress so it can resume after a crash.',
        '**Accept eventual consistency:** between steps the system is in an intermediate state, so design the UI and support tools around that.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
      'Compensations are business actions and cannot always be perfect. A parcel that has shipped cannot be un-shipped.',
      'Compensations can fail too. They need retries, idempotency, and an alert path.'
    ],
    avoidWhen: [
      'All the data lives in one database, so a local transaction already gives atomicity.',
      'The process has no sensible undo. Redesign the steps first, or accept a manual process.'
    ],
    related: [
      { href: '/patterns/transactional-outbox/', label: 'Transactional outbox' },
      { href: '/patterns/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'idempotent-consumer',
    title: 'Idempotent Consumer',
    category: 'Data Consistency',
    summary: 'Make processing the same message twice produce the same result as processing it once.',
    problem: {
      title: 'The same message arrives twice',
      scenario:
        'A payment service consumes PaymentRequested from a broker. It applies the debit, then the ack is lost in a network blip. The broker redelivers the message, and the customer is debited twice.',
      points: [
        'Brokers and HTTP retries usually guarantee at-least-once delivery, not exactly-once.',
        'Redelivery is normal after timeouts, consumer rebalances and crashes.',
        'Side effects such as debits, emails and shipments are not safe to repeat.'
      ]
    },
    solution: {
      intro:
        'Give every message a unique ID. Before applying the effect, check whether that ID was already processed. Record the ID in the same transaction as the effect, so the two stay in step.',
      points: [
        '**Message ID:** the producer sets a unique ID, such as the order ID plus the event type.',
        '**Check and record:** look the ID up in a processed table. If it exists, return without side effects.',
        '**Same transaction:** write the effect and the processed ID together. A crash before commit means a clean retry.',
        '**Pass keys outward:** when calling an external API, send the same ID as its idempotency key.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
      'The processed-ID table grows. Prune IDs older than the redelivery window.',
      'This works best when the effect and the ID live in one database. External effects need the provider to honour idempotency keys.',
      'Concurrent duplicates are stopped by a unique constraint on the ID, not by the existence check alone.'
    ],
    avoidWhen: [
      'The operation is naturally idempotent, such as "set status to shipped".',
      'Your broker already gives end-to-end exactly-once processing for this use case, and you have verified it.'
    ],
    related: [
      { href: '/patterns/transactional-outbox/', label: 'Transactional outbox' },
      { href: '/patterns/saga/', label: 'Saga' }
    ]
  },
  {
    slug: 'cache-aside',
    title: 'Cache-Aside',
    category: 'Scale & Traffic',
    summary: 'Read from the cache first, load from the database on a miss, and delete the cache key on every write.',
    problem: {
      title: 'The same hot rows overload the database',
      scenario:
        'A product page reads product 42 about 4,000 times a minute. Every read goes to the database, which is now at 90% CPU. Indexes help a little, but the read volume keeps growing.',
      points: [
        'Hot data is read far more often than it changes, so most database work repeats the same answer.',
        'Writing to the cache on every update risks races that leave stale or missing values.',
        'A cache is a second source of truth, and the two can drift apart.'
      ]
    },
    solution: {
      intro:
        'The application owns the cache. Reads check the cache first and load from the database on a miss, then store the result with a time to live. Writes update the database, then delete the cache key.',
      points: [
        '**Read path:** a hit returns immediately. A miss loads from the database and sets the key with a TTL.',
        '**Write path:** update the database first, then delete the key. The next read reloads the new value.',
        '**Bound staleness:** the TTL caps how long a missed invalidation can live.',
        '**Protect the database:** coalesce concurrent misses for hot keys, so an expiring key does not cause a stampede.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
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
        label: 'application.yml',
        language: 'yaml',
        code: `spring:
  cache:
    type: redis
    redis:
      time-to-live: 10m`
      }
    ],
    tradeoffs: [
      'Readers can see a value up to one TTL old if an invalidation fails.',
      'A popular key expiring at once sends a burst of misses to the database, which is a stampede.',
      'The cache is another moving part to run, monitor and size.'
    ],
    avoidWhen: [
      'The data must be read-your-writes consistent, such as a balance the user has just changed.',
      'The database already answers the query in a few milliseconds and the load is low.'
    ]
  },
  {
    slug: 'rate-limiter',
    title: 'Rate Limiter',
    category: 'Scale & Traffic',
    summary: 'Cap how many requests each client can make, allow short bursts, and reject the excess quickly so the rest of the system stays healthy.',
    problem: {
      title: 'One client floods the API',
      scenario:
        'A partner integration has a retry bug and sends 2,000 search requests a second. The search service runs out of database connections, and every other client sees slow responses or errors.',
      points: [
        'Without limits, one client can use capacity that belongs to everyone.',
        'Overload spreads: slow requests hold resources, and the timeouts cause more retries.',
        'Paid third-party quotas can be used up in minutes.'
      ]
    },
    solution: {
      intro:
        'Track each client’s budget with a token bucket. Each request spends a token, and tokens refill at a steady rate up to a capacity. A request with no token gets 429 Too Many Requests with a Retry-After header.',
      points: [
        '**Bucket per client:** the key is an API key, user ID or IP address, depending on the trust model.',
        '**Burst and rate:** the capacity allows short bursts, and the refill rate sets the sustained limit.',
        '**Reject early:** answer 429 at the edge, before the request reaches the expensive parts of the system.',
        '**Share the state:** with several instances, keep the counters in a shared store such as Redis, or accept per-instance limits.'
      ]
    },
    code: [
      {
        label: 'Java / Bucket4j',
        language: 'java',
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
      'The map of buckets grows with every client. Evict idle keys, or use a bounded cache.',
      'With per-instance buckets, N nodes allow N times the limit unless the state is shared.',
      'Clients must honour Retry-After, or they will be rejected over and over. Limits also need product input.'
    ],
    avoidWhen: [
      'Internal batch jobs that must finish. Throttling only delays their work.',
      'Traffic is far below capacity, so the extra code is not earning its keep.'
    ]
  },
  {
    slug: 'dead-letter-queue',
    title: 'Dead-Letter Queue',
    category: 'Messaging',
    summary: 'Move messages that keep failing out of the main flow into a separate queue, so one bad message cannot block everything behind it.',
    problem: {
      title: 'One poison message blocks the whole partition',
      scenario:
        'Message P-7 has a payload the consumer cannot parse. Each attempt fails, and the broker redelivers it forever. Every message behind it in the same partition waits, and consumer lag keeps growing.',
      points: [
        'A message that always fails is a poison message, and endless retries stall the queue.',
        'Dropping failed messages silently loses data.',
        'Engineers need the message and the error to investigate, not just a line in a log.'
      ]
    },
    solution: {
      intro:
        'After a bounded number of attempts, publish the failed message to a dead-letter topic or queue, along with the error and the original metadata. The main consumer moves on. Engineers inspect the dead-letter queue, fix the cause, and replay the messages.',
      points: [
        '**Bounded retries:** retry a few times with a short backoff to catch transient faults.',
        '**Park with context:** the dead-letter record keeps the payload, headers, exception and attempt count.',
        '**Alert and own it:** a growing dead-letter queue is an incident. Give it an owner, a dashboard and an alert.',
        '**Replay safely:** after a fix, move the messages back to the main topic. Consumers must be idempotent.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Kafka',
        language: 'java',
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
      'Replays change the order. A replayed message can arrive after newer messages for the same key.',
      'The dead-letter queue becomes a dumping ground unless someone watches it. Alert on its depth.',
      'Deserialisation failures happen before the listener runs, so they need an ErrorHandlingDeserializer.'
    ],
    avoidWhen: [
      'Failures are always transient, and retrying until success is acceptable.',
      'No one will look at the dead-letter queue. Parking messages there only hides the problem.'
    ],
    related: [
      { href: '/patterns/idempotent-consumer/', label: 'Idempotent consumer' },
      { href: '/patterns/transactional-outbox/', label: 'Transactional outbox' }
    ]
  }
];

export const getPatternBySlug = (slug: string) => systemPatterns.find(pattern => pattern.slug === slug);
