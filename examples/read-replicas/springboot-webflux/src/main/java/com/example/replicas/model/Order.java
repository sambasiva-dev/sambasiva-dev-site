package com.example.replicas.model;

import io.r2dbc.spi.Readable;

import java.time.OffsetDateTime;
import java.util.UUID;

public record Order(
        UUID id,
        String customerId,
        String status,
        long totalCents,
        OffsetDateTime createdAt) {

    // Maps one row from any SELECT or RETURNING clause that lists these five columns.
    public static Order fromRow(Readable row) {
        return new Order(
                row.get("id", UUID.class),
                row.get("customer_id", String.class),
                row.get("status", String.class),
                row.get("total_cents", Long.class),
                row.get("created_at", OffsetDateTime.class));
    }
}
