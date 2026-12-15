package com.example.dlq.orders;

import org.apache.kafka.clients.admin.AdminClient;
import org.apache.kafka.clients.admin.AdminClientConfig;
import org.apache.kafka.clients.admin.OffsetSpec;
import org.apache.kafka.clients.admin.TopicDescription;
import org.apache.kafka.clients.consumer.Consumer;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.ConsumerRecords;
import org.apache.kafka.clients.consumer.OffsetAndMetadata;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.TopicPartitionInfo;
import org.apache.kafka.common.header.Header;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.ConsumerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Sends parked records back to the topic they came from.
 *
 * The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.
 * It processes only the records before those offsets, so a record parked during the replay waits for the next one.
 */
@Service
public class ReplayService {

    private final ConsumerFactory<String, String> consumerFactory;
    private final KafkaTemplate<String, String> template;
    private final String bootstrapServers;
    private final String deadLetterTopic;
    private final String replayGroup;
    private final long idleMs;

    public ReplayService(ConsumerFactory<String, String> consumerFactory,
                         KafkaTemplate<String, String> template,
                         @Value("${spring.kafka.bootstrap-servers}") String bootstrapServers,
                         @Value("${dlq.dead-letter-topic}") String deadLetterTopic,
                         @Value("${dlq.replay-group}") String replayGroup,
                         @Value("${dlq.replay-idle-ms}") long idleMs) {
        this.consumerFactory = consumerFactory;
        this.template = template;
        this.bootstrapServers = bootstrapServers;
        this.deadLetterTopic = deadLetterTopic;
        this.replayGroup = replayGroup;
        this.idleMs = idleMs;
    }

    /** Returns the number of records sent back. */
    public int replay() {
        Map<Integer, Long> ends = endOffsets();
        Set<Integer> pending = new HashSet<>();
        ends.forEach((partition, end) -> {
            if (end > 0) {
                pending.add(partition);
            }
        });
        if (pending.isEmpty()) {
            return 0;
        }

        int replayed = 0;
        try (Consumer<String, String> consumer = consumerFactory.createConsumer(replayGroup, "dlq-replay")) {
            consumer.subscribe(List.of(deadLetterTopic));
            long quietSince = System.currentTimeMillis();

            // The loop ends when every partition has reached its snapshot end, or when the topic has been quiet
            // for the idle time. The quiet check covers partitions whose records were all committed by an earlier replay.
            while (!pending.isEmpty() && System.currentTimeMillis() - quietSince < idleMs) {
                ConsumerRecords<String, String> records = consumer.poll(Duration.ofMillis(500));
                if (records.isEmpty()) {
                    continue;
                }
                quietSince = System.currentTimeMillis();

                for (ConsumerRecord<String, String> record : records) {
                    long end = ends.getOrDefault(record.partition(), 0L);
                    if (record.offset() >= end) {
                        // Parked after the snapshot. Leave it uncommitted for the next replay.
                        pending.remove(record.partition());
                        continue;
                    }

                    // Block until the broker confirms, then commit only this record's offset.
                    template.send(originalTopic(record), record.key(), record.value()).get();
                    consumer.commitSync(Map.of(
                            new TopicPartition(record.topic(), record.partition()),
                            new OffsetAndMetadata(record.offset() + 1)));
                    replayed++;

                    if (record.offset() + 1 >= end) {
                        pending.remove(record.partition());
                    }
                }
            }
        } catch (Exception e) {
            throw new IllegalStateException("Replay failed after " + replayed + " record(s)", e);
        }
        return replayed;
    }

    // The end offset of each partition: the offset the next record will get.
    private Map<Integer, Long> endOffsets() {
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
        } catch (Exception e) {
            throw new IllegalStateException("Could not read the offsets of " + deadLetterTopic, e);
        }
    }

    private static String originalTopic(ConsumerRecord<String, String> record) {
        Header header = record.headers().lastHeader(KafkaHeaders.DLT_ORIGINAL_TOPIC);
        if (header == null) {
            throw new IllegalStateException("Record has no " + KafkaHeaders.DLT_ORIGINAL_TOPIC + " header");
        }
        return new String(header.value(), StandardCharsets.UTF_8);
    }
}
