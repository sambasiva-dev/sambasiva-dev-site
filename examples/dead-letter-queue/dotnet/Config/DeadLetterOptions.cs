namespace DeadLetterQueue.Config;

// Bound from the "DeadLetter" section of appsettings.json. Each value can be overridden with an environment variable, such as DeadLetter__MaxAttempts.
public sealed class DeadLetterOptions
{
    public string BootstrapServers { get; set; } = "localhost:9092";
    public string OrdersTopic { get; set; } = "orders.events";
    public string DeadLetterTopic { get; set; } = "orders.events-dlt";
    public string ConsumerGroup { get; set; } = "order-projector";
    public string ReplayGroup { get; set; } = "dead-letter-replay";
    public int MaxAttempts { get; set; } = 3;
    public int RetryBackoffMs { get; set; } = 1000;
    public double TransientFailureRate { get; set; } = 0;
    public int ReplayIdleMs { get; set; } = 10000;
}
