using System.Text;
using Confluent.Kafka;
using DeadLetterQueue.Config;
using Microsoft.Extensions.Options;

namespace DeadLetterQueue.Services;

// Sends parked records back to the topic they came from.
//
// The replay takes a snapshot of the dead-letter topic first: the high-water mark of each partition.
// It processes only the records before those offsets, so a record parked during the replay waits for the next one.
public sealed class ReplayService(
    IOptions<DeadLetterOptions> options,
    KafkaPublisher publisher,
    ILogger<ReplayService> logger)
{
    public async Task<int> ReplayAsync(CancellationToken ct)
    {
        var config = new ConsumerConfig
        {
            BootstrapServers = options.Value.BootstrapServers,
            GroupId = options.Value.ReplayGroup,
            AutoOffsetReset = AutoOffsetReset.Earliest,
            EnableAutoCommit = false,
        };

        using var consumer = new ConsumerBuilder<string?, string>(config).Build();
        var timeout = TimeSpan.FromSeconds(10);

        // The snapshot: the offset the next record of each partition will get.
        var topic = consumer.GetMetadata(timeout).Topics.Single(t => t.Topic == options.Value.DeadLetterTopic);
        var ends = new Dictionary<int, long>();
        foreach (var partition in topic.Partitions)
        {
            var watermarks = consumer.QueryWatermarkOffsets(new TopicPartition(topic.Topic, partition.PartitionId), timeout);
            ends[partition.PartitionId] = watermarks.High.Value;
        }

        var pending = ends.Where(end => end.Value > 0).Select(end => end.Key).ToHashSet();
        if (pending.Count == 0)
        {
            return 0;
        }

        consumer.Subscribe(options.Value.DeadLetterTopic);
        var idle = TimeSpan.FromMilliseconds(options.Value.ReplayIdleMs);
        var replayed = 0;

        // The loop ends when every partition has reached its snapshot end, or when the topic has been quiet for the idle time.
        while (pending.Count > 0)
        {
            var result = consumer.Consume(idle);
            if (result is null)
            {
                break;
            }

            var partition = result.Partition.Value;
            var end = ends[partition];
            if (result.Offset.Value >= end)
            {
                // Parked after the snapshot. Leave it uncommitted for the next replay.
                pending.Remove(partition);
                continue;
            }

            var target = Encoding.UTF8.GetString(result.Message.Headers.GetLastBytes("dlq.original-topic"));
            await publisher.PublishAsync(target, result.Message.Key, result.Message.Value, ct: ct);
            consumer.Commit(result);
            replayed++;

            if (result.Offset.Value + 1 >= end)
            {
                pending.Remove(partition);
            }
        }

        logger.LogInformation("Replayed {Count} record(s) to their original topics", replayed);
        return replayed;
    }
}
