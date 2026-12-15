package com.example.dlq.orders;

/** One order event as it appears on the topic. */
public record OrderEvent(String eventId, String orderId, String type, double amount) {
}
