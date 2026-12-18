package com.example.order;

import io.temporal.activity.ActivityInterface;

// Each activity calls one service over its API. Temporal retries them, so they must be idempotent.
@ActivityInterface
public interface OrderActivities {
    void reserveStock(Order order);
    void releaseStock(Order order);
    void chargePayment(Order order);
    void refundPayment(Order order);
    void scheduleShipping(Order order);
}
