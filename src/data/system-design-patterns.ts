// System design patterns: each entry is one problem a system faces and the pattern that solves it.
// Add a pattern by adding an object here, then add its scene in src/components/patterns/scenes.ts,
// and a blog post at src/content/blog/<slug>.mdx that renders <PatternArticle slug="<slug>" />.
// Extra stack samples (Spring WebFlux, .NET, Node.js) live in src/data/pattern-code/ and are merged below.
import { groupACode } from './pattern-code/group-a';
import { groupBCode } from './pattern-code/group-b';
import { groupCCode } from './pattern-code/group-c';
import { groupDCode } from './pattern-code/group-d';
import { groupECode } from './pattern-code/group-e';
import { groupFCode } from './pattern-code/group-f';
import { springBootCode } from './pattern-code/spring-boot';
import { cacheStrategyCode } from './pattern-code/cache-strategies';

export type PatternCategory = 'Microservices' | 'Resilience' | 'Data Consistency' | 'Scale & Traffic' | 'Messaging' | 'Observability' | 'Release & Operations';

export const patternCategories: PatternCategory[] = [
  'Microservices',
  'Resilience',
  'Data Consistency',
  'Scale & Traffic',
  'Messaging',
  'Observability',
  'Release & Operations'
];

export interface PatternCode {
  label: string;
  language: string;
  code: string | string[];
  notes?: string[]; // shown below the code in this tab; supports `code` and **bold**
}

export interface RelatedPost {
  href: string;
  label: string;
}

export interface PatternAlternatives {
  title: string;
  intro: string;
  options: {
    title: string;
    body: string;
    fitsWhen: string;
    watchOut: string;
    code?: PatternCode[]; // optional example shown under this option
  }[];
  choose?: string[]; // short guidance: which option fits which situation
  reading?: RelatedPost[]; // further reading shown at the end of the section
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
  implementationIntro?: string[]; // paragraphs shown above the code tabs
  code?: PatternCode[];
  alternatives?: PatternAlternatives; // other ways to solve the same problem, shown after the code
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
    implementationIntro: [
      'A circuit breaker wraps a call to another service, like a fuse on an electrical circuit. It counts how many recent calls failed. When failures pass a threshold, it "opens" and stops sending calls for a while, so the caller fails fast and the struggling service gets room to recover. After the wait, it lets a few trial calls through to check whether the dependency is back.',
      'In the checkout example below, the breaker sits in front of the payment call. It watches the last 20 calls. If half of them fail, it stops calling the payment service for 30 seconds and returns a "pending" response instead. The settings live in application.yml, and each tab explains how its breaker applies them.'
    ],
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
        code: [`@Service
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
}`, `# file: application.yml
resilience4j:
  circuitbreaker:
    instances:
      payment:                                   # matches @CircuitBreaker(name = "payment")
        slidingWindowSize: 20                    # judge the last 20 calls
        failureRateThreshold: 50                 # open when 50% of them fail
        waitDurationInOpenState: 30s             # stay open 30 seconds before trying again
        permittedNumberOfCallsInHalfOpenState: 3 # allow 3 trial calls when half-open`],
        notes: [
          '**How it works here:** Spring wraps `charge()` in a proxy, so every call goes through the breaker named `payment`.',
          '**Closed:** calls go to the payment service. The breaker records each result in the last 20 calls.',
          '**Open:** when 50% of those calls fail, the breaker opens. For the next 30 seconds, `charge()` does not run at all. Spring calls `chargeFallback`, which returns a `pending` response right away.',
          '**Half-open:** after 30 seconds, 3 trial calls are let through. If they succeed, the breaker closes. If at least half of them fail, it opens again for another 30 seconds.'
        ]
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
      { href: '/blog/circuit-breaker/', label: 'Circuit breaker' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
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
    related: [{ href: '/blog/circuit-breaker/', label: 'Circuit breaker' }]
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
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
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
      { href: '/blog/transactional-outbox/', label: 'Transactional outbox' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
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
      { href: '/blog/transactional-outbox/', label: 'Transactional outbox' },
      { href: '/blog/saga/', label: 'Saga' }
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
        code: [`@Service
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
}`, `# file: application.yml
spring:
  cache:
    type: redis
    redis:
      time-to-live: 10m`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-catalog</artifactId>
    <version>1.0.0</version>
    <name>product-catalog</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- @Cacheable and @CacheEvict, backed by Redis -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-cache</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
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
    slug: 'caching-techniques',
    title: 'Caching Techniques Compared',
    category: 'Scale & Traffic',
    summary: 'Where a cache sits, who loads it, when the database is written, and what gets evicted. A map of every caching technique and how they differ.',
    problem: {
      title: 'Caching works until the cache and the database disagree',
      scenario:
        'A catalog team adds Redis to speed up product pages. Reads get faster, then a price change shows the old value for ten minutes, a flash sale floods the database when a hot key expires, and an analytics job fills the cache with rows nobody reads. Each symptom needs a different technique, and most teams pick one without knowing the others exist.',
      points: [
        'A cache is a copy. The question is always who keeps the copy correct, and how stale it may be.',
        'Writes, reads, expiry and memory limits each need a choice, and the choices interact.',
        'Each technique trades speed, consistency, write cost and failure risk differently.'
      ]
    },
    solution: {
      intro:
        'Every caching technique answers the same few questions: where the copy lives, who loads it on a miss, when the database sees a write, and what leaves the cache when it is full or stale. The five read and write policies below each answer those questions in a different way. Each one has its own detailed post, linked in the table in the article.',
      points: [
        '**Read and write policies:** cache-aside, read-through, write-through, write-behind and write-around decide who loads the cache and when the database is written.',
        '**Placement:** in-process, distributed, or at the edge (CDN and HTTP caches) decides how many copies exist and how far they are from the caller.',
        '**Eviction and expiry:** LRU, LFU, TTL and FIFO decide what leaves the cache, and TTLs bound how stale a value can be.',
        '**Invalidation and stampedes:** explicit deletes, versioned keys, coalescing and TTL jitter keep the copy correct when many readers hit a key at once.'
      ]
    },
    tradeoffs: [
      'Faster reads usually mean more staleness, more copies, or more work on writes. You cannot remove all three.',
      'Each added layer, such as a local cache in front of Redis, adds another copy to keep correct.',
      'A cache hides slow queries. When the cache is cold or down, the database sees the full load at once.'
    ],
    avoidWhen: [
      'The database already answers in a few milliseconds at your load. Measure first, then cache the hot path only.',
      'The data must always be exact, such as a balance the user has just changed. Read from the source of truth for those reads.'
    ],
    alternatives: {
      title: 'The rest of the caching toolbox',
      intro:
        'The five policies above decide how reads and writes flow. These five topics decide how the cache is sized, shared, refreshed and protected. Most production caches use one policy from the first group and several from this one.',
      options: [
        {
          title: 'Refresh-ahead',
          body:
            'The cache reloads a key shortly before it expires, while it is still being read. Readers keep getting hits, and the expiry never lands on a user request. The cost is loads for keys that may not be read again.',
          fitsWhen: 'A few hot keys are read constantly, and a miss on them would be noticed, such as a home page feed.',
          watchOut: 'It reloads keys that nobody reads again. Refresh only keys that were read recently.'
        },
        {
          title: 'Eviction policies: LRU, LFU, TTL and FIFO',
          body:
            'When the cache is full, something must go. LRU drops the least recently used key and suits most workloads. LFU drops the least frequently used key and suits a stable hot set. TTL drops keys after a fixed age and bounds staleness. FIFO drops the oldest insert and is simple but rarely the best choice.',
          fitsWhen: 'Memory is limited, and you must decide what to drop. Pick LRU by default, LFU for steady hot sets, and always add a TTL for data that changes.',
          watchOut: 'A large scan or batch job can push hot keys out under LRU. A TTL bounds age, not memory, so it does not replace a size limit.'
        },
        {
          title: 'Placement: in-process, distributed, CDN and HTTP',
          body:
            'An in-process cache such as Caffeine, IMemoryCache or lru-cache has no network hop, but each instance keeps its own copy. A distributed cache such as Redis or Memcached is shared by all instances, at the cost of a network call. A CDN or HTTP cache sits at the edge and serves responses marked with Cache-Control and ETag headers.',
          fitsWhen: 'Use in-process for small, read-only lookups per instance, distributed for state that all instances must share, and CDN or HTTP for public responses.',
          watchOut: 'In-process copies drift apart across instances. A distributed cache adds a dependency that can fail, so decide what happens when it is down.'
        },
        {
          title: 'Invalidation: TTL, explicit delete and versioned keys',
          body:
            'Invalidation keeps the copy matched to the source. A TTL accepts staleness up to its length. An explicit delete or evict on write removes the key as soon as the data changes. A versioned key puts a version in the name, so a new version is read from the source and the old entries are never read again.',
          fitsWhen: 'Use an explicit delete when readers must see a change quickly, a TTL when a little staleness is fine, and versioned keys when one change touches many keys.',
          watchOut: 'A missed delete leaves stale data until the TTL expires. Versioned keys leave old entries behind until they are evicted.'
        },
        {
          title: 'Stampede protection: coalescing, locks and jitter',
          body:
            'When a hot key expires, many requests miss at once and all hit the database. Request coalescing lets one loader run per key while the others wait for its result. A per-key lock does the same across instances. TTL jitter adds a small random offset to each expiry, so keys written together do not expire together.',
          fitsWhen: 'Hot keys with many concurrent readers, such as a product page during a sale.',
          watchOut: 'Waiting requests add latency. A lock needs a timeout, so a dead loader does not block every reader.'
        }
      ],
      choose: [
        'Start with cache-aside. It is the simplest policy and works with any cache.',
        'Move to read-through when every read follows one loading rule and you want that rule in one place.',
        'Add write-through when readers must see writes at once and you can afford two writes per update.',
        'Use write-behind for write-heavy counters where a few seconds of loss on a crash is acceptable.',
        'Use write-around for data that is written in bulk and rarely read back soon.',
        'Always set a TTL and a size limit, whatever policy you choose.'
      ],
      reading: [
        { href: '/blog/cache-aside/', label: 'Cache-aside' },
        { href: '/blog/read-through/', label: 'Read-through' },
        { href: '/blog/write-through/', label: 'Write-through' },
        { href: '/blog/write-behind/', label: 'Write-behind' },
        { href: '/blog/write-around/', label: 'Write-around' }
      ]
    },
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/read-through/', label: 'Read-through' },
      { href: '/blog/write-through/', label: 'Write-through' },
      { href: '/blog/write-behind/', label: 'Write-behind' },
      { href: '/blog/write-around/', label: 'Write-around' }
    ]
  },
  {
    slug: 'read-through',
    title: 'Read-Through',
    category: 'Scale & Traffic',
    summary: 'The cache owns the loader. Callers ask only the cache, and on a miss the cache loads the value from the database itself.',
    problem: {
      title: 'Every service copies the same miss logic',
      scenario:
        'Four services read product 42 from PostgreSQL on a cache miss. Each one has its own copy of the miss code. The search service forgets the TTL, so its key never expires, and it keeps serving a price from three weeks ago.',
      points: [
        'The loading rule is copied, and the copies drift apart.',
        'One caller that skips the TTL keeps stale data for good.',
        'Each caller handles misses its own way, so the database load per miss is not controlled in one place.'
      ]
    },
    solution: {
      intro:
        'Give the cache the loader. Callers ask the cache for a key and nothing else. On a miss, the cache runs the loader, stores the value with a TTL, and returns it. The loading rule lives in one place.',
      points: [
        '**One loader:** the rule for loading a product is written once, next to the cache.',
        '**The cache sets the TTL,** so no caller can store a key without one.',
        '**Every miss takes one path,** which makes misses easy to measure and to protect with request coalescing.'
      ]
    },
    tradeoffs: [
      'The loader is on the read path. A slow query makes every miss slow.',
      'The cache needs a way to run a loader. In-process caches have one. Not every Redis client does.',
      'Concurrent misses for the same key can still reach the database together unless loads are coalesced.'
    ],
    avoidWhen: [
      'Only one service reads the data, and its cache-aside code is short.',
      'The reads do not follow one lookup rule. Search results and reports have many shapes and do not fit one loader.'
    ],
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/write-through/', label: 'Write-through' },
      { href: '/blog/write-behind/', label: 'Write-behind' },
      { href: '/blog/write-around/', label: 'Write-around' }
    ]
  },
  {
    slug: 'write-through',
    title: 'Write-Through',
    category: 'Scale & Traffic',
    summary: 'Every write updates the database and the cache before it returns, so the cache never lags behind a successful write.',
    problem: {
      title: 'A price change reaches the database, but not the cache',
      scenario:
        'The pricing team changes product 42 from 19.99 to 14.99. The write goes to PostgreSQL. The cache still holds 19.99, so product pages show the old price for the next 10 minutes. Checkout charges 14.99, and the page and the receipt disagree.',
      points: [
        'Readers see the old value until the TTL expires.',
        'A cache update that runs later, in a separate job, can run late or not at all.',
        'Two stores written in separate steps can disagree after a partial failure.'
      ]
    },
    solution: {
      intro:
        'Update the database and the cache in the same write path, before the write returns. The database is written first. The cache then gets the new value, so the next read sees it without waiting for a TTL.',
      points: [
        '**Database first:** the cache is only updated after the database write succeeds.',
        '**Reads stay simple:** reads hit the cache and find the new value straight away.',
        '**Bounded failures:** if the cache write fails, the TTL limits how long the old value can live.'
      ]
    },
    tradeoffs: [
      'Every write pays for two stores, so write latency is the sum of both.',
      'If the cache write fails after the database commit, the cache holds the old value until the TTL expires.',
      'Write-through only fills the cache for data that is written. Keys that are read but never written still need a loader.'
    ],
    avoidWhen: [
      'Writes are very frequent. Each one would wait on two stores, so batch them or use write-behind.',
      'The cache must never be the reason a request fails, and the TTL is too long for the staleness you accept.'
    ],
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/read-through/', label: 'Read-through' },
      { href: '/blog/write-behind/', label: 'Write-behind' },
      { href: '/blog/write-around/', label: 'Write-around' }
    ]
  },
  {
    slug: 'write-behind',
    title: 'Write-Behind',
    category: 'Scale & Traffic',
    summary: 'A write updates the cache and returns at once. A background flush writes the database later, in batches.',
    problem: {
      title: 'Counters overload the database one row at a time',
      scenario:
        'A product page gets 40,000 views a minute. Each view runs an UPDATE on the same row of product_stats. The row lock queues up, latency climbs, and every other query on that table slows down too.',
      points: [
        'A hot row takes one write at a time, so throughput is capped by its lock.',
        'Most of the work is repeated small updates to the same key.',
        'The writes compete with reads on the same table, so reads slow down as well.'
      ]
    },
    solution: {
      intro:
        'Record each change in memory and return at once. A background job sums the pending changes for each key and writes one update per key every few seconds. Thousands of small writes become one update per key.',
      points: [
        '**Write path:** a memory update, with no database call.',
        '**Flush path:** every 5 seconds, one update per key with the summed change.',
        '**Failed batches go back** into memory and are retried on the next flush.'
      ]
    },
    tradeoffs: [
      'Changes that are queued but not flushed are lost if the process crashes. The loss is bounded by the flush interval.',
      'Readers that go to the database see values that are seconds old.',
      'A failed batch must be put back, and two flushes must not run at once. Both need care in the code.'
    ],
    avoidWhen: [
      'Each write must be durable before the request returns, such as an order or a payment.',
      'Users read the value right after writing it, and a delay of a few seconds would be visible.'
    ],
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/read-through/', label: 'Read-through' },
      { href: '/blog/write-through/', label: 'Write-through' },
      { href: '/blog/write-around/', label: 'Write-around' }
    ]
  },
  {
    slug: 'write-around',
    title: 'Write-Around',
    category: 'Scale & Traffic',
    summary: 'A write goes straight to the database and skips the cache. Reads fill the cache only for keys that are actually asked for.',
    problem: {
      title: 'Bulk writes push hot keys out of the cache',
      scenario:
        'A nightly job archives 2 million order rows, and each write also sets a cache key. The cache fills in minutes, and the hot product keys are evicted to make room. The product pages are slow until morning traffic rebuilds the cache, and nobody reads most of the archived orders.',
      points: [
        'Data that is written and never read still takes cache space.',
        'Eviction removes the keys that users read most, so the cost lands on the busiest reads.',
        'Caching on write does work that most reads never use.'
      ]
    },
    solution: {
      intro:
        'Skip the cache on writes. The write goes to the database only. A key enters the cache when it is first read, as in cache-aside, so the cache holds what people actually use.',
      points: [
        '**Write path:** the database only. The cache is not touched.',
        '**Read path:** a miss loads the row and stores it with a TTL.',
        '**Updates evict:** a changed row removes its cache key, so readers do not see the old value.'
      ]
    },
    tradeoffs: [
      'A read right after a write misses the cache and goes to the database, so write-then-read flows are slower.',
      'If an update forgets to evict its key, readers see the old value until the TTL expires.',
      'After a deploy or a cache flush, every cold read hits the database at once.'
    ],
    avoidWhen: [
      'Users read the data right after writing it, such as a profile they just edited, and the extra miss would be visible.',
      'The data is small and hot from the start, so warming the cache on write is what keeps latency low.'
    ],
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/read-through/', label: 'Read-through' },
      { href: '/blog/write-through/', label: 'Write-through' },
      { href: '/blog/write-behind/', label: 'Write-behind' }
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
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' },
      { href: '/blog/transactional-outbox/', label: 'Transactional outbox' }
    ]
  },
  {
    slug: 'api-gateway',
    title: 'API Gateway',
    category: 'Microservices',
    summary: 'Put one entry point in front of many services, so authentication, routing and rate limits live in one place.',
    problem: {
      title: 'Clients know too much about the internal system',
      scenario:
        'A mobile app calls the orders, catalog and payments services directly. Each service implements its own token checks, and each one has its own host name. Moving the catalog to a new service breaks every app that has the old address, and a partner can call the payments service at any rate.',
      points: [
        'Clients are coupled to the internal layout, so every service move is a client change.',
        'Every service repeats authentication, logging and rate-limit logic, and the copies drift apart.',
        'There is no single place to see or control who is calling what.'
      ]
    },
    solution: {
      intro:
        'Place an API gateway at the edge. Clients call one address, and the gateway authenticates the request, routes it to the right service, and applies limits before anything reaches the backend.',
      points: [
        '**One address:** clients see a stable public API, whatever the internal services look like.',
        '**Cross-cutting concerns at the edge:** token checks, API keys, quotas, TLS and request logging live in one place.',
        '**Routing:** paths and versions map to services, so services can be split, merged or moved behind the same URL.',
        '**Keep it thin:** the gateway routes and checks. Business logic stays in the services, or the gateway becomes a new monolith.'
      ]
    },
    tradeoffs: [
      'The gateway is a critical path. It needs high availability, health checks and its own capacity planning.',
      'Routing logic in the gateway can drift into business rules. Keep the gateway thin and review it like any shared component.',
      'An extra network hop adds a little latency to every call.'
    ],
    avoidWhen: [
      'There is a single service with one client, so the gateway would only add a hop.',
      'Services must be called directly for latency-critical internal traffic. Use a service mesh or internal routing there instead.'
    ],
    related: [
      { href: '/blog/backend-for-frontend/', label: 'Backend for frontend' },
      { href: '/blog/rate-limiter/', label: 'Rate limiter' }
    ]
  },
  {
    slug: 'backend-for-frontend',
    title: 'Backend for Frontend',
    category: 'Microservices',
    summary: 'Give each client type its own backend, so the API fits the screens it serves instead of one generic shape for everyone.',
    problem: {
      title: 'One generic API fits no client well',
      scenario:
        'Web and mobile share one generic API. The response carries every field either app might need, so mobile downloads about 48 KB to show 6 KB. Each new screen on one client forces a change to the shared API, and the mobile team waits on the web team.',
      points: [
        'The shared response is shaped for the most demanding client and wastes bandwidth for the rest.',
        'Client-specific needs pile up in one API, which becomes hard to change safely.',
        'Teams that own the UI queue behind teams that own the shared API.'
      ]
    },
    solution: {
      intro:
        'Build one backend for each frontend. Each BFF calls the internal services, combines their answers, and returns exactly the shape its client needs. The team that builds the client owns its BFF.',
      points: [
        '**One API per client:** the web BFF returns dense tables, and the mobile BFF returns small cards.',
        '**Aggregate on the server:** a BFF makes several service calls and returns one response, which saves round trips on slow networks.',
        '**Independent change:** a new mobile screen changes only the mobile BFF.',
        '**Keep the BFF thin:** it adapts and combines. Domain rules stay in the services.'
      ]
    },
    alternatives: {
      title: 'You do not always need a BFF per channel',
      intro:
        'A separate BFF for every channel is the cleanest split, but it is not the only way to get client-shaped responses. Each option below trades ownership and deploy independence for less infrastructure. Pick the one that matches how many channels you run, how different their screens are, and how many teams own them.',
      options: [
        {
          title: '1. One BFF that adapts by channel',
          body:
            'One service serves every channel. Spring Mobile reads the User-Agent header that the client sends and gives the controller a Device object. Each channel has a mapper that claims the devices it serves, so the channels share one deploy and one owner, but their response shapes stay apart.',
          fitsWhen: 'Two or three channels with similar data, owned by one team.',
          watchOut: 'Keep each mapper in its own file. Without that, the BFF turns into one large file full of `if (device.isMobile())` branches. Also make sure the client or gateway forwards the User-Agent header.',
          code: [
            {
              label: 'Spring Boot (Java)',
              language: 'java',
              code: `@Configuration
public class DeviceConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new DeviceResolverHandlerInterceptor());
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(new DeviceHandlerMethodArgumentResolver());
    }
}

@RestController
@RequestMapping("/v1/home")
public class HomeController {

    private final CatalogClient catalog;
    private final OrderClient orders;
    private final List<HomeMapper> mappers;

    public HomeController(CatalogClient catalog, OrderClient orders, List<HomeMapper> mappers) {
        this.catalog = catalog;
        this.orders = orders;
        this.mappers = mappers;
    }

    @GetMapping
    public HomeView home(Device device, @AuthenticationPrincipal Jwt user) {
        // Spring Mobile has already read the User-Agent. The first mapper that claims this device wins.
        HomeMapper mapper = mappers.stream()
                .filter(m -> m.supports(device))
                .findFirst()
                .orElseThrow();

        // The service calls are the same for every channel. Only the counts and the shape differ.
        HomeData data = new HomeData(
                catalog.featured(user.getSubject(), mapper.featuredCount()),
                orders.recentSummaries(user.getSubject(), mapper.orderCount()));
        return mapper.toView(data);
    }
}

public interface HomeMapper {
    boolean supports(Device device);
    int featuredCount();
    int orderCount();
    HomeView toView(HomeData data);
}

@Component
public class DesktopHomeMapper implements HomeMapper {

    public boolean supports(Device device) { return device.isNormal(); }
    public int featuredCount() { return 12; }
    public int orderCount() { return 10; }

    public HomeView toView(HomeData data) {
        // Dense rows with price, stock and order status, for a wide table on screen.
        return new HomeView(
                data.featured().stream().map(DesktopRow::from).toList(),
                data.orders().stream().map(OrderRow::withLineItems).toList());
    }
}

@Component
public class MobileHomeMapper implements HomeMapper {

    // Phones and tablets both get the card layout.
    public boolean supports(Device device) { return device.isMobile() || device.isTablet(); }
    public int featuredCount() { return 5; }
    public int orderCount() { return 3; }

    public HomeView toView(HomeData data) {
        // Small cards with a thumbnail, and order summaries without line items.
        return new HomeView(
                data.featured().stream().map(MobileCard::from).toList(),
                data.orders().stream().map(OrderSummary::from).toList());
    }
}

// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <!-- Spring Mobile targets javax.servlet, so use Spring Boot 2.7 rather than 3.x. -->
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>2.7.18</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>home-bff</artifactId>
    <version>1.0.0</version>
    <name>home-bff</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- Reads the Jwt used by @AuthenticationPrincipal -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
        </dependency>

        <!-- Device detection from the User-Agent header -->
        <dependency>
            <groupId>org.springframework.mobile</groupId>
            <artifactId>spring-mobile-device</artifactId>
            <version>1.1.5.RELEASE</version>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>

# file: application.properties
# Spring Boot reads the Jwt issuer and the base URLs of the services that the mappers call.
spring.application.name=home-bff
server.port=8081
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://auth.example.com/realms/shop
catalog.base-url=http://catalog-service
orders.base-url=http://orders-service`
            }
          ]
        },
        {
          title: '2. Let the client choose the fields',
          body:
            'Expose one API where the client asks for the fields it needs. GraphQL does this by default: the query names the fields, and the server returns only those. In REST, the same idea works with sparse fieldsets (`?fields=id,title,thumbUrl`) or an `expand` parameter for nested data. Clients get the shape they need without a server per screen.',
          fitsWhen: 'Clients differ mostly in which fields they show, not in the screens they build.',
          watchOut: 'Clients can ask for expensive queries. Add depth limits, query cost checks or persisted queries. HTTP caching is also harder than with fixed URLs.'
        },
        {
          title: '3. Trim responses at the API gateway',
          body:
            'The API gateway removes fields, renames them or routes by header using transformation plugins or mapping templates. A gateway such as Kong, Apigee or AWS API Gateway can do this without any new service. It is a good place for simple trimming and routing rules.',
          fitsWhen: 'The change is only removing or renaming fields, and no data needs to be combined.',
          watchOut: 'Gateways are weak at orchestration. Calling three services and merging the results belongs in a service, not in gateway policy.'
        },
        {
          title: '4. Thin adapters at the edge',
          body:
            'A small function at the CDN edge, such as Cloudflare Workers or Lambda@Edge, handles channel details: it reads device headers, picks image sizes and trims payloads. It then calls one shared API. The function holds no business logic and no state, so it is cheap to run and deploy.',
          fitsWhen: 'Channel differences are about devices, images and caching, not about data.',
          watchOut: 'Edge runtimes have limits on time, memory and libraries. Keep domain rules out of the edge.'
        },
        {
          title: '5. Server-driven composition',
          body:
            'The backend returns a description of the screen: a list of sections, each with a component type and its data. One composition service serves every channel, and each client has a generic renderer that draws the sections. Screen changes ship from the server without a client release.',
          fitsWhen: 'Content-heavy apps with many screens that change often, where many clients render the same building blocks.',
          watchOut: 'The client renderer becomes a product of its own. Version the section types carefully, so old app builds keep working.'
        }
      ],
      choose: [
        '**One or two channels with the same data:** use one generic API with sparse fields.',
        '**Two to four channels, one team:** use one BFF with a mapper per channel.',
        '**Channels owned by separate teams that release on their own schedule:** keep a BFF per channel, as described above.',
        '**Clients that differ mainly in the fields they read, and you want each client to shape its own queries:** use GraphQL. The client names the fields in each query, so one schema serves every channel.',
        '**Only trimming or header routing:** use gateway transforms or edge adapters.',
        '**Frequent screen changes across many channels:** use server-driven composition.'
      ],
      reading: [
        { href: '/blog/graphql-explained-simply/', label: 'GraphQL Explained Simply: Why It Exists and How to Use It' }
      ]
    },
    tradeoffs: [
      'Each BFF is more code to build, deploy and monitor. The benefit is worth it when there are a few distinct clients, not dozens.',
      'Shared logic can be duplicated across BFFs. Move domain rules into services, not into several BFFs.',
      'Each BFF needs its own owner, or it turns into an unowned layer.'
    ],
    avoidWhen: [
      'There is one client, or the clients need the same data in the same shape.',
      'The clients are close enough that a configurable generic API is simpler to run.'
    ],
    related: [
      { href: '/blog/api-gateway/', label: 'API gateway' },
      { href: '/blog/database-per-service/', label: 'Database per service' }
    ]
  },
  {
    slug: 'database-per-service',
    title: 'Database per Service',
    category: 'Microservices',
    summary: 'Let each service own its data store, and reach that data only through the owner’s API, so schemas can change independently.',
    problem: {
      title: 'A shared database couples every team',
      scenario:
        'Orders, billing and shipping all read and write one database. A column rename in orders breaks billing reports and a shipping job. Every schema change needs a meeting, and no team can deploy without checking the others.',
      points: [
        'Shared tables are a hidden API. Any team can depend on them, and nobody owns them.',
        'Schema changes become cross-team projects, so the system changes more slowly over time.',
        'One team’s heavy query can slow down another team’s service.'
      ]
    },
    solution: {
      intro:
        'Each service gets its own datastore and is the only writer to it. Other services ask the owner through its API, or react to its events. The owner decides what its schema looks like and when it changes.',
      points: [
        '**Single owner:** only the service writes to its tables. The schema becomes a private implementation detail.',
        '**Reach data through the API:** billing asks orders for an order summary instead of joining into its tables.',
        '**Choose the right store per service:** a search service can use a different database from a ledger.',
        '**Plan for the cost:** cross-service queries and transactions move to APIs, events, or sagas.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
        code: `// billing-service: never reads the orders database
@Service
public class InvoiceService {

    private final OrdersClient orders;       // HTTP client for orders-service
    private final InvoiceRepository invoices; // billing's own database

    public InvoiceService(OrdersClient orders, InvoiceRepository invoices) {
        this.orders = orders;
        this.invoices = invoices;
    }

    public Invoice createInvoice(String orderId) {
        OrderSummary order = orders.getSummary(orderId);  // the owner's API
        return invoices.save(Invoice.from(order));       // billing's own table
    }
}`
      },
      {
        label: 'application.yml',
        language: 'yaml',
        code: `spring:
  datasource:
    url: jdbc:postgresql://billing-db:5432/billing
    username: \${BILLING_DB_USER}
    password: \${BILLING_DB_PASSWORD}`
      }
    ],
    tradeoffs: [
      'Queries that join across services now need API composition, a read model, or a reporting pipeline.',
      'Transactions spanning services need sagas and compensations instead of one commit.',
      'More databases means more operations work: backups, upgrades, monitoring and credentials for each one.'
    ],
    avoidWhen: [
      'A small team owns a small system, so the coordination cost of separate stores outweighs the benefit.',
      'Two services are so tightly coupled that they really are one service. Merge them first.'
    ],
    related: [
      { href: '/blog/cqrs/', label: 'CQRS' },
      { href: '/blog/saga/', label: 'Saga' },
      { href: '/blog/sharding/', label: 'Sharding' }
    ]
  },
  {
    slug: 'cqrs',
    title: 'CQRS',
    category: 'Data Consistency',
    summary: 'Split writes and reads into separate models, so commands can enforce rules while queries get a shape built for the screen.',
    problem: {
      title: 'One model cannot serve writes and reads equally well',
      scenario:
        'The order model enforces rules such as “an order can be paid once” and carries normalised tables for those checks. The support dashboard needs a joined view of customers, orders and shipments, filtered and sorted in five ways. The dashboard queries slow down the checkout writes on the same tables.',
      points: [
        'Write rules want a normalised model, while reads want a denormalised shape for each screen.',
        'Heavy reads compete with writes for the same connections, locks and indexes.',
        'Every new view means changing the model that protects the data.'
      ]
    },
    solution: {
      intro:
        'Use one model for commands, which change state and enforce invariants, and separate read models for queries. The write side publishes events, and projectors build each read model from them.',
      points: [
        '**Commands:** validate and apply changes in the write model, then publish what happened as an event.',
        '**Projectors:** consume events and maintain denormalised views, one per screen or query need.',
        '**Queries:** read the views directly, so they never touch the write model.',
        '**Eventual consistency:** a view may lag the write side briefly, so the UI should expect that.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
        code: `// Write side: commands enforce the rules and publish what happened.
@Service
public class OrderCommandService {

    private final OrderRepository orders;
    private final OutboxRepository outbox;

    public OrderCommandService(OrderRepository orders, OutboxRepository outbox) {
        this.orders = orders;
        this.outbox = outbox;
    }

    @Transactional
    public void markPaid(String orderId) {
        Order order = orders.findById(orderId).orElseThrow();
        order.markPaid();                       // domain rule lives in the model
        outbox.save(OutboxEvent.of(OrderPaid.from(order)));
    }
}

// Read side: a projector keeps the view current; queries never touch the write model.
@Component
public class OrderViewProjector {

    private final OrderViewRepository views;

    public OrderViewProjector(OrderViewRepository views) {
        this.views = views;
    }

    @KafkaListener(topics = "orders.events", groupId = "order-view")
    @Transactional
    public void on(OrderPaid event) {
        views.updateStatus(event.orderId(), "PAID");
    }
}`
      }
    ],
    tradeoffs: [
      'Two models to keep in step. Projectors must be idempotent and be able to rebuild a view from scratch.',
      'Reads can be stale for a short time, so the UI must handle “payment received, status updating”.',
      'More moving parts: events, projectors, and monitoring of the lag between write and read.'
    ],
    avoidWhen: [
      'Reads and writes are simple and the same model serves both well.',
      'The UI must show the result of a write immediately, and the team does not want to design around lag.'
    ],
    related: [
      { href: '/blog/transactional-outbox/', label: 'Transactional outbox' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'competing-consumers',
    title: 'Competing Consumers',
    category: 'Messaging',
    summary: 'Run several workers on one queue, so each message is handled by exactly one of them and throughput grows with the number of workers.',
    problem: {
      title: 'One consumer cannot keep up with the producer',
      scenario:
        'An order service publishes 120 messages a second to a queue. A single consumer processes about 40 a second. The backlog grows to 900,000 messages overnight, and the customers’ confirmation emails arrive hours late.',
      points: [
        'Throughput is capped by a single consumer, and the backlog only grows while the producer runs.',
        'Scaling the producer alone makes the imbalance worse.',
        'Every message waits behind the backlog, so latency becomes unpredictable.'
      ]
    },
    solution: {
      intro:
        'Start several consumers that read from the same queue or consumer group. The broker hands each message to one consumer, so the work is shared instead of repeated.',
      points: [
        '**Shared work:** each message is delivered to one consumer in the group, so adding consumers adds throughput.',
        '**Failover:** if a consumer dies before acknowledging, its message is redelivered to another.',
        '**Scale on backlog:** autoscale the consumers on queue depth or lag, then scale back down when the queue is empty.',
        '**Plan for the limits:** in Kafka, the consumer count cannot exceed the partition count for a topic.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Kafka',
        language: 'java',
        code: `@Component
public class ConfirmationEmailListener {

    private final EmailSender emailSender;

    public ConfirmationEmailListener(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    // Consumers in the same group share the topic's partitions.
    @KafkaListener(topics = "orders.events", groupId = "confirmation-emails", concurrency = "3")
    public void onOrderPlaced(OrderPlaced event) {
        emailSender.sendConfirmation(event.orderId()); // must be idempotent, see the idempotent consumer pattern
    }
}`
      },
      {
        label: 'application.yml',
        language: 'yaml',
        code: `spring:
  kafka:
    consumer:
      group-id: confirmation-emails
      enable-auto-commit: false
    listener:
      ack-mode: record`
      }
    ],
    tradeoffs: [
      'Ordering is not guaranteed across workers. Messages for the same key stay ordered only within one partition.',
      'Handlers must be idempotent, because a crashed worker’s message is redelivered.',
      'Extra workers can overload a downstream dependency. Limit concurrency to what the dependency can handle.'
    ],
    avoidWhen: [
      'Messages must be processed strictly in order for the whole stream, and one consumer is fast enough.',
      'The work is cheap and the producer is slow. A single consumer is simpler and fine.'
    ],
    related: [
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' },
      { href: '/blog/dead-letter-queue/', label: 'Dead-letter queue' }
    ]
  },
  {
    slug: 'load-shedding',
    title: 'Load Shedding',
    category: 'Resilience',
    summary: 'When a service is overloaded, refuse low-priority work quickly so the requests that matter still get served.',
    problem: {
      title: 'Overload makes everything slow',
      scenario:
        'A flash sale drives traffic to 140% of capacity. Requests queue up, latency reaches 9 seconds, and clients time out and retry. The retries add more load, so checkout slows down along with the browsing pages that caused the spike.',
      points: [
        'When a service accepts more work than it can finish, every request gets slower, including the important ones.',
        'Timeouts and retries multiply the load, which makes overload worse.',
        'A service that is drowning serves almost no one, even though it could serve many people if it refused some.'
      ]
    },
    solution: {
      intro:
        'Measure load and refuse work early when it is above capacity. Reject low-priority requests with a cheap 503 and Retry-After, and keep the capacity for requests that matter most.',
      points: [
        '**Decide early:** refuse at the edge of the service, before the request uses a thread, a connection or a database call.',
        '**Set priorities:** checkout and payments are kept, while browse, search and recommendations are shed first.',
        '**Keep it cheap:** a 503 with Retry-After costs almost nothing to produce, so the service can answer many refusals.',
        '**Recover automatically:** once load falls, the shedding stops and clients come back gradually.'
      ]
    },
    code: [
      {
        label: 'Java / servlet filter',
        language: 'java',
        code: `@Component
public class LoadSheddingFilter extends OncePerRequestFilter {

    private final Semaphore inFlight = new Semaphore(200);

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        boolean critical = request.getRequestURI().startsWith("/checkout");

        // Keep 50 permits free for critical traffic: shed everything else first.
        if (!critical && inFlight.availablePermits() < 50) {
            response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
            response.setHeader("Retry-After", "5");
            return;
        }
        if (!inFlight.tryAcquire()) {
            response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
            return;
        }
        try {
            chain.doFilter(request, response);
        } finally {
            inFlight.release();
        }
    }
}`
      }
    ],
    tradeoffs: [
      'Some users get refused, and the priority rules are a product decision as much as a technical one.',
      'Thresholds need tuning from real measurements. Too strict and the service idles; too loose and it still drowns.',
      'Shedding hides the root cause if nobody watches the rejection rate.'
    ],
    avoidWhen: [
      'The service has spare capacity most of the time and overload is rare. Scale out instead.',
      'Every request is equally important and no request can be refused, so only scaling or queuing will do.'
    ],
    related: [
      { href: '/blog/rate-limiter/', label: 'Rate limiter' },
      { href: '/blog/circuit-breaker/', label: 'Circuit breaker' }
    ]
  },
  {
    slug: 'canary-release',
    title: 'Canary Release',
    category: 'Release & Operations',
    summary: 'Send a small share of real traffic to a new version, compare it with the stable one, and roll back in seconds if it misbehaves.',
    problem: {
      title: 'A full release is an all-or-nothing bet',
      scenario:
        'A new version of checkout ships to every user at once. A bug in a rarely used payment path produces errors for 8% of requests. By the time the alerts fire, every customer has seen the failure, and the rollback takes twenty minutes of redeploys.',
      points: [
        'Testing cannot match production traffic, so some problems only appear at full load.',
        'A release that reaches everyone at once has no safe way to limit the damage.',
        'Slow rollbacks extend the outage, because the old version must be redeployed.'
      ]
    },
    solution: {
      intro:
        'Run the new version next to the stable one, and route a small, controlled share of real traffic to it. Compare its errors and latency with the stable version, grow the share if the metrics hold, and send everything back to the stable version if they do not.',
      points: [
        '**Deploy, then release:** the new version can be running with no users on it.',
        '**Start small:** route 1–5% of traffic first, and choose users or regions that tolerate issues.',
        '**Compare fairly:** judge the canary against the stable version under the same load, not against a fixed threshold.',
        '**Roll back by routing:** shifting traffic back takes seconds, with no redeploy.'
      ]
    },
    tradeoffs: [
      'Canaries need solid metrics, per version, for errors and latency. Without them, a canary is just a slow release.',
      'Both versions must work with the same data and APIs during the overlap, so schema changes need an expand-then-contract plan.',
      'Users in the canary can see inconsistent behaviour between requests, so keep sessions sticky where it matters.'
    ],
    avoidWhen: [
      'The change is trivial and fully covered by tests, and the traffic is too small for a meaningful comparison.',
      'The change cannot run alongside the old version, such as a destructive migration with no compatible path.'
    ],
    related: [
      { href: '/blog/api-gateway/', label: 'API gateway' },
      { href: '/blog/load-shedding/', label: 'Load shedding' }
    ]
  },
  {
    slug: 'sharding',
    title: 'Sharding',
    category: 'Scale & Traffic',
    summary: 'Split data across several databases by a key, so each one holds a slice of the load and capacity grows by adding shards.',
    problem: {
      title: 'One database cannot hold or serve all the data',
      scenario:
        'The orders table has grown to 4 billion rows. Writes slow down, the largest index no longer fits in memory, and vertical scaling has hit the limit of the largest machine available.',
      points: [
        'A single primary handles every write, so write throughput has a ceiling.',
        'Indexes and tables outgrow memory, so queries get slower over time.',
        'Hardware upgrades buy time but no long-term headroom.'
      ]
    },
    solution: {
      intro:
        'Pick a shard key, such as the customer ID, and map each key to one of several databases. A router computes the shard for each request, so each database serves a slice of the data and load.',
      points: [
        '**Choose the key well:** it should spread load evenly and appear in most queries, so requests reach one shard.',
        '**Route by hash or range:** a hash spreads keys evenly, while ranges keep neighbouring keys together.',
        '**Watch for hot keys:** one very active customer can overload a shard. Split such keys with a suffix or a composite key.',
        '**Plan resharding:** use consistent hashing or a directory of shard mappings, so adding shards does not move everything.'
      ]
    },
    code: [
      {
        label: 'Java',
        language: 'java',
        code: `public class ShardRouter {

    private final List<DataSource> shards; // one DataSource per shard

    public ShardRouter(List<DataSource> shards) {
        this.shards = List.copyOf(shards);
    }

    public DataSource shardFor(String customerId) {
        // Math.floorMod keeps the index non-negative even when hashCode is negative.
        int index = Math.floorMod(customerId.hashCode(), shards.size());
        return shards.get(index);
    }
}`
      }
    ],
    tradeoffs: [
      'Queries that span shards, such as a global report, must fan out to every shard and merge the results.',
      'Transactions across shards need sagas or two-phase commit, and both are costly.',
      'Changing the shard count with simple modulo hashing moves most keys. Consistent hashing or a shard directory limits that movement.'
    ],
    avoidWhen: [
      'The data fits comfortably on one well-sized database, and read replicas already meet the load.',
      'Most queries cannot be answered from one shard, so every request would fan out anyway.'
    ],
    related: [
      { href: '/blog/database-per-service/', label: 'Database per service' },
      { href: '/blog/cache-aside/', label: 'Cache-aside' }
    ]
  },
  {
    slug: 'strangler-fig',
    title: 'Strangler Fig',
    category: 'Microservices',
    summary: 'Replace a legacy system one slice at a time behind a facade, instead of rewriting it in one risky release.',
    problem: {
      title: 'A big-bang rewrite stalls and fails',
      scenario:
        'A ten-year-old monolith holds billing, orders and catalog in one deployable. A full rewrite is planned for two years. Halfway through, the business changes its rules, the rewrite falls behind, and the old system keeps running with no clear end date.',
      points: [
        'A rewrite delivers no value until the very end, so it is hard to fund and easy to cancel.',
        'The old and new systems drift apart while both change.',
        'A single cutover date concentrates all the risk in one night.',
        'Teams keep patching the legacy code because they cannot wait for the rewrite.'
      ]
    },
    solution: {
      intro:
        'Put a facade (a gateway or proxy) in front of the legacy system. Move one capability at a time to a new service, route its traffic there, and retire the old code once nothing uses it.',
      points: [
        'Clients call the facade and never see the migration. Routes decide which backend answers.',
        'Each slice is small, ships on its own, and can be rolled back by changing one route.',
        'The legacy system shrinks as slices are removed, until only the facade and remaining code are left.',
        'Pick slices with clear boundaries and few shared tables. Data ownership moves with the slice.'
      ]
    },
    code: [
      {
        label: 'Spring Cloud Gateway routes',
        language: 'yaml',
        code: `spring:
  cloud:
    gateway:
      routes:
        - id: invoices
          uri: http://invoices-service:8080
          predicates:
            - Path=/invoices/**
        - id: legacy-monolith
          uri: http://monolith:8080
          predicates:
            - Path=/**`
      }
    ],
    tradeoffs: [
      'The facade becomes a critical component and needs its own monitoring, scaling and ownership.',
      'Data still shared with the monolith needs a sync strategy during the migration, which adds temporary complexity.',
      'Migration can take years. Teams must keep funding it after the first slice is visible.'
    ],
    avoidWhen: [
      'The system is small enough that a planned rewrite is realistic in one release window.',
      'The legacy system cannot be fronted by a proxy, for example because its protocol or clients cannot be redirected.'
    ],
    related: [
      { href: '/blog/api-gateway/', label: 'API gateway' },
      { href: '/blog/database-per-service/', label: 'Database per service' }
    ]
  },
  {
    slug: 'service-discovery',
    title: 'Service Discovery',
    category: 'Microservices',
    summary: 'Let services find each other by name at runtime, so addresses can change without editing configuration.',
    problem: {
      title: 'Hard-coded addresses break as instances come and go',
      scenario:
        'The checkout service has the orders service address in its config file. Autoscaling starts three new orders instances and retires two old ones. Checkout keeps calling the dead addresses and returns errors until someone edits the config and redeploys.',
      points: [
        'Instance addresses change on every deploy, scale event or failure.',
        'Manual config edits are slow and easy to get wrong across many services.',
        'Clients keep sending traffic to instances that are no longer running.',
        'Load is uneven when clients cache one address and never see new instances.'
      ]
    },
    solution: {
      intro:
        'Each instance registers itself with a registry when it starts and removes itself when it stops. Clients look up a service name and receive the live addresses.',
      points: [
        'Instances send heartbeats. The registry evicts any instance that stops answering.',
        'Clients ask the registry by logical name, then pick an instance with client-side load balancing.',
        'In Kubernetes the platform does this with DNS and Services, so the same idea applies without a separate registry.',
        'Lookups should be cached briefly and refreshed, so a registry outage does not stop every call.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Cloud',
        language: 'java',
        code: `@Configuration
public class ClientConfig {

    @Bean
    @LoadBalanced
    RestTemplate restTemplate() {
        return new RestTemplate();
    }
}

@Service
public class CheckoutService {

    private final RestTemplate restTemplate;

    public CheckoutService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public Order fetchOrder(long id) {
        // "orders" is a service name, not a host. The load balancer resolves it.
        return restTemplate.getForObject("http://orders/orders/{id}", Order.class, id);
    }
}`
      }
    ],
    tradeoffs: [
      'The registry is another dependency. Run it highly available, and make clients tolerate short outages.',
      'Heartbeat timeouts create a window where dead instances still receive traffic.',
      'Client-side discovery puts load-balancing logic in every service. Server-side discovery moves it into the platform.'
    ],
    avoidWhen: [
      'There are only a few fixed hosts that rarely change, so a config file is simpler and clear enough.',
      'The platform already provides DNS-based discovery, and adding a registry would duplicate it.'
    ],
    related: [
      { href: '/blog/service-mesh-sidecar/', label: 'Sidecar and service mesh' },
      { href: '/blog/health-checks/', label: 'Health checks' }
    ]
  },
  {
    slug: 'service-mesh-sidecar',
    title: 'Sidecar and Service Mesh',
    category: 'Microservices',
    summary: 'Move retries, encryption and metrics out of application code and into a proxy that runs beside each service.',
    problem: {
      title: 'Every service reimplements the network',
      scenario:
        'Twenty services are written in four languages. Each one has its own retry rules, timeouts and TLS setup. A security review asks for mutual TLS everywhere, and each team estimates weeks of work. Some services have no metrics at all.',
      points: [
        'Network behaviour differs by language and by team, so it is hard to reason about in production.',
        'Security changes such as mTLS require changes in every service.',
        'Observability is inconsistent, so cross-service problems are hard to see.',
        'Fixing a retry bug means redeploying many services.'
      ]
    },
    solution: {
      intro:
        'Run a proxy (the sidecar) next to each service instance. All traffic goes through the proxies. A control plane configures every proxy from one place.',
      points: [
        'The proxy handles mTLS, retries, timeouts, and request metrics for the service it sits beside.',
        'The application code calls its neighbour as before, and the proxy does the rest.',
        'The control plane pushes policy and certificates to all proxies, so a rule change applies without redeploying services.',
        'Retries must be bounded. Retrying on every hop can multiply load during an outage.'
      ]
    },
    code: [
      {
        label: 'Istio: retries and strict mTLS',
        language: 'yaml',
        code: `apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: orders
spec:
  hosts:
    - orders
  http:
    - route:
        - destination:
            host: orders
      retries:
        attempts: 3
        perTryTimeout: 2s
        retryOn: 5xx,connect-failure
---
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
spec:
  mtls:
    mode: STRICT`
      }
    ],
    tradeoffs: [
      'Each pod gets an extra proxy, which uses CPU, memory and adds a small amount of latency.',
      'A mesh adds a control plane to operate, upgrade and debug.',
      'Some failures move out of view. Teams need to know which layer retried or rejected a request.'
    ],
    avoidWhen: [
      'There are only a few services, and a shared client library already handles retries and TLS well.',
      'The team cannot yet run the platform reliably. A mesh that is misconfigured can break everything at once.'
    ],
    related: [
      { href: '/blog/retry-with-backoff/', label: 'Retry with backoff and jitter' },
      { href: '/blog/service-discovery/', label: 'Service discovery' }
    ]
  },
  {
    slug: 'api-composition',
    title: 'API Composition',
    category: 'Microservices',
    summary: 'Build one response by calling several services in parallel and merging their answers in a composer.',
    problem: {
      title: 'One screen needs data from many services',
      scenario:
        'The order page needs the order, the customer and the shipment. Each lives in its own service. The browser makes three calls, one waits for the others, and on a slow network the page takes seconds to render.',
      points: [
        'The client must know every service and the order in which to call them.',
        'Sequential calls add their latencies together.',
        'Mobile clients on poor networks pay the cost of every extra round trip.',
        'Joining data in the client duplicates logic across web, mobile and partner apps.'
      ]
    },
    solution: {
      intro:
        'A composer endpoint receives one request, calls the needed services in parallel, joins the results, and returns one view shaped for the client.',
      points: [
        'Independent calls run in parallel, so the total latency is close to the slowest call, not the sum.',
        'Each service keeps its own data and API. The join happens in the composer, not in a shared database.',
        'Set a timeout per downstream call. If a non-essential part is slow, return the rest and mark that part unavailable.',
        'Composition is read-only. Writes should go directly to the owning service.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot',
        language: 'java',
        code: `@GetMapping("/order-view/{id}")
public OrderView orderView(@PathVariable long id) {
    CompletableFuture<Order> order =
            CompletableFuture.supplyAsync(() -> orders.get(id), pool);

    CompletableFuture<Shipment> shipment =
            CompletableFuture.supplyAsync(() -> shipments.forOrder(id), pool)
                    .completeOnTimeout(Shipment.unavailable(), 300, TimeUnit.MILLISECONDS);

    // The customer lookup needs the order's customer id, so it runs after the order arrives.
    CompletableFuture<OrderView> view = order.thenCompose(o ->
            CompletableFuture.supplyAsync(() -> customers.get(o.customerId()), pool)
                    .thenCombine(shipment, (c, s) -> new OrderView(o, c, s)));

    return view.join();
}`
      }
    ],
    tradeoffs: [
      'The composer adds a hop and a new component to run and monitor.',
      'Composed responses can be inconsistent if the services change between calls.',
      'Compositions tend to grow. Without discipline, the composer starts to hold business logic.'
    ],
    avoidWhen: [
      'The view needs a transactional, consistent snapshot across services. Use a read model instead (see CQRS).',
      'A single service already owns all the data the screen needs.'
    ],
    related: [
      { href: '/blog/backend-for-frontend/', label: 'Backend for frontend' },
      { href: '/blog/cqrs/', label: 'CQRS' }
    ]
  },
  {
    slug: 'event-sourcing',
    title: 'Event Sourcing',
    category: 'Data Consistency',
    summary: 'Store every change as an immutable event, and compute the current state by replaying those events.',
    problem: {
      title: 'Overwriting rows loses the history',
      scenario:
        'An order row is updated from PENDING to PAID to SHIPPED. Support asks why an order was refunded last month, and nobody can tell. The status column only shows the latest value, and the audit table was never kept up to date.',
      points: [
        'Updating a row in place discards what happened before.',
        'Audit logs written separately can drift from the real state.',
        'Rebuilding a new read view needs the history, which the database no longer has.',
        'Debugging a bad state means guessing how it got there.'
      ]
    },
    solution: {
      intro:
        'Record each change as an event such as OrderPlaced or PaymentReceived. Events are appended and never updated. The current state is a fold over the events.',
      points: [
        'The event log is the source of truth. Any past state can be rebuilt by replaying up to a point in time.',
        'New read models can be built later from the same events, without changing the writer.',
        'Snapshots store the state every N events, so replays start from the latest snapshot instead of the beginning.',
        'Events are named in business language, so the history reads like a story.'
      ]
    },
    code: [
      {
        label: 'Java 21',
        language: 'java',
        code: `public sealed interface OrderEvent permits OrderPlaced, PaymentReceived, Shipped {}

public record OrderPlaced(long orderId, BigDecimal total) implements OrderEvent {}
public record PaymentReceived(long orderId, BigDecimal amount) implements OrderEvent {}
public record Shipped(long orderId) implements OrderEvent {}

public final class Order {

    private String status = "NEW";
    private BigDecimal total = BigDecimal.ZERO;

    // Current state is a fold over the events, applied in order.
    public static Order replay(List<OrderEvent> history) {
        Order order = new Order();
        history.forEach(order::apply);
        return order;
    }

    private void apply(OrderEvent event) {
        switch (event) {
            case OrderPlaced e -> { status = "PENDING"; total = e.total(); }
            case PaymentReceived e -> status = "PAID";
            case Shipped e -> status = "SHIPPED";
        }
    }
}`
      }
    ],
    tradeoffs: [
      'Querying current state directly is harder. Pair the log with read models (CQRS) for common queries.',
      'Event schemas live for years, so changes need versioning and upcasting of old events.',
      'Replays and projections add operational work, and bugs in old handlers can be replayed too.'
    ],
    avoidWhen: [
      'The business needs only the current value and no audit trail, so a plain table is simpler.',
      'The team is not ready to handle schema evolution, eventual consistency and rebuilds.'
    ],
    related: [
      { href: '/blog/cqrs/', label: 'CQRS' },
      { href: '/blog/transactional-outbox/', label: 'Transactional outbox' }
    ]
  },
  {
    slug: 'read-replicas',
    title: 'Read Replicas',
    category: 'Scale & Traffic',
    summary: 'Copy the primary database to replicas and send read-heavy traffic to them, while writes stay on the primary.',
    problem: {
      title: 'Reads slow down writes on one database',
      scenario:
        'A product catalogue is read thousands of times per second but changed a few times an hour. Reports and search run on the same primary that takes orders. During peak sales, slow reports block order writes.',
      points: [
        'Reads and writes compete for the same CPU, connections and locks.',
        'Scaling a single primary up has a ceiling, and it gets expensive.',
        'Heavy reports affect latency for customers who are trying to pay.',
        'One database becomes a single point of load even when it has spare capacity elsewhere.'
      ]
    },
    solution: {
      intro:
        'Replicas receive a copy of the primary’s changes. Read queries go to replicas, and writes go to the primary, which keeps its capacity for changes.',
      points: [
        'Replicas can be added for more read capacity, and they can be placed closer to users.',
        'Replication is usually asynchronous, so replicas lag behind the primary by some amount.',
        'Read-your-own-writes matters. After a user saves something, send their reads to the primary for a short window, or check the replica’s position first.',
        'Reports and analytics can use a dedicated replica so they never affect customer traffic.'
      ]
    },
    code: [
      {
        label: 'Java / Spring routing',
        language: 'java',
        code: `public class ReadWriteRoutingDataSource extends AbstractRoutingDataSource {

    @Override
    protected Object determineCurrentLookupKey() {
        // Read-only transactions go to a replica. Everything else goes to the primary.
        return TransactionSynchronizationManager.isCurrentTransactionReadOnly()
                ? "replica"
                : "primary";
    }
}

@Service
public class CatalogService {

    @Transactional(readOnly = true)
    public List<Product> search(String term) {
        return productRepository.findByNameContaining(term);
    }
}`
      }
    ],
    tradeoffs: [
      'Replication lag means reads can return stale data. Every read path needs to accept that or be routed to the primary.',
      'Each replica adds cost and replication load on the primary.',
      'Failover requires promoting a replica, and applications must reconnect to the new primary.'
    ],
    avoidWhen: [
      'The read load is small, or the primary can handle it after an index or cache fix.',
      'Every read must be perfectly current, such as a balance check that must see the latest debit.'
    ],
    related: [
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/sharding/', label: 'Sharding' }
    ]
  },
  {
    slug: 'consistent-hashing',
    title: 'Consistent Hashing',
    category: 'Scale & Traffic',
    summary: 'Map keys and nodes onto a ring so adding or removing a node moves only a small share of keys.',
    problem: {
      title: 'Adding one cache node flushes the whole cache',
      scenario:
        'A cache cluster uses server = hash(key) % 3. The team adds a fourth node. Almost every key now maps to a different server, so the cache is effectively empty and the database takes a spike of misses.',
      points: [
        'With modulo placement, changing the node count moves most keys.',
        'Every move is a cache miss, and misses hit the database at the same time.',
        'Scaling a cluster becomes risky, so teams avoid doing it.',
        'Load can become uneven when nodes are unevenly spaced.'
      ]
    },
    solution: {
      intro:
        'Place each node at several points on a hash ring. A key belongs to the first node clockwise from its hash. Adding or removing a node moves only the keys in its arc.',
      points: [
        'Virtual nodes (many points per physical node) even out the load between nodes.',
        'Adding a node takes over a share of keys from its neighbours. Other keys stay where they are.',
        'Removing a node hands its keys to the next node clockwise.',
        'Use a stable, well-distributed hash function such as murmur3 for the ring positions.'
      ]
    },
    code: [
      {
        label: 'Java with Guava',
        language: 'java',
        code: `public class ConsistentHashRing<T> {

    private final NavigableMap<Integer, T> ring = new TreeMap<>();
    private final int virtualNodes;

    public ConsistentHashRing(int virtualNodes) {
        this.virtualNodes = virtualNodes;
    }

    public void addNode(T node) {
        for (int i = 0; i < virtualNodes; i++) {
            ring.put(hash(node + "#" + i), node);
        }
    }

    public T nodeFor(String key) {
        if (ring.isEmpty()) {
            throw new IllegalStateException("no nodes on the ring");
        }
        // First node clockwise from the key; wrap around to the start of the ring.
        SortedMap<Integer, T> tail = ring.tailMap(hash(key));
        return tail.isEmpty() ? ring.firstEntry().getValue() : tail.get(tail.firstKey());
    }

    private static int hash(String value) {
        return Hashing.murmur3_32_fixed().hashString(value, StandardCharsets.UTF_8).asInt();
    }
}`
      }
    ],
    tradeoffs: [
      'The ring is extra state to keep in sync across clients, usually via a configuration service or gossip.',
      'Without virtual nodes, the distribution can be uneven.',
      'Keys are not spread evenly over time. A few very hot keys still overload one node, whatever the hashing.'
    ],
    avoidWhen: [
      'The node count is fixed and will not change, so modulo hashing is simpler and fine.',
      'Data placement must be controlled exactly, such as by tenant or region. Use an explicit shard map instead.'
    ],
    related: [
      { href: '/blog/sharding/', label: 'Sharding' },
      { href: '/blog/cache-aside/', label: 'Cache-aside' }
    ]
  },
  {
    slug: 'claim-check',
    title: 'Claim Check',
    category: 'Messaging',
    summary: 'Store a large payload in blob storage and send only a small reference through the message queue.',
    problem: {
      title: 'Large messages overload the broker',
      scenario:
        'A reporting service publishes generated documents of up to 40 MB onto a message queue. The broker rejects anything above its size limit, and large messages slow every consumer on the same queue.',
      points: [
        'Brokers cap message size and are tuned for small messages.',
        'Large messages take longer to replicate and to deliver, which delays other messages.',
        'Retries resend the full payload, multiplying the cost of each failure.',
        'Consumers that need only a field from a large message still pay to download all of it.'
      ]
    },
    solution: {
      intro:
        'The producer stores the payload in object storage and puts only a claim ticket, such as a key or URL, into the message. The consumer redeems the ticket to fetch the payload.',
      points: [
        'The queue carries a few hundred bytes, so throughput no longer depends on document size.',
        'Payloads can be large and stored cheaply. Storage lifecycle rules can remove them after a set time.',
        'Delete the payload after successful processing, and use a lifecycle rule as a backstop for failures.',
        'Treat the ticket as data that may be wrong or expired. Handle a missing payload as an explicit error.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Cloud Stream and S3',
        language: 'java',
        code: `@Service
public class ReportPublisher {

    private final S3Client s3;
    private final StreamBridge bridge;

    public void publish(String reportId, byte[] document) {
        String key = "claims/" + UUID.randomUUID();
        s3.putObject(b -> b.bucket("report-payloads").key(key), RequestBody.fromBytes(document));
        bridge.send("reports-out", new ReportClaim(reportId, key));
    }
}

@Configuration
public class ReportConsumer {

    @Bean
    Consumer<ReportClaim> reports(S3Client s3) {
        return claim -> {
            byte[] document = s3.getObjectAsBytes(
                    b -> b.bucket("report-payloads").key(claim.key())).asByteArray();
            process(document);
            s3.deleteObject(b -> b.bucket("report-payloads").key(claim.key()));
        };
    }
}`
      }
    ],
    tradeoffs: [
      'Producers and consumers now depend on the storage service as well as the broker.',
      'The payload and the ticket can fall out of sync, so cleanup and retention need a clear policy.',
      'Each message needs an extra read, which adds latency for small payloads.'
    ],
    avoidWhen: [
      'Messages are small and stay well under the broker limit.',
      'The consumer always needs the whole payload immediately, and the extra fetch only adds delay.'
    ],
    related: [
      { href: '/blog/dead-letter-queue/', label: 'Dead-letter queue' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'hedged-requests',
    title: 'Hedged Requests',
    category: 'Resilience',
    summary: 'When a request is slower than usual, send a second copy to another replica and take whichever answers first.',
    problem: {
      title: 'The slowest one percent sets the latency',
      scenario:
        'A product price lookup usually takes 20 ms. About one request in a hundred lands on a replica that is busy with a compaction job and takes 900 ms. Those slow calls make the whole page slow, even though most of the work was fast.',
      points: [
        'Average latency looks fine, but the tail (p99) is what users feel.',
        'A single slow replica is hard to avoid, because the client cannot know in advance which one is busy.',
        'Retrying only after a timeout waits for the full slow period before doing anything.',
        'Adding capacity does not help if the slowness comes from a few busy nodes.'
      ]
    },
    solution: {
      intro:
        'If the first reply has not arrived after a short delay, close to the 95th percentile latency, send the same request to a second replica. Use whichever reply arrives first and cancel the other.',
      points: [
        'Only slow requests are duplicated, so the extra load is a small share of traffic.',
        'The hedge delay should match the observed percentile. Set it too low and the load doubles.',
        'Requests must be safe to repeat, such as reads. Never hedge a payment or other write.',
        'Cancel the losing request so it does not keep consuming capacity.'
      ]
    },
    code: [
      {
        label: 'Java / CompletableFuture',
        language: 'java',
        code: `public Price fetchPrice(String sku) {
    CompletableFuture<Price> primary =
            CompletableFuture.supplyAsync(() -> replicaA.price(sku), pool);

    CompletableFuture<Price> backup = new CompletableFuture<>();
    ScheduledFuture<?> timer = scheduler.schedule(() -> {
        // Fires only if the primary has not answered within the hedge delay.
        backup.completeAsync(() -> replicaB.price(sku), pool);
    }, 50, TimeUnit.MILLISECONDS);

    // Once the primary answers, cancel the timer so no hedge is sent.
    primary.thenRun(() -> timer.cancel(false));

    return (Price) CompletableFuture.anyOf(primary, backup).join();
}`
      }
    ],
    tradeoffs: [
      'Duplicated requests add load. Track the hedge rate and keep it small.',
      'Replicas must be able to serve the same request, so the data they hold should be close.',
      'The code is harder to reason about, and it needs careful cancellation and metrics.'
    ],
    avoidWhen: [
      'Requests are not idempotent, such as writes or charges.',
      'The backend is already near capacity. Extra copies would make the overload worse.'
    ],
    related: [
      { href: '/blog/retry-with-backoff/', label: 'Retry with backoff and jitter' },
      { href: '/blog/read-replicas/', label: 'Read replicas' }
    ]
  },
  {
    slug: 'health-checks',
    title: 'Health Checks',
    category: 'Observability',
    summary: 'Expose separate liveness and readiness signals so the platform restarts stuck instances and routes traffic only to ready ones.',
    problem: {
      title: 'Traffic reaches instances that cannot serve it',
      scenario:
        'A new pod starts but is still loading its cache. The load balancer sends it requests immediately, and users see errors for a minute. Another pod deadlocks and keeps accepting connections without answering, so nothing restarts it.',
      points: [
        'A running process is not necessarily able to serve requests.',
        'Without a readiness signal, traffic goes to instances that are still starting or warming up.',
        'Without a liveness signal, a deadlocked process stays in rotation indefinitely.',
        'A single check that does everything can cause restarts when a dependency is down, which makes outages worse.'
      ]
    },
    solution: {
      intro:
        'Expose two endpoints. Liveness answers whether the process should be restarted. Readiness answers whether it should receive traffic right now.',
      points: [
        'Liveness checks only the process itself. Do not include databases or other services, or one outage restarts everything.',
        'Readiness can include dependencies and warm-up state. A failing readiness check removes the pod from rotation without restarting it.',
        'The platform polls both endpoints and acts on each one differently.',
        'Keep checks fast and bounded, so a slow check is treated as a failure instead of hanging.'
      ]
    },
    code: [
      {
        label: 'Spring Boot Actuator',
        language: 'yaml',
        code: `management:
  endpoint:
    health:
      probes:
        enabled: true
      group:
        liveness:
          include: livenessState
        readiness:
          include: readinessState,warmCache`
      },
      {
        label: 'Java',
        language: 'java',
        code: `@Component("warmCache")
public class CacheWarmHealthIndicator implements HealthIndicator {

    private final ProductCache cache;

    public CacheWarmHealthIndicator(ProductCache cache) {
        this.cache = cache;
    }

    @Override
    public Health health() {
        return cache.isWarm()
                ? Health.up().build()
                : Health.down().withDetail("warming", true).build();
    }
}`
      }
    ],
    tradeoffs: [
      'Readiness checks that depend on other services can remove every pod at once when that service is down.',
      'Probes add load, so their frequency and cost need to be set on purpose.',
      'A readiness check that is too strict can keep a healthy pod out of rotation.'
    ],
    avoidWhen: [
      'The process runs as a batch job or a single instance with no load balancer, so no platform acts on the signals.',
      'The platform does not support the probes, and a simple port check is the only option.'
    ],
    related: [
      { href: '/blog/service-discovery/', label: 'Service discovery' },
      { href: '/blog/canary-release/', label: 'Canary release' }
    ]
  },
  {
    slug: 'distributed-tracing',
    title: 'Distributed Tracing and Correlation IDs',
    category: 'Observability',
    summary: 'Pass one trace ID through every service call, and record each hop as a span, so a slow request can be followed end to end.',
    problem: {
      title: 'A slow request has no obvious owner',
      scenario:
        'Checkout takes 2.4 seconds. Logs exist in six services, but no request links them. Each team checks its own dashboards, and every team reports that its service is fine.',
      points: [
        'Logs from different services cannot be joined to one user request.',
        'Latency is spread across many hops, so no single dashboard shows where the time went.',
        'Retries and fan-out make the call graph hard to picture from logs alone.',
        'Incidents take longer because each team investigates its own part.'
      ]
    },
    solution: {
      intro:
        'Assign a trace ID at the edge and pass it in a header such as traceparent. Each service records a span with start time, end time and parent, and sends it to a tracing backend.',
      points: [
        'The backend joins spans by trace ID and draws a waterfall of the whole request.',
        'Include the trace ID in every log line, so logs and traces can be searched together.',
        'Propagate the header in every outgoing call, including messages on queues.',
        'Sample traces to control cost. Keep errors and slow requests whenever possible.'
      ]
    },
    code: [
      {
        label: 'application.yml',
        language: 'yaml',
        code: `management:
  tracing:
    sampling:
      probability: 0.1
  otlp:
    tracing:
      endpoint: http://otel-collector:4318/v1/traces`
      },
      {
        label: 'Java / Spring Boot',
        language: 'java',
        code: `@Service
public class PaymentClient {

    private final RestClient restClient;

    // The builder is provided by Spring, so trace headers are added to every outgoing call.
    public PaymentClient(RestClient.Builder builder) {
        this.restClient = builder.baseUrl("http://payments:8080").build();
    }

    public PaymentResponse charge(PaymentRequest request) {
        return restClient.post()
                .uri("/payments")
                .body(request)
                .retrieve()
                .body(PaymentResponse.class);
    }
}`
      }
    ],
    tradeoffs: [
      'Instrumentation must reach every service and every queue, or the trace breaks at the gap.',
      'Full sampling is expensive, while low sampling can miss the rare slow request.',
      'Trace data can contain sensitive values, so attributes need a review before they are recorded.'
    ],
    avoidWhen: [
      'The system is a single service with one database, where application logs and metrics already show the problem.',
      'The team has no backend to receive the spans, so the data would only be stored and never read.'
    ],
    related: [
      { href: '/blog/health-checks/', label: 'Health checks' },
      { href: '/blog/api-composition/', label: 'API composition' }
    ]
  },
  {
    slug: 'feature-toggles',
    title: 'Feature Toggles',
    category: 'Release & Operations',
    summary: 'Ship code behind a runtime switch, then turn features on for a few users, ramp up, or turn them off without redeploying.',
    problem: {
      title: 'Releasing code and launching a feature are tied together',
      scenario:
        'A new checkout is ready, but the marketing launch is three weeks away. Deploying it means users see it immediately. When a bug appears after launch, the only fix is a rollback deploy that takes forty minutes.',
      points: [
        'Each deploy exposes every change to every user at once.',
        'Long-lived branches wait for launch dates and drift from main.',
        'Turning a broken feature off requires a full deployment.',
        'Testing with real traffic before launch is hard without a way to limit exposure.'
      ]
    },
    solution: {
      intro:
        'Wrap a new path in a flag. The flag is evaluated at runtime from a flag service, so the same build can run the new or old behaviour depending on the user.',
      points: [
        'Deploy dark: the code ships but stays off until the flag is turned on.',
        'Roll out by percentage or user group. Assignment should be sticky, so each user sees one consistent path.',
        'Keep a kill switch for every risky feature. Turning it off takes seconds and needs no deploy.',
        'Remove flags after the rollout. Old flags left in the code become a maintenance cost.'
      ]
    },
    code: [
      {
        label: 'Java',
        language: 'java',
        code: `@Service
public class CheckoutRouter {

    private final FeatureFlags flags;
    private final CheckoutFlow newCheckout;
    private final CheckoutFlow legacyCheckout;

    public CheckoutRouter(FeatureFlags flags, CheckoutFlow newCheckout, CheckoutFlow legacyCheckout) {
        this.flags = flags;
        this.newCheckout = newCheckout;
        this.legacyCheckout = legacyCheckout;
    }

    public Receipt checkout(Cart cart, User user) {
        // Evaluated per request. The flag service decides the percentage and the user group.
        return flags.isEnabled("new-checkout", user.id())
                ? newCheckout.run(cart)
                : legacyCheckout.run(cart);
    }
}`
      }
    ],
    tradeoffs: [
      'Two code paths must both work until the flag is removed, which doubles the testing surface.',
      'Flag evaluation adds a dependency. Cache flag values and define a safe default when the service is unreachable.',
      'Flags left in the code for years make the logic hard to follow.'
    ],
    avoidWhen: [
      'The change is small and reversible by a normal deploy, so a flag adds more complexity than it removes.',
      'The feature changes data formats that cannot run side by side with the old version.'
    ],
    related: [
      { href: '/blog/canary-release/', label: 'Canary release' },
      { href: '/blog/circuit-breaker/', label: 'Circuit breaker' }
    ]
  },
  {
    slug: 'leader-election',
    title: 'Leader Election',
    category: 'Data Consistency',
    summary: 'Let exactly one instance act as leader at a time, using a lease in a shared store that expires if the leader fails.',
    problem: {
      title: 'Every replica runs the same scheduled job',
      scenario:
        'Three instances of the billing service each run a nightly invoice job. Every invoice is generated three times and customers receive duplicate emails. The team adds a flag to run it on one instance, but when that instance is replaced, nothing runs at all.',
      points: [
        'Scaled-out services run the same background work on every instance.',
        'Hard-coding one instance as the runner creates a single point of failure.',
        'Two instances may briefly believe they are both in charge during a network problem.',
        'Work must continue after the leader crashes, without manual steps.'
      ]
    },
    solution: {
      intro:
        'Instances compete for a lease in a shared store, such as a database row, a lock service or a Kubernetes Lease. The holder is the leader and renews the lease. If it stops renewing, the lease expires and another instance takes over.',
      points: [
        'The lease has a time limit, so a crashed leader is replaced automatically.',
        'Followers check the lease periodically and try to acquire it when it expires.',
        'Use a fencing token (an increasing term number) with the leader’s writes, so a stale leader cannot overwrite newer work.',
        'Keep the lease duration longer than normal pauses, but short enough that failover is quick.'
      ]
    },
    code: [
      {
        label: 'Java / ShedLock',
        language: 'java',
        code: `@Configuration
@EnableScheduling
@EnableSchedulerLock(defaultLockAtMostFor = "PT4M")
public class SchedulingConfig {

    @Bean
    LockProvider lockProvider(DataSource dataSource) {
        return new JdbcTemplateLockProvider(dataSource);
    }
}

@Component
public class InvoiceJob {

    @Scheduled(cron = "0 0 2 * * *")
    @SchedulerLock(name = "nightlyInvoices", lockAtMostFor = "PT30M", lockAtLeastFor = "PT5M")
    public void generateInvoices() {
        invoiceService.runNightly();
    }
}`
      }
    ],
    tradeoffs: [
      'The lock store becomes a dependency. If it is unavailable, no instance can take leadership.',
      'Lease timing must be tuned. Too short and leadership flaps. Too long and failover is slow.',
      'Lock libraries like ShedLock guard scheduled jobs, but they do not give fencing tokens, so writes still need idempotency.'
    ],
    avoidWhen: [
      'The work can safely run on every instance, because it is idempotent and cheap.',
      'Only one instance exists, so the election adds moving parts without benefit.'
    ],
    related: [
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' },
      { href: '/blog/health-checks/', label: 'Health checks' }
    ]
  },
  {
    slug: 'hot-partition',
    title: 'Hot Partition',
    category: 'Scale & Traffic',
    summary: 'One key gets so much traffic that its partition becomes a bottleneck, and adding more partitions does not help.',
    problem: {
      title: 'One key overloads one partition, and adding nodes does not help',
      scenario:
        'A platform shards its like counter by post ID. A post goes viral, and nearly every like hits the same key. The partition that owns that key saturates and its latency climbs, while the other partitions sit almost idle. Adding a fifth partition changes nothing, because the hot key still maps to one partition.',
      points: [
        'Hashing spreads distinct keys evenly, but it cannot split a single key.',
        'Traffic is uneven because a few keys (a celebrity account, a flash sale, a popular product) receive most of the requests.',
        'The hot partition becomes the slowest node, and every request for its keys waits in its queue.',
        'Scaling out adds capacity on other partitions, which the hot key never uses.'
      ]
    },
    solution: {
      intro:
        'Split the hot key into several sub-keys so its load spreads across partitions. Writes pick a sub-key at random, and reads combine all of them.',
      points: [
        '**Key salting:** append a bucket suffix such as #0 to #15. Writes choose a bucket at random, so one key becomes 16 smaller keys that can live on different partitions.',
        '**Fan-out reads:** a read for the key queries every sub-key and merges the results. This is cheap for counters and sums, and more expensive for ordered data.',
        '**Salt only the hot keys:** most keys do not need it. Track request rates per key and salt only the ones that cross a threshold.',
        '**Cache the read side:** for read-heavy hot keys, a short-lived cache absorbs most reads before they reach the partition.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Boot with Redis',
        language: 'java',
        code: `@Service
public class LikeCounterService {

    private static final int BUCKETS = 16;
    private final StringRedisTemplate redis;

    public LikeCounterService(StringRedisTemplate redis) {
        this.redis = redis;
    }

    // Each like goes to a random bucket, so one viral post never hits a single key.
    public void like(String postId) {
        int bucket = ThreadLocalRandom.current().nextInt(BUCKETS);
        redis.opsForValue().increment("likes:" + postId + "#" + bucket);
    }

    // A read fans out to every bucket and sums the results.
    public long count(String postId) {
        List<String> keys = IntStream.range(0, BUCKETS)
                .mapToObj(i -> "likes:" + postId + "#" + i)
                .toList();
        List<String> values = redis.opsForValue().multiGet(keys);
        if (values == null) {
            return 0;
        }
        return values.stream()
                .filter(Objects::nonNull)
                .mapToLong(Long::parseLong)
                .sum();
    }
}`
      }
    ],
    tradeoffs: [
      'Reads cost more. A read now fans out to every sub-key, so the request count and latency grow with the number of buckets.',
      'Atomic operations across the whole logical key are lost. A check such as "update only if the value is still X" can no longer cover the full key.',
      'The bucket count is fixed when data is written. Changing it later means migrating existing data or reading both old and new layouts.',
      'Salting hides the hotspot rather than removing its cause. Check whether the traffic is a real spike or a bot before adding complexity.'
    ],
    avoidWhen: [
      'Load is already spread across many keys. Salting only adds reads without any gain.',
      'The hot key is written rarely but read a lot. A cache is usually the simpler fix.',
      'The data needs strict ordering or transactions across every write to a single key.'
    ],
    related: [
      { href: '/blog/sharding/', label: 'Sharding' },
      { href: '/blog/cache-aside/', label: 'Cache-aside' },
      { href: '/blog/rate-limiter/', label: 'Rate limiter' }
    ]
  },
  {
    slug: 'split-brain',
    title: 'Split Brain',
    category: 'Data Consistency',
    summary: 'A network partition leaves two nodes each believing they are the leader, so both accept conflicting writes.',
    problem: {
      title: 'Two nodes both think they are the leader',
      scenario:
        'A three-node cluster elects node-A as leader. A network switch fails and cuts node-A off from the other two. node-B and node-C cannot reach node-A, so they elect node-B. node-A is still running and still believes it leads, so it keeps accepting writes from clients that can still reach it. When the network heals, both sets of writes exist and the data has diverged.',
      points: [
        'Leader detection relies on heartbeats. A silent leader looks dead to the others but alive to itself.',
        'Each side of the split acts on its own view of the cluster.',
        'A timeout does not guarantee the old leader has stopped. A long garbage collection pause can outlast the lease.',
        'Without a check at the storage layer, the old leader\'s writes are accepted as if they were current.'
      ]
    },
    solution: {
      intro:
        'Allow leadership only with a majority of votes, and make storage reject writes from any leader that is no longer current. Fencing tokens handle the second part.',
      points: [
        '**Quorum:** a node may lead only with votes from a majority. In a split, at most one side has a majority, so only one leader exists per term.',
        '**Fencing tokens:** each new leadership term receives a larger token from the lease service. Every write carries its token, and storage keeps the highest token it has seen and rejects anything older.',
        '**Step down without quorum:** a leader that cannot reach a majority stops accepting writes instead of waiting for its lease to expire.',
        '**Heal and reconcile:** once the partition ends, the old leader learns the newer term and becomes a follower. Its unacknowledged writes are discarded or retried through the normal path.'
      ]
    },
    code: [
      {
        label: 'Java / Spring Data JPA',
        language: 'java',
        code: `@Service
public class AccountWriter {

    private final AccountRepository accounts;

    public AccountWriter(AccountRepository accounts) {
        this.accounts = accounts;
    }

    // The lease service issues a larger token on every leadership change.
    public void updateBalance(long accountId, BigDecimal balance, long fencingToken) {
        int updated = accounts.updateBalanceIfTokenIsNewer(accountId, balance, fencingToken);
        if (updated == 0) {
            throw new StaleLeaderException(
                "Write rejected: token " + fencingToken + " is not newer than the stored token");
        }
    }
}

public interface AccountRepository extends JpaRepository<Account, Long> {

    @Modifying
    @Query("""
            UPDATE Account a
            SET a.balance = :balance, a.fenceToken = :token
            WHERE a.id = :id AND a.fenceToken < :token
            """)
    int updateBalanceIfTokenIsNewer(@Param("id") long id,
                                    @Param("balance") BigDecimal balance,
                                    @Param("token") long token);
}`
      }
    ],
    tradeoffs: [
      'Quorum costs availability. The minority side stops accepting writes during a split, even when it could have served some reads.',
      'Fencing needs the storage layer to cooperate. A store that ignores tokens cannot enforce them, and the check must happen in the same write as the update.',
      'Tokens must increase monotonically. A lease service that restarts can issue smaller tokens unless its counter is persisted.',
      'Consensus systems (Raft, ZooKeeper, etcd) handle much of this, but the resource being protected still needs the fencing check.'
    ],
    avoidWhen: [
      'The system has one node, or one database that takes all writes and fails over manually.',
      'Conflicting writes can be merged safely later, for example with CRDTs, so a single leader is not needed.'
    ],
    related: [
      { href: '/blog/leader-election/', label: 'Leader election' },
      { href: '/blog/health-checks/', label: 'Health checks' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' }
    ]
  },
  {
    slug: 'clock-skew',
    title: 'Clock Skew',
    category: 'Data Consistency',
    summary: 'Machine clocks drift apart, so timestamps from different nodes cannot be trusted to order events.',
    problem: {
      title: 'Wall-clock timestamps put events in the wrong order',
      scenario:
        'Two application servers write to the same row. Each stamps its write with its local clock, and storage keeps the write with the later stamp. One server\'s clock runs two seconds fast, so its older write carries a later stamp and overwrites the newer value. The data looks valid, but it is wrong.',
      points: [
        'Machine clocks drift, and even with NTP they can differ by seconds, especially after a VM pause or a clock correction.',
        'Last-write-wins treats timestamps as the order of events, so a fast clock can make an old write look new.',
        'A clock can also step backwards after a correction, which breaks anything that assumes timestamps only increase.',
        'Causal order is lost. A write that depends on another can be stored before it.'
      ]
    },
    solution: {
      intro:
        'Order events with logical counters instead of wall clocks. A hybrid logical clock (HLC) keeps a physical time close to real time, plus a counter that makes the ordering correct.',
      points: [
        '**Hybrid logical clock:** each timestamp is a pair of physical time and counter. A node moves its clock forward whenever it sees a newer stamp from another node, so a causally later write always sorts after the earlier one.',
        '**Causal ordering:** if node-B has read node-A\'s write before it writes, its timestamp is greater, even if its wall clock is behind.',
        '**Keep physical time for humans:** the physical part stays close to real time, so logs and dashboards still make sense.',
        '**Monotonic clocks for durations:** measure elapsed time with a monotonic clock, not wall time, so a clock step cannot make a timeout negative.'
      ]
    },
    code: [
      {
        label: 'Java: hybrid logical clock',
        language: 'java',
        code: `public final class HybridLogicalClock {

    public record Timestamp(long physical, int counter) implements Comparable<Timestamp> {
        @Override
        public int compareTo(Timestamp other) {
            return Comparator.comparingLong(Timestamp::physical)
                    .thenComparingInt(Timestamp::counter)
                    .compare(this, other);
        }
    }

    private final LongSupplier wallClockMillis;
    private long lastPhysical = 0;
    private int counter = 0;

    public HybridLogicalClock() {
        this(System::currentTimeMillis);
    }

    public HybridLogicalClock(LongSupplier wallClockMillis) {
        this.wallClockMillis = wallClockMillis;
    }

    // Stamp a local write.
    public synchronized Timestamp now() {
        long pt = wallClockMillis.getAsLong();
        if (pt > lastPhysical) {
            lastPhysical = pt;
            counter = 0;
        } else {
            counter++;
        }
        return new Timestamp(lastPhysical, counter);
    }

    // Merge a stamp received from another node, so later local writes sort after it.
    public synchronized Timestamp receive(Timestamp remote) {
        long pt = wallClockMillis.getAsLong();
        long maxPhysical = Math.max(pt, Math.max(lastPhysical, remote.physical()));

        if (maxPhysical == lastPhysical && maxPhysical == remote.physical()) {
            counter = Math.max(counter, remote.counter()) + 1;
        } else if (maxPhysical == lastPhysical) {
            counter++;
        } else if (maxPhysical == remote.physical()) {
            counter = remote.counter() + 1;
        } else {
            counter = 0;
        }
        lastPhysical = maxPhysical;
        return new Timestamp(lastPhysical, counter);
    }
}`
      }
    ],
    tradeoffs: [
      'Timestamps are harder to read. A stamp is a pair, and the counter means nothing on its own.',
      'Causal order holds only for writes that pass through the clock. Unrelated concurrent writes are still ordered arbitrarily, which is usually acceptable.',
      'Globally bounded time, as in Spanner TrueTime, needs special hardware and an uncertainty interval. HLC does not provide that guarantee.',
      'HLC fixes ordering only. Expiry, certificate validity and time-based rules still depend on clocks being close to correct.'
    ],
    avoidWhen: [
      'Only one writer updates each row, so there are no conflicts and wall time is enough.',
      'The timestamps are for logs or rough dashboards, where a few seconds of skew does no harm.'
    ],
    related: [
      { href: '/blog/event-sourcing/', label: 'Event sourcing' },
      { href: '/blog/idempotent-consumer/', label: 'Idempotent consumer' },
      { href: '/blog/distributed-tracing/', label: 'Distributed tracing' }
    ]
  }
];

const extraStackCode: Record<string, PatternCode[]> = {
  ...groupACode,
  ...groupBCode,
  ...groupCCode,
  ...groupDCode,
  ...groupECode,
  ...groupFCode,
  ...springBootCode,
  ...cacheStrategyCode
};

for (const pattern of systemPatterns) {
  const extra = extraStackCode[pattern.slug];
  if (extra) {
    pattern.code = [...(pattern.code ?? []), ...extra];
  }
}

export const getPatternBySlug = (slug: string) => systemPatterns.find(pattern => pattern.slug === slug);
