package com.example.replicas.model;

public record CreateOrderRequest(String customerId, long totalCents) {
}
