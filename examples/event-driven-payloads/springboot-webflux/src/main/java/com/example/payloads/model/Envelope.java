package com.example.payloads.model;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;

/**
 * The message that travels through the broker. Same JSON shape in every language example.
 *
 * mode = "inline"       -> payload holds the whole document
 * mode = "claim-check"  -> claimCheck points at the blob that holds the document
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record Envelope(
        String messageId,
        String eventType,
        String mode,
        String contentType,
        long payloadBytes,
        String sha256,
        JsonNode payload,
        ClaimCheck claimCheck,
        Instant publishedAt) {

    public record ClaimCheck(String bucket, String key) {}
}
