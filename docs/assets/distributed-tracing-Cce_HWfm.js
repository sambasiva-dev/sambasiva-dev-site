import { l as createVNode, F as Fragment, _ as __astro_tag_component__ } from './astro/server-BgoR1PYK.js';
import { $ as $$PatternArticle } from './PatternArticle-B6hKCiiE.js';
import { $ as $$CodeTabs } from './CodeTabs-B3-jYTFp.js';
import 'clsx';

const distributedTracingLoggingExamples = [
  {
    label: "Spring Boot (Java)",
    language: "java",
    files: [
      {
        name: "CheckoutController.java",
        code: `@RestController
public class CheckoutController {

    private final PaymentService payments;

    public CheckoutController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/checkout")
    public PaymentService.Result checkout(@RequestBody CheckoutRequest request) {
        // No logger or trace ID is passed in. The request thread already carries them in the MDC.
        return payments.charge(request.customerId(), request.total());
    }
}`
      },
      {
        name: "PaymentService.java",
        code: `@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    public record Result(String status) {}

    public Result charge(String customerId, BigDecimal amount) {
        // traceId and spanId come from the MDC through the logging pattern in application.yml.
        log.info("charging {} for {}", customerId, amount);
        return new Result("ok");
    }
}`
      }
    ],
    notes: [
      "The MDC belongs to one thread. Work moved to another thread, such as `@Async`, a `CompletableFuture` or an executor, loses it. Wrap the executor with a task decorator that copies the context, or pass the `traceId` as an argument."
    ]
  },
  {
    label: "Spring WebFlux (Java)",
    language: "java",
    files: [
      {
        name: "CheckoutController.java",
        code: `@RestController
public class CheckoutController {

    private final PaymentService payments;

    public CheckoutController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/checkout")
    public Mono<PaymentService.Result> checkout(@RequestBody CheckoutRequest request) {
        // Nothing is passed in. The reactive context carries the trace to the service.
        return payments.charge(request.customerId(), request.total());
    }
}`
      },
      {
        name: "PaymentService.java",
        code: `@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    public record Result(String status) {}

    public Mono<Result> charge(String customerId, BigDecimal amount) {
        return Mono.fromCallable(() -> new Result("ok"))
                // Runs on whichever thread the chain is on. spring.reactor.context-propagation: auto
                // copies the trace into the MDC for that thread, so the line below has the trace ID.
                .doOnSubscribe(s -> log.info("charging {} for {}", customerId, amount));
    }
}`
      }
    ],
    notes: [
      "Without `spring.reactor.context-propagation: auto`, the MDC is empty after the first thread switch. Log inside the reactive chain, not before it is built, so the log line runs with the request context."
    ]
  },
  {
    label: ".NET (C#)",
    language: "csharp",
    files: [
      {
        name: "CheckoutEndpoints.cs",
        code: `app.MapPost("/checkout", async (CheckoutRequest request, PaymentService payments) =>
{
    // The service gets its own ILogger from DI. Nothing is passed in.
    var result = await payments.ChargeAsync(request.CustomerId, request.Total);
    return Results.Ok(result);
});`
      },
      {
        name: "PaymentService.cs",
        code: `using System.Diagnostics;

public sealed record ChargeResult(string Status);

public sealed class PaymentService(ILogger<PaymentService> log)
{
    public Task<ChargeResult> ChargeAsync(string customerId, decimal amount)
    {
        // TraceId and SpanId are attached to the record automatically by OpenTelemetry logging.
        log.LogInformation("Charging {CustomerId} for {Amount}", customerId, amount);

        // Outside the automatic path, such as a background task, add the IDs yourself:
        using (log.BeginScope(new Dictionary<string, object?>
        {
            ["TraceId"] = Activity.Current?.TraceId.ToString(),
            ["SpanId"] = Activity.Current?.SpanId.ToString()
        }))
        {
            log.LogInformation("Charge finished for {CustomerId}", customerId);
        }

        return Task.FromResult(new ChargeResult("ok"));
    }
}`
      }
    ],
    notes: [
      "`Activity.Current` is set on the thread that started the request. A background task started with `Task.Run` inherits it, but a queued job does not. Pass the trace ID in the job when you enqueue it."
    ]
  },
  {
    label: "Node.js (TypeScript)",
    language: "typescript",
    files: [
      {
        name: "src/server.ts",
        code: `app.post('/checkout', async (req) => {
  // req.log already has traceId and spanId from the mixin. Pass it to the service.
  return chargeCustomer(req.log, req.body.customerId, req.body.total);
});`
      },
      {
        name: "src/payments.ts",
        code: `import type { FastifyBaseLogger } from 'fastify';

export async function chargeCustomer(log: FastifyBaseLogger, customerId: string, amount: number) {
  // The logger the handler passed in keeps its trace bindings.
  log.info({ customerId, amount }, 'charging customer');
  return { status: 'ok' };
}`
      },
      {
        name: "src/reconcile.ts",
        code: `import { trace } from '@opentelemetry/api';
import pino from 'pino';

// A background job has no request logger. Use a base logger and add the IDs from the job's own span.
const base = pino();

export function logWithTrace(message: string, fields: Record<string, unknown> = {}) {
  const ctx = trace.getActiveSpan()?.spanContext();
  base.info({ ...fields, traceId: ctx?.traceId, spanId: ctx?.spanId }, message);
}

// Queued work: store the traceId when the job is created, and restore it as a parent when it runs.
export async function runReconcile(job: { traceId: string; spanId: string }) {
  base.info({ traceId: job.traceId, spanId: job.spanId }, 'reconcile started');
}`
      }
    ],
    notes: [
      "The handler's `req.log` is created per request. Passing it into a service keeps every line from that request tied to one trace, with no global state.",
      "For a queued job, save the `traceId` and `spanId` in the message. The worker can then log them, or start its span with them as parent, so the job shows up in the original trace."
    ]
  }
];

const frontmatter = {
  "title": "Distributed Tracing and Correlation IDs",
  "description": "Pass one trace ID through every service call, and record each hop as a span, so a slow request can be followed end to end.",
  "pubDate": "2026-11-01T00:00:00.000Z",
  "tags": ["System Design", "Distributed Systems", "Observability", "Distributed Tracing and Correlation IDs"],
  "category": ["Architecture", "Microservices", "System Design", "Design Patterns", "Observability"],
  "draft": false,
  "featured": false
};
function getHeadings() {
  return [{
    "depth": 2,
    "slug": "logging-from-handlers-and-services",
    "text": "Logging from handlers and services"
  }];
}
function _createMdxContent(props) {
  const _components = {
    h2: "h2",
    p: "p",
    ...props.components
  };
  return createVNode(Fragment, {
    children: [createVNode($$PatternArticle, {
      slug: "distributed-tracing"
    }), "\n", "\n", createVNode(_components.h2, {
      id: "logging-from-handlers-and-services",
      children: "Logging from handlers and services"
    }), "\n", createVNode(_components.p, {
      children: "Most of the time you do not pass the trace ID anywhere. The framework keeps it attached to the request, so any logger in any class writes it on every line. The handler and the service below log the same trace without receiving an ID as an argument."
    }), "\n", createVNode(_components.p, {
      children: "Pass something explicitly only where the framework’s context does not reach: a task on another thread, a queued job, or a background worker. The notes under each tab show those cases."
    }), "\n", createVNode($$CodeTabs, {
      examples: distributedTracingLoggingExamples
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

const url = "src/content/blog/distributed-tracing.mdx";
const file = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/distributed-tracing.mdx";
const Content = (props = {}) => MDXContent({
  ...props,
  components: { Fragment: Fragment, ...props.components, },
});
Content[Symbol.for('mdx-component')] = true;
Content[Symbol.for('astro.needsHeadRendering')] = !Boolean(frontmatter.layout);
Content.moduleId = "/Users/sambasiva.reddy/personal/sammbasiva-dev-site/src/content/blog/distributed-tracing.mdx";
__astro_tag_component__(Content, 'astro:jsx');

export { Content, Content as default, file, frontmatter, getHeadings, url };
