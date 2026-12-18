package com.example.replicas.store;

import com.example.replicas.model.Order;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Mono;

import java.util.UUID;

// Every query here runs on the primary. Writes must go here, and so must reads that
// need the newest data (see OrderController, X-Consistency: strong).
@Repository
public class PrimaryOrderStore {

    private final DatabaseClient db;

    public PrimaryOrderStore(@Qualifier("primaryClient") DatabaseClient db) {
        this.db = db;
    }

    public Mono<Order> create(String customerId, long totalCents) {
        return db.sql("""
                        INSERT INTO orders (id, customer_id, status, total_cents, created_at)
                        VALUES ($1, $2, 'PLACED', $3, now())
                        RETURNING id, customer_id, status, total_cents, created_at
                        """)
                .bind(0, UUID.randomUUID())
                .bind(1, customerId)
                .bind(2, totalCents)
                .map(Order::fromRow)
                .one();
    }

    public Mono<Order> get(UUID id) {
        return db.sql("""
                        SELECT id, customer_id, status, total_cents, created_at
                        FROM orders WHERE id = $1
                        """)
                .bind(0, id)
                .map(Order::fromRow)
                .one();
    }
}
