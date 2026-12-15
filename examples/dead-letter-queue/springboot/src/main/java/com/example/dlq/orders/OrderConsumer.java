package com.example.dlq.orders;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class OrderConsumer {

    private final OrderProjector projector;

    public OrderConsumer(OrderProjector projector) {
        this.projector = projector;
    }

    // An exception thrown here goes to the DefaultErrorHandler: retries first, then the dead-letter topic.
    // The partition moves on once the record is parked, so one bad record cannot block the others.
    @KafkaListener(topics = "${dlq.orders-topic}", groupId = "${dlq.consumer-group}")
    public void onOrderEvent(String raw) {
        projector.apply(raw);
    }
}
