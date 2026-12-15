package com.example.dlq.config;

import com.example.dlq.orders.OrderProjector;
import org.apache.kafka.common.TopicPartition;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

@Configuration
public class KafkaErrorConfig {

    // Spring Boot applies this handler to every @KafkaListener container.
    @Bean
    public DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template,
                                            @Value("${dlq.dead-letter-topic}") String deadLetterTopic,
                                            @Value("${dlq.max-attempts}") long maxAttempts,
                                            @Value("${dlq.retry-backoff-ms}") long backoffMs) {
        // A record that is still failing is published to the dead-letter topic with error headers.
        // A negative partition lets the producer choose one from the record key.
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(template,
                (record, error) -> new TopicPartition(deadLetterTopic, -1));

        // FixedBackOff counts retries, not attempts: three attempts means one try and two retries.
        DefaultErrorHandler handler = new DefaultErrorHandler(recoverer, new FixedBackOff(backoffMs, maxAttempts - 1));

        // Invalid input never succeeds, so skip the retries and park it at once.
        handler.addNotRetryableExceptions(OrderProjector.InvalidEventException.class);
        return handler;
    }
}
