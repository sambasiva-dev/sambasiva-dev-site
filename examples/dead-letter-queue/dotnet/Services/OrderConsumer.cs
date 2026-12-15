using Confluent.Kafka;
using DeadLetterQueue.Config;
using DeadLetterQueue.Models;
using Microsoft.Extensions.Options;

namespace DeadLetterQueue.Services;

// Reads the orders topic. Each record gets bounded attempts, then is parked if it still fails.
public sealed class OrderConsumer(
    IOptions<DeadLetterOptions> options,
    OrderProjector projector,
    DeadLetterWriter deadLetters,
    ILogger<OrderConsumer> logger) : BackgroundService
{
    // Consume blocks the thread, so the loop runs on its own worker thread.
    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>
        Task.Run(() => Run(stoppingToken), stoppingToken);

    private void Run(CancellationToken stoppingToken)
    {
        var config = new ConsumerConfig
        {
            BootstrapServers = options.Value.BootstrapServers,
            GroupId = options.Value.ConsumerGroup,
            AutoOffsetReset = AutoOffsetReset.Earliest,
            // Offsets are committed by hand, only after a record is applied or parked.
            EnableAutoCommit = false,
        };

        using var consumer = new ConsumerBuilder<string?, string>(config).Build();
        consumer.Subscribe(options.Value.OrdersTopic);
        logger.LogInformation("Consumer started on {Topic}", options.Value.OrdersTopic);

        while (!stoppingToken.IsCancellationRequested)
        {
            ConsumeResult<string?, string> result;
            try
            {
                result = consumer.Consume(stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }

            // If parking fails, the exception stops the host instead of skipping the record. The record is read again on restart.
            Handle(result, stoppingToken);
            consumer.Commit(result);
        }

        consumer.Close();
    }

    private void Handle(ConsumeResult<string?, string> result, CancellationToken ct)
    {
        var attempts = 0;
        while (true)
        {
            attempts++;
            try
            {
                projector.Apply(result.Message.Value);
                return;
            }
            catch (TransientFailureException error) when (attempts < options.Value.MaxAttempts)
            {
                logger.LogWarning("Attempt {Attempt} failed ({Message}). Retrying in {Backoff} ms.",
                    attempts, error.Message, options.Value.RetryBackoffMs);
                Thread.Sleep(options.Value.RetryBackoffMs);
            }
            catch (Exception error)
            {
                // Invalid input skips the retries. A transient error lands here after the last attempt.
                deadLetters.ParkAsync(result, error, attempts, ct).GetAwaiter().GetResult();
                return;
            }
        }
    }
}
