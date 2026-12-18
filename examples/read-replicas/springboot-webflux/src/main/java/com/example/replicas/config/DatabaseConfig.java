package com.example.replicas.config;

import io.r2dbc.pool.ConnectionPool;
import io.r2dbc.pool.ConnectionPoolConfiguration;
import io.r2dbc.spi.ConnectionFactories;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.r2dbc.core.DatabaseClient;

// Two pools, one per database. Each DatabaseClient is bound to exactly one of them, so the
// code that uses a client decides where its queries run. Nothing routes a query by guessing.
@Configuration
public class DatabaseConfig {

    @Bean(name = "primaryPool", destroyMethod = "dispose")
    ConnectionPool primaryPool(DatabaseProperties props) {
        return pool(props.primaryUrl(), props.poolSize());
    }

    @Bean(name = "replicaPool", destroyMethod = "dispose")
    ConnectionPool replicaPool(DatabaseProperties props) {
        return pool(props.replicaUrl(), props.poolSize());
    }

    @Bean(name = "primaryClient")
    DatabaseClient primaryClient(@Qualifier("primaryPool") ConnectionPool pool) {
        return DatabaseClient.create(pool);
    }

    @Bean(name = "replicaClient")
    DatabaseClient replicaClient(@Qualifier("replicaPool") ConnectionPool pool) {
        return DatabaseClient.create(pool);
    }

    private static ConnectionPool pool(String url, int size) {
        var factory = ConnectionFactories.get(url);
        return new ConnectionPool(ConnectionPoolConfiguration.builder(factory)
                .maxSize(size)
                .build());
    }
}
