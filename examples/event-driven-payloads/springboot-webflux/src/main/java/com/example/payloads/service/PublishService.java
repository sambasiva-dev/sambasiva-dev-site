package com.example.payloads.service;

import com.example.payloads.config.PayloadProperties;
import com.example.payloads.model.Envelope;
import com.example.payloads.model.Envelope.ClaimCheck;
import com.example.payloads.model.PublishResult;
import com.example.payloads.util.Checksums;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.header.Header;
import org.apache.kafka.common.header.internals.RecordHeader;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.kafka.sender.KafkaSender;
import reactor.kafka.sender.SenderRecord;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * The publishing side. It decides between the inline path and the claim-check path,
 * then sends one envelope to the broker.
 */
@Service
public class PublishService {

    static final String EVENT_TYPE = "document.submitted";

    private final ObjectMapper objectMapper;
    private final PayloadStore payloadStore;
    private final KafkaSender<String, String> sender;
    private final PayloadProperties props;

    public PublishService(ObjectMapper objectMapper, PayloadStore payloadStore,
                          KafkaSender<String, String> sender, PayloadProperties props) {
        this.objectMapper = objectMapper;
        this.payloadStore = payloadStore;
        this.sender = sender;
        this.props = props;
    }

    /**
     * @param forceInline true sends any size inline. Used only to show what happens without claim check.
     */
    public Mono<PublishResult> publish(JsonNode document, boolean forceInline) {
        return Mono.fromCallable(() -> objectMapper.writeValueAsBytes(document))
                .flatMap(bytes -> {
                    String messageId = UUID.randomUUID().toString();
                    String sha256 = Checksums.sha256Hex(bytes);
                    boolean inline = forceInline || bytes.length <= props.inlineLimitBytes();

                    if (inline) {
                        Envelope envelope = new Envelope(messageId, EVENT_TYPE, "inline",
                                "application/json", bytes.length, sha256, document, null, Instant.now());
                        return send(envelope)
                                .thenReturn(new PublishResult(messageId, "inline", bytes.length));
                    }

                    // Claim check. Step 1: store the blob first, so a reference never points at a missing object.
                    String key = "claims/" + messageId + ".json";
                    ClaimCheck claim = new ClaimCheck(payloadStore.bucket(), key);
                    return payloadStore.put(key, bytes)
                            // Step 2: publish only the small envelope with the claim.
                            .then(Mono.defer(() -> send(new Envelope(messageId, EVENT_TYPE, "claim-check",
                                    "application/json", bytes.length, sha256, null, claim, Instant.now()))))
                            .thenReturn(new PublishResult(messageId, "claim-check", bytes.length));
                });
    }

    private Mono<Void> send(Envelope envelope) {
        return Mono.fromCallable(() -> objectMapper.writeValueAsString(envelope))
                .flatMap(json -> {
                    List<Header> headers = List.of(new RecordHeader(
                            "x-payload-mode", envelope.mode().getBytes(StandardCharsets.UTF_8)));
                    ProducerRecord<String, String> record =
                            new ProducerRecord<>(props.topic(), null, envelope.messageId(), json, headers);
                    return sender.send(Mono.just(SenderRecord.create(record, envelope.messageId())))
                            .single()
                            .flatMap(result -> result.exception() == null
                                    ? Mono.<Void>empty()
                                    : Mono.<Void>error(result.exception()));
                });
    }
}
