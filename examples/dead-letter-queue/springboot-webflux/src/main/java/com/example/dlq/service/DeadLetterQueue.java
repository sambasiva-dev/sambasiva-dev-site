package com.example.dlq.service;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.header.Headers;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.kafka.receiver.ReceiverRecord;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

/**
 * Parks a record that cannot be processed. The record keeps its key and raw value,
 * so a replay sends back exactly what arrived. The headers say why it failed.
 */
@Service
public class DeadLetterQueue {

    private static final Logger log = LoggerFactory.getLogger(DeadLetterQueue.class);

    private final KafkaPublisher publisher;
    private final String deadLetterTopic;
    private final String consumerGroup;

    public DeadLetterQueue(KafkaPublisher publisher,
                           @Value("${dlq.dead-letter-topic}") String deadLetterTopic,
                           @Value("${dlq.consumer-group}") String consumerGroup) {
        this.publisher = publisher;
        this.deadLetterTopic = deadLetterTopic;
        this.consumerGroup = consumerGroup;
    }

    public Mono<Void> park(ReceiverRecord<String, String> record, Throwable error, int attempts) {
        ProducerRecord<String, String> deadLetter =
                new ProducerRecord<>(deadLetterTopic, record.key(), record.value());
        Headers headers = deadLetter.headers();
        headers.add("dlq.original-topic", bytes(record.topic()));
        headers.add("dlq.original-partition", bytes(String.valueOf(record.partition())));
        headers.add("dlq.original-offset", bytes(String.valueOf(record.offset())));
        headers.add("dlq.consumer-group", bytes(consumerGroup));
        headers.add("dlq.error-class", bytes(error.getClass().getName()));
        headers.add("dlq.error-message", bytes(String.valueOf(error.getMessage())));
        headers.add("dlq.attempts", bytes(String.valueOf(attempts)));
        headers.add("dlq.failed-at", bytes(Instant.now().toString()));

        log.warn("Parking offset {} of partition {} after {} attempt(s): {}",
                record.offset(), record.partition(), attempts, error.getMessage());
        return publisher.publish(deadLetter);
    }

    private static byte[] bytes(String value) {
        return value.getBytes(StandardCharsets.UTF_8);
    }
}
