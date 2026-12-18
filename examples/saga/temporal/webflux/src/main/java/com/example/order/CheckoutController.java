package com.example.order;

import io.temporal.client.WorkflowClient;
import io.temporal.client.WorkflowOptions;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

// Checkout endpoint (WebFlux). The Temporal Java client is blocking, so the start call
// runs on a scheduler meant for blocking work. The workflow, activities and worker are
// the same as in the Spring Boot tab.
@RestController
public class CheckoutController {

    private final WorkflowClient client;

    public CheckoutController(WorkflowClient client) { this.client = client; }

    @PostMapping("/checkout")
    public Mono<ResponseEntity<String>> checkout(@RequestBody Order order) {
        return Mono.fromCallable(() -> {
                    String workflowId = "order-" + order.id();
                    OrderSagaWorkflow wf = client.newWorkflowStub(OrderSagaWorkflow.class,
                            WorkflowOptions.newBuilder()
                                    .setWorkflowId(workflowId)
                                    .setTaskQueue(WorkerConfig.TASK_QUEUE)
                                    .build());
                    WorkflowClient.start(wf::placeOrder, order);
                    return workflowId;
                })
                .subscribeOn(Schedulers.boundedElastic())
                .map(id -> ResponseEntity.accepted().body(id));
    }
}
