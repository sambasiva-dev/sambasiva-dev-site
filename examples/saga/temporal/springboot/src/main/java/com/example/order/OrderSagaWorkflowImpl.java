package com.example.order;

import io.temporal.activity.ActivityOptions;
import io.temporal.common.RetryOptions;
import io.temporal.failure.ActivityFailure;
import io.temporal.workflow.Workflow;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class OrderSagaWorkflowImpl implements OrderSagaWorkflow {

    private final OrderActivities activities = Workflow.newActivityStub(
            OrderActivities.class,
            ActivityOptions.newBuilder()
                    .setStartToCloseTimeout(Duration.ofSeconds(30))
                    .setRetryOptions(RetryOptions.newBuilder().setMaximumAttempts(5).build())
                    .build());

    @Override
    public void placeOrder(Order order) {
        // Each successful step adds its undo. Undo runs in reverse if a later step fails.
        List<Runnable> compensations = new ArrayList<>();
        try {
            activities.reserveStock(order);
            compensations.add(() -> activities.releaseStock(order));

            activities.chargePayment(order);
            compensations.add(() -> activities.refundPayment(order));

            activities.scheduleShipping(order);
        } catch (ActivityFailure failure) {
            Collections.reverse(compensations);
            compensations.forEach(Runnable::run);
            throw failure;
        }
    }
}
