package com.example.orders;

import java.time.Instant;

// The version grows by one with every change to the order, so a consumer can tell old or repeated events from new ones.
public record OrderEvent(String orderId, String customerId, String type, long version, Instant occurredAt) {}
