package com.example.orders;

import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class OrderEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(OrderEventConsumer.class);

    private final OrderProjection projection;

    public OrderEventConsumer(OrderProjection projection) {
        this.projection = projection;
    }

    // Spring starts `concurrency` consumers in this group, and Kafka gives each partition to exactly one of them.
    @KafkaListener(topics = "orders", groupId = "order-processors")
    public void onEvent(ConsumerRecord<String, OrderEvent> record) {
        OrderEvent event = record.value();
        log.info("partition={} offset={} key={} type={} version={}",
                record.partition(), record.offset(), record.key(), event.type(), event.version());

        // Returning from this method is what lets the offset be committed.
        projection.apply(event);
    }
}
