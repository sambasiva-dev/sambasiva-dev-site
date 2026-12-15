package com.example.dlq.service;

import com.example.dlq.config.KafkaConfig;
import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.AdminClientConfig;
import org.apache.kafka.clients.admin.OffsetSpec;
import org.apache.kafka.clients.admin.TopicDescription;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.TopicPartitionInfo;
import org.apache.kafka.common.header.Header;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;
import reactor.kafka.receiver.KafkaReceiver;
import reactor.kafka.receiver.ReceiverRecord;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeoutException;

/**
 * Sends parked records back to the topic they came from.
 *
 * The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.
 * It processes only the records before those offsets, so a record parked during the replay waits for the next one.
 */
@Service
public class ReplayService {

    private final KafkaPublisher publisher;
    private final String bootstrapServers;
    private final String deadLetterTopic;
    private final String replayGroup;
    private final Duration idle;

    public ReplayService(KafkaPublisher publisher,
                         @Value("${dlq.bootstrap-servers}") String bootstrapServers,
                         @Value("${dlq.dead-letter-topic}") String deadLetterTopic,
                         @Value("${dlq.replay-group}") String replayGroup,
                         @Value("${dlq.replay-idle-ms}") long idleMs) {
        this.publisher = publisher;
        this.bootstrapServers = bootstrapServers;
        this.deadLetterTopic = deadLetterTopic;
        this.replayGroup = replayGroup;
        this.idle = Duration.ofMillis(idleMs);
    }

    /** Completes with the number of records sent back. */
    public Mono<Integer> replay() {
        return endOffsets().flatMap(ends -> {
            Set<Integer> pending = new HashSet<>();
            ends.forEach((partition, end) -> {
                if (end > 0) {
                    pending.add(partition);
                }
            });
            if (pending.isEmpty()) {
                return Mono.just(0);
            }

            KafkaReceiver<String, String> receiver =
                    KafkaReceiver.create(KafkaConfig.receiverOptions(bootstrapServers, replayGroup, deadLetterTopic));

            return receiver.receive()
                    // Ends the replay when the topic has been quiet for the idle time. This covers partitions
                    // whose records were all committed by an earlier replay.
                    .timeout(idle)
                    // Stops reading once every partition has reached its snapshot end.
                    .takeWhile(record -> !pending.isEmpty())
                    .concatMap(record -> {
                        int partition = record.partition();
                        long end = ends.getOrDefault(partition, 0L);
                        if (record.offset() >= end) {
                            // Parked after the snapshot. Leave it uncommitted for the next replay.
                            pending.remove(partition);
                            return Mono.<Integer>empty();
                        }
                        return publisher.publish(originalRecord(record))
                                .then(Mono.fromRunnable(() -> {
                                    record.receiverOffset().acknowledge();
                                    if (record.offset() + 1 >= end) {
                                        pending.remove(partition);
                                    }
                                }))
                                .thenReturn(1);
                    })
                    .onErrorResume(TimeoutException.class, error -> Mono.empty())
                    .reduce(0, Integer::sum);
        });
    }

    // The end offset of each partition: the offset the next record will get. Admin calls block, so they run on a bounded elastic thread.
    private Mono<Map<Integer, Long>> endOffsets() {
        return Mono.fromCallable(() -> {
            Map<String, Object> props = Map.of(AdminClientConfig.BOOTSTRAP_SERVERS_CONFIG, bootstrapServers);
            try (AdminClient admin = AdminClient.create(props)) {
                TopicDescription description = admin.describeTopics(List.of(deadLetterTopic))
                        .allTopicNames().get().get(deadLetterTopic);

                Map<TopicPartition, OffsetSpec> request = new HashMap<>();
                for (TopicPartitionInfo partition : description.partitions()) {
                    request.put(new TopicPartition(deadLetterTopic, partition.partition()), OffsetSpec.latest());
                }

                Map<Integer, Long> ends = new HashMap<>();
                admin.listOffsets(request).all().get()
                        .forEach((partition, info) -> ends.put(partition.partition(), info.offset()));
                return ends;
            }
        }).subscribeOn(Schedulers.boundedElastic());
    }

    // The same key and raw value, sent back to the topic named in the header.
    private static ProducerRecord<String, String> originalRecord(ReceiverRecord<String, String> record) {
        Header header = record.headers().lastHeader("dlq.original-topic");
        if (header == null) {
            throw new IllegalStateException("Record has no dlq.original-topic header");
        }
        String topic = new String(header.value(), StandardCharsets.UTF_8);
        return new ProducerRecord<>(topic, record.key(), record.value());
    }
}
