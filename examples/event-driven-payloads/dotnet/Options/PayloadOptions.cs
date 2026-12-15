namespace PayloadClaimCheck.Options;

/// Bound from the "Payloads" section of appsettings.json. Override with environment variables,
/// for example Payloads__Storage__Endpoint=http://localhost:9000.
public sealed class PayloadOptions
{
    public string BootstrapServers { get; set; } = "localhost:9092";
    public string Topic { get; set; } = "document-events";
    public string ConsumerGroup { get; set; } = "document-processor";

    /// Payloads at or below this size travel inline. Larger ones use the claim-check path.
    public long InlineLimitBytes { get; set; } = 262_144;

    public StorageOptions Storage { get; set; } = new();
}

public sealed class StorageOptions
{
    public string Endpoint { get; set; } = "http://localhost:9000";
    public string Region { get; set; } = "us-east-1";
    public string AccessKey { get; set; } = "minioadmin";
    public string SecretKey { get; set; } = "minioadmin";
    public string Bucket { get; set; } = "payload-store";
}
