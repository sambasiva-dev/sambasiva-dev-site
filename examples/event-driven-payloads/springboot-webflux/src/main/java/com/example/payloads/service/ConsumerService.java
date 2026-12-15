package com.example.payloads.service;

import com.example.payloads.model.Envelope;
import com.example.payloads.util.Checksums;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import reactor.core.Disposable;
import reactor.core.publisher.Mono;
import reactor.kafka.receiver.KafkaReceiver;
import reactor.kafka.receiver.ReceiverRecord;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

import java.util.concurrent.atomic.AtomicReference;

/**
 * Reads envelopes from the topic. For claim-check messages it downloads the blob,
 * verifies the checksum, processes the document and deletes the blob.
 */
@Service
public class ConsumerService {

    private static final Logger log = LoggerFactory.getLogger(ConsumerService.class);

    private final KafkaReceiver<String, String> receiver;
    private final PayloadStore payloadStore;
    private final ObjectMapper objectMapper;
    private final AtomicReference<Disposable> subscription = new AtomicReference<>();

    public ConsumerService(KafkaReceiver<String, String> receiver, PayloadStore payloadStore,
                           ObjectMapper objectMapper) {
        this.receiver = receiver;
        this.payloadStore = payloadStore;
        this.objectMapper = objectMapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void start() {
        // concatMap keeps records in the order they arrive. Use flatMap with a concurrency
        // limit when throughput matters more than per-partition order.
        subscription.set(receiver.receive()
                .concatMap(this::handle)
                .subscribe());
        log.info("Consumer started");
    }

    @PreDestroy
    public void stop() {
        Disposable current = subscription.get();
        if (current != null) current.dispose();
    }

    private Mono<Void> handle(ReceiverRecord<String, String> record) {
        return process(record.value())
                .onErrorResume(error -> {
                    // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.
                    log.error("Failed to process offset {}: {}", record.offset(), error.getMessage());
                    return Mono.empty();
                })
                .then(Mono.fromRunnable(() -> record.receiverOffset().acknowledge()));
    }

    private Mono<Void> process(String json) {
        return Mono.fromCallable(() -> objectMapper.readValue(json, Envelope.class))
                .flatMap(envelope -> {
                    if ("inline".equals(envelope.mode())) {
                        log.info("Inline message {} ({} bytes)", envelope.messageId(), envelope.payloadBytes());
                        return handleDocument(envelope.payload(), envelope.messageId());
                    }
                    if ("claim-check".equals(envelope.mode())) {
                        return claimAndProcess(envelope);
                    }
                    return Mono.error(new IllegalArgumentException("Unknown mode: " + envelope.mode()));
                });
    }

    private Mono<Void> claimAndProcess(Envelope envelope) {
        String key = envelope.claimCheck().key();
        return payloadStore.get(key)
                .flatMap(bytes -> {
                    if (!Checksums.sha256Hex(bytes).equals(envelope.sha256())) {
                        return Mono.error(new IllegalStateException("Checksum mismatch for " + envelope.messageId()));
                    }
                    return Mono.fromCallable(() -> objectMapper.readTree(bytes))
                            .flatMap(document -> handleDocument(document, envelope.messageId()))
                            // Delete only after the work succeeds.
                            .then(Mono.defer(() -> payloadStore.delete(key)));
                })
                .onErrorResume(NoSuchKeyException.class, error -> {
                    // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.
                    log.warn("Claim {} not found. Treating as already processed.", key);
                    return Mono.empty();
                });
    }

    private Mono<Void> handleDocument(JsonNode document, String messageId) {
        return Mono.fromRunnable(() ->
                log.info("Processed document for message {} ({} top-level fields)",
                        messageId, document.size()));
    }
}
