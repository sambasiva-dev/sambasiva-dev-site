using System.Text;
using Confluent.Kafka;
using DeadLetterQueue.Config;
using Microsoft.Extensions.Options;

namespace DeadLetterQueue.Services;

// Parks a record that cannot be processed. The record keeps its key and raw value,
// so a replay sends back exactly what arrived. The headers say why it failed.
public sealed class DeadLetterWriter(
    IOptions<DeadLetterOptions> options,
    KafkaPublisher publisher,
    ILogger<DeadLetterWriter> logger)
{
    public Task ParkAsync(ConsumeResult<string?, string> result, Exception error, int attempts, CancellationToken ct)
    {
        var headers = new Headers
        {
            { "dlq.original-topic", Bytes(result.Topic) },
            { "dlq.original-partition", Bytes(result.Partition.Value.ToString()) },
            { "dlq.original-offset", Bytes(result.Offset.Value.ToString()) },
            { "dlq.consumer-group", Bytes(options.Value.ConsumerGroup) },
            { "dlq.error-class", Bytes(error.GetType().Name) },
            { "dlq.error-message", Bytes(error.Message) },
            { "dlq.attempts", Bytes(attempts.ToString()) },
            { "dlq.failed-at", Bytes(DateTimeOffset.UtcNow.ToString("O")) },
        };

        logger.LogWarning("Parking offset {Offset} of partition {Partition} after {Attempts} attempt(s): {Message}",
            result.Offset.Value, result.Partition.Value, attempts, error.Message);

        return publisher.PublishAsync(options.Value.DeadLetterTopic, result.Message.Key, result.Message.Value, headers, ct);
    }

    private static byte[] Bytes(string text) => Encoding.UTF8.GetBytes(text);
}
