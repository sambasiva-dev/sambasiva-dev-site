package com.example.order;

import org.springframework.stereotype.Component;

// Runs inside the worker. Replace the comments with calls to the real services.
@Component
public class OrderActivitiesImpl implements OrderActivities {

    @Override
    public void reserveStock(Order order) { /* call inventory API */ }

    @Override
    public void releaseStock(Order order) { /* call inventory API */ }

    @Override
    public void chargePayment(Order order) { /* call payment API */ }

    @Override
    public void refundPayment(Order order) { /* call payment API */ }

    @Override
    public void scheduleShipping(Order order) { /* call shipping API */ }
}
