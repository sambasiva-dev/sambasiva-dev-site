package com.example.dlq.service;

import org.apache.kafka.clients.producer.ProducerRecord;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.kafka.sender.KafkaSender;
import reactor.kafka.sender.SenderRecord;

/** Sends one record and completes when the broker has acknowledged it. */
@Service
public class KafkaPublisher {

    private final KafkaSender<String, String> sender;

    public KafkaPublisher(KafkaSender<String, String> sender) {
        this.sender = sender;
    }

    public Mono<Void> publish(ProducerRecord<String, String> record) {
        return sender.send(Mono.just(SenderRecord.create(record, null)))
                // Reactor Kafka reports a failed send in the result, not as an error signal, so check it here.
                .flatMap(result -> result.exception() == null
                        ? Mono.<Void>empty()
                        : Mono.<Void>error(result.exception()))
                .then();
    }
}
