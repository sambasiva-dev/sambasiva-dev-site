package com.example.order;

import io.temporal.workflow.WorkflowInterface;
import io.temporal.workflow.WorkflowMethod;

// Started by the checkout endpoint, one workflow per order.
@WorkflowInterface
public interface OrderSagaWorkflow {
    @WorkflowMethod
    void placeOrder(Order order);
}
