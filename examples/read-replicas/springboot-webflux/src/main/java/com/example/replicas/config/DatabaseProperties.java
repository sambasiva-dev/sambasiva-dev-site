package com.example.replicas.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.database")
public record DatabaseProperties(String primaryUrl, String replicaUrl, int poolSize) {
}
