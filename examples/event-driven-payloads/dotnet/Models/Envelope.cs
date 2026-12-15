using System.Text.Json;

namespace PayloadClaimCheck.Models;

/// The message that travels through the broker. Same JSON shape in every language example.
/// Mode "inline" fills Payload. Mode "claim-check" fills ClaimCheck.
public sealed record Envelope(
    string MessageId,
    string EventType,
    string Mode,
    string ContentType,
    long PayloadBytes,
    string Sha256,
    JsonElement? Payload,
    ClaimCheck? ClaimCheck,
    DateTimeOffset PublishedAt);

public sealed record ClaimCheck(string Bucket, string Key);
