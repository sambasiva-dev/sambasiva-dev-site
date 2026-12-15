package com.example.orders;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

// Keeps the latest version applied for each order. In production this is a database row,
// updated in the same transaction as the state change.
@Component
public class OrderProjection {

    private final Map<String, Long> appliedVersion = new ConcurrentHashMap<>();

    public void apply(OrderEvent event) {
        appliedVersion.compute(event.orderId(), (orderId, current) -> {
            // A repeated or out-of-date event does not change the state.
            if (current != null && event.version() <= current) {
                return current;
            }
            System.out.printf("%s -> %s (v%d)%n", orderId, event.type(), event.version());
            return event.version();
        });
    }
}
