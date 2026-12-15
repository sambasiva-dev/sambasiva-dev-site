using System.IO;
using System.Text.Json;
using Confluent.Kafka;
using Microsoft.Extensions.Options;
using PayloadClaimCheck.Models;
using PayloadClaimCheck.Options;
using PayloadClaimCheck.Util;

namespace PayloadClaimCheck.Services;

/// Reads envelopes from the topic. Claim-check messages are resolved, verified, processed and deleted.
public sealed class ConsumerService(
    ClaimStore claims,
    IOptions<PayloadOptions> options,
    ILogger<ConsumerService> logger) : BackgroundService
{
    private readonly PayloadOptions _options = options.Value;

    // Confluent's Consume() blocks its thread, so the loop runs on a worker thread.
    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>
        Task.Run(() => ConsumeLoopAsync(stoppingToken), stoppingToken);

    private async Task ConsumeLoopAsync(CancellationToken ct)
    {
        using var consumer = new ConsumerBuilder<string, string>(new ConsumerConfig
        {
            BootstrapServers = _options.BootstrapServers,
            GroupId = _options.ConsumerGroup,
            AutoOffsetReset = AutoOffsetReset.Earliest,
            EnableAutoCommit = false,
        }).Build();

        consumer.Subscribe(_options.Topic);
        logger.LogInformation("Consumer started on topic {Topic}", _options.Topic);

        while (!ct.IsCancellationRequested)
        {
            ConsumeResult<string, string> result;
            try
            {
                result = consumer.Consume(ct);
            }
            catch (OperationCanceledException)
            {
                break;
            }

            try
            {
                await HandleAsync(result.Message.Value, ct);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.
                logger.LogError(ex, "Failed to process offset {Offset}", result.TopicPartitionOffset);
            }

            // Commit only after the message has been handled (or deliberately skipped).
            consumer.Commit(result);
        }

        consumer.Close();
    }

    private async Task HandleAsync(string json, CancellationToken ct)
    {
        var envelope = JsonSerializer.Deserialize<Envelope>(json, Json.Options)
            ?? throw new InvalidDataException("Empty envelope");

        if (envelope.Mode == "inline")
        {
            logger.LogInformation("Inline message {MessageId} ({Bytes} bytes)", envelope.MessageId, envelope.PayloadBytes);
            Process(envelope.Payload!.Value, envelope.MessageId);
            return;
        }

        if (envelope.Mode == "claim-check" && envelope.ClaimCheck is { } claim)
        {
            byte[]? bytes = await claims.GetAsync(claim.Key, ct);
            if (bytes is null)
            {
                // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.
                logger.LogWarning("Claim {Key} not found. Treating as already processed.", claim.Key);
                return;
            }

            if (Checksums.Sha256Hex(bytes) != envelope.Sha256)
            {
                throw new InvalidDataException($"Checksum mismatch for {envelope.MessageId}");
            }

            using var document = JsonDocument.Parse(bytes);
            Process(document.RootElement, envelope.MessageId);

            // Delete only after the work succeeds.
            await claims.DeleteAsync(claim.Key, ct);
            return;
        }

        throw new InvalidDataException($"Unknown mode: {envelope.Mode}");
    }

    private void Process(JsonElement document, string messageId)
    {
        int fields = document.ValueKind == JsonValueKind.Object ? document.EnumerateObject().Count() : 0;
        logger.LogInformation("Processed document for message {MessageId} ({Fields} top-level fields)", messageId, fields);
    }
}
