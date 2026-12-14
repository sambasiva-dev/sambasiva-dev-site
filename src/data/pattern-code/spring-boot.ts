import type { PatternCode } from '../system-design-patterns';

export const springBootCode: Record<string, PatternCode[]> = {
  'competing-consumers': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Component
public class OrderEventsListener {

    private final OrderService orders;

    public OrderEventsListener(OrderService orders) {
        this.orders = orders;
    }

    // Every instance joins the same consumer group, so Kafka splits partitions between them.
    @KafkaListener(topics = "orders", groupId = "order-processor", concurrency = "3")
    public void onOrder(ConsumerRecord<String, OrderPlaced> record, Acknowledgment ack) {
        orders.process(record.value());
        ack.acknowledge(); // commit only after the work succeeds
    }
}`
    }
  ],
  'load-shedding': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Component
public class LoadSheddingFilter extends OncePerRequestFilter {

    // Allow at most 200 requests in flight. Anything above that is rejected right away.
    private final Semaphore inFlight = new Semaphore(200);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        if (!inFlight.tryAcquire()) {
            response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
            response.setHeader("Retry-After", "1");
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
  'strangler-fig': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@RestController
@RequestMapping("/api")
public class StranglerFacadeController {

    private final RestClient legacy = RestClient.create("http://legacy-monolith:8080");
    private final RestClient billing = RestClient.create("http://billing-service:8080");
    private final FeatureFlags flags;

    public StranglerFacadeController(FeatureFlags flags) {
        this.flags = flags;
    }

    // Migrated paths go to the new service. Everything else still reaches the monolith.
    @GetMapping("/invoices/**")
    public ResponseEntity<String> invoices(HttpServletRequest request) {
        RestClient target = flags.isEnabled("billing-migrated") ? billing : legacy;
        String body = target.get()
                .uri(request.getRequestURI().substring("/api".length()))
                .retrieve()
                .body(String.class);
        return ResponseEntity.ok(body);
    }
}`
    }
  ],
  'transactional-outbox': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Service
public class OrderService {

    private final OrderRepository orders;
    private final OutboxRepository outbox;
    private final ObjectMapper mapper;

    public OrderService(OrderRepository orders, OutboxRepository outbox, ObjectMapper mapper) {
        this.orders = orders;
        this.outbox = outbox;
        this.mapper = mapper;
    }

    // The order and its event are written in one local transaction, so they succeed or fail together.
    @Transactional
    public void placeOrder(Order order) throws JsonProcessingException {
        orders.save(order);
        outbox.save(new OutboxEvent("order-placed", order.getId(),
                mapper.writeValueAsString(order)));
    }
}

@Component
public class OutboxRelay {

    private final OutboxRepository outbox;
    private final KafkaTemplate<String, String> kafka;

    public OutboxRelay(OutboxRepository outbox, KafkaTemplate<String, String> kafka) {
        this.outbox = outbox;
        this.kafka = kafka;
    }

    // Poll unsent events, publish them, and mark them sent. Consumers must be idempotent.
    @Scheduled(fixedDelay = 1000)
    @Transactional
    public void relay() {
        for (OutboxEvent event : outbox.findTop100BySentFalseOrderByIdAsc()) {
            kafka.send("orders", event.getAggregateId(), event.getPayload()).join();
            event.markSent();
        }
    }
}`
    }
  ]
};
