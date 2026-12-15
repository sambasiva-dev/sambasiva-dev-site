package com.example.dlq.service;

import com.example.dlq.config.KafkaConfig;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import reactor.core.Disposable;
import reactor.core.publisher.Mono;
import reactor.kafka.receiver.KafkaReceiver;
import reactor.kafka.receiver.ReceiverRecord;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

/** Reads the orders topic. Each record gets bounded attempts, then is parked if it still fails. */
@Service
public class OrderConsumer {

    private static final Logger log = LoggerFactory.getLogger(OrderConsumer.class);

    private final KafkaReceiver<String, String> receiver;
    private final OrderProjector projector;
    private final DeadLetterQueue deadLetters;
    private final long maxAttempts;
    private final Duration backoff;
    private final AtomicReference<Disposable> subscription = new AtomicReference<>();

    public OrderConsumer(OrderProjector projector, DeadLetterQueue deadLetters,
                         @Value("${dlq.bootstrap-servers}") String bootstrapServers,
                         @Value("${dlq.consumer-group}") String consumerGroup,
                         @Value("${dlq.orders-topic}") String ordersTopic,
                         @Value("${dlq.max-attempts}") long maxAttempts,
                         @Value("${dlq.retry-backoff-ms}") long backoffMs) {
        this.receiver = KafkaReceiver.create(KafkaConfig.receiverOptions(bootstrapServers, consumerGroup, ordersTopic));
        this.projector = projector;
        this.deadLetters = deadLetters;
        this.maxAttempts = maxAttempts;
        this.backoff = Duration.ofMillis(backoffMs);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        // concatMap handles one record at a time. A record is applied or parked before the next one starts,
        // so the records of one partition keep their order.
        subscription.set(receiver.receive()
                .concatMap(this::handle)
                .subscribe(record -> { }, error -> log.error("Consumer stopped: {}", error.getMessage())));
        log.info("Consumer started");
    }

    @PreDestroy
    public void stop() {
        Disposable current = subscription.get();
        if (current != null) {
            current.dispose();
        }
    }

    private Mono<Void> handle(ReceiverRecord<String, String> record) {
        AtomicInteger attempts = new AtomicInteger();
        return Mono.defer(() -> {
                    attempts.incrementAndGet();
                    return projector.apply(record.value());
                })
                .retryWhen(Retry.fixedDelay(maxAttempts - 1, backoff)
                        // Invalid input is permanent, so it is never retried.
                        .filter(error -> !(error instanceof OrderProjector.InvalidEventException))
                        // After the last attempt, pass on the original error, not a RetryExhaustedException.
                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()))
                // If parking fails too, the error ends the stream. Nothing is skipped, and the record is read again on restart.
                .onErrorResume(error -> deadLetters.park(record, error, attempts.get()))
                .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge()));
    }
}
