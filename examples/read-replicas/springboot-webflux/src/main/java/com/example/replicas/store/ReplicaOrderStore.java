package com.example.replicas.store;

import com.example.replicas.model.Order;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.r2dbc.core.DatabaseClient;
import org.springframework.stereotype.Repository;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;

import java.math.BigDecimal;
import java.util.UUID;

// Every query here runs on the replica. It is a standby, so it cannot accept writes, and it
// can be a few seconds behind the primary. Use it for reads that can tolerate that.
@Repository
public class ReplicaOrderStore {

    private final DatabaseClient db;

    public ReplicaOrderStore(@Qualifier("replicaClient") DatabaseClient db) {
        this.db = db;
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

    public Flux<Order> listByCustomer(String customerId, int limit) {
        return db.sql("""
                        SELECT id, customer_id, status, total_cents, created_at
                        FROM orders WHERE customer_id = $1
                        ORDER BY created_at DESC LIMIT $2
                        """)
                .bind(0, customerId)
                .bind(1, limit)
                .map(Order::fromRow)
                .all();
    }

    // Seconds since the replica last replayed a commit from the primary, or -1 if it has not
    // replayed one yet. Caveat: on an idle primary this value grows even when the replica is
    // fully caught up, because no new commits arrive. See the article for a better signal.
    public Mono<Double> replicationLagSeconds() {
        return db.sql("""
                        SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1) AS lag_seconds
                        """)
                .map(row -> row.get("lag_seconds", BigDecimal.class).doubleValue())
                .one();
    }
}
