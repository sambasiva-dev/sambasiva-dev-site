using Confluent.Kafka;
using DeadLetterQueue.Config;
using Microsoft.Extensions.Options;

namespace DeadLetterQueue.Services;

// One idempotent producer for the whole app. ProduceAsync returns once the broker has acknowledged the record, and throws if it could not.
public sealed class KafkaPublisher : IDisposable
{
    private readonly IProducer<string?, string> _producer;

    public KafkaPublisher(IOptions<DeadLetterOptions> options)
    {
        var config = new ProducerConfig
        {
            BootstrapServers = options.Value.BootstrapServers,
            EnableIdempotence = true,
            Acks = Acks.All,
        };
        _producer = new ProducerBuilder<string?, string>(config).Build();
    }

    public async Task PublishAsync(string topic, string? key, string value, Headers? headers = null, CancellationToken ct = default)
    {
        await _producer.ProduceAsync(topic, new Message<string?, string> { Key = key, Value = value, Headers = headers }, ct);
    }

    public void Dispose() => _producer.Dispose();
}
