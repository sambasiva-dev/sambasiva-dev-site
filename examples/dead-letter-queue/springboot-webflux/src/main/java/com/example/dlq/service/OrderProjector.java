package com.example.dlq.service;

import com.example.dlq.model.OrderEvent;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Applies order events to a read model. Bad input is permanent and fails at once.
 * A slow store is transient, and the consumer retries it.
 */
@Service
public class OrderProjector {

    private static final Logger log = LoggerFactory.getLogger(OrderProjector.class);

    private final ObjectMapper objectMapper;
    private final double transientFailureRate;
    private final Set<String> appliedEvents = ConcurrentHashMap.newKeySet();

    public OrderProjector(ObjectMapper objectMapper,
                          @Value("${dlq.transient-failure-rate}") double transientFailureRate) {
        this.objectMapper = objectMapper;
        this.transientFailureRate = transientFailureRate;
    }

    /** Completes when the event is applied or was already applied. Fails with one of the two exception types below. */
    public Mono<Void> apply(String raw) {
        return Mono.fromCallable(() -> parse(raw))
                .flatMap(event -> {
                    if (appliedEvents.contains(event.eventId())) {
                        log.info("Event {} already applied, skipping", event.eventId());
                        return Mono.<Void>empty();
                    }
                    // Stands in for a slow database or downstream service.
                    if (ThreadLocalRandom.current().nextDouble() < transientFailureRate) {
                        return Mono.<Void>error(new TransientFailureException(
                                "read model timed out for order " + event.orderId()));
                    }
                    appliedEvents.add(event.eventId());
                    log.info("Order {} is now {} (event {})", event.orderId(), event.type(), event.eventId());
                    return Mono.<Void>empty();
                });
    }

    private OrderEvent parse(String raw) {
        JsonNode node = readObject(raw);
        String eventId = text(node, "eventId");
        String orderId = text(node, "orderId");
        String type = text(node, "type");
        JsonNode amount = node.get("amount");
        if (amount == null || !amount.isNumber()) {
            throw new InvalidEventException("amount must be a number");
        }
        return new OrderEvent(eventId, orderId, type, amount.asDouble());
    }

    private JsonNode readObject(String raw) {
        JsonNode node;
        try {
            node = objectMapper.readTree(raw);
        } catch (JsonProcessingException e) {
            throw new InvalidEventException("payload is not valid JSON");
        }
        if (node == null || !node.isObject()) {
            throw new InvalidEventException("payload is not a JSON object");
        }
        return node;
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (value == null || !value.isTextual() || value.asText().isBlank()) {
            throw new InvalidEventException("missing " + field);
        }
        return value.asText();
    }

    /** Permanent: the record is malformed, and a retry cannot fix it. */
    public static class InvalidEventException extends RuntimeException {
        public InvalidEventException(String message) {
            super(message);
        }
    }

    /** Transient: a dependency is slow or unavailable, and a retry may succeed. */
    public static class TransientFailureException extends RuntimeException {
        public TransientFailureException(String message) {
            super(message);
        }
    }
}
