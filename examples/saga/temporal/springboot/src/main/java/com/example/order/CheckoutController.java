package com.example.order;

import io.temporal.client.WorkflowClient;
import io.temporal.client.WorkflowOptions;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// Checkout endpoint (Spring MVC): starts the workflow and returns immediately.
@RestController
public class CheckoutController {

    private final WorkflowClient client;

    public CheckoutController(WorkflowClient client) { this.client = client; }

    @PostMapping("/checkout")
    public ResponseEntity<String> checkout(@RequestBody Order order) {
        // The workflow ID is the business key, so a duplicate checkout reuses the same saga.
        String workflowId = "order-" + order.id();
        OrderSagaWorkflow wf = client.newWorkflowStub(OrderSagaWorkflow.class,
                WorkflowOptions.newBuilder()
                        .setWorkflowId(workflowId)
                        .setTaskQueue(WorkerConfig.TASK_QUEUE)
                        .build());
        WorkflowClient.start(wf::placeOrder, order);
        return ResponseEntity.accepted().body(workflowId);
    }
}
