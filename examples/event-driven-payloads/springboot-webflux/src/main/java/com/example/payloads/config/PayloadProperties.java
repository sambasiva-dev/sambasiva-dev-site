package com.example.payloads.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings bound from the "payloads" section of application.yml.
 * Every value can be overridden with an environment variable (see application.yml).
 */
@ConfigurationProperties(prefix = "payloads")
public record PayloadProperties(
        String bootstrapServers,
        String topic,
        String consumerGroup,
        long inlineLimitBytes,
        Storage storage) {

    public record Storage(String endpoint, String region, String accessKey, String secretKey, String bucket) {}
}
