using System.Collections.Concurrent;
using System.Text.Json;
using DeadLetterQueue.Config;
using DeadLetterQueue.Models;
using Microsoft.Extensions.Options;

namespace DeadLetterQueue.Services;

// Applies order events to a read model. Bad input is permanent. A slow store is transient.
public sealed class OrderProjector(IOptions<DeadLetterOptions> options, ILogger<OrderProjector> logger)
{
    private readonly ConcurrentDictionary<string, string> _statusByOrder = new();
    private readonly ConcurrentDictionary<string, bool> _appliedEvents = new();
    private readonly double _transientFailureRate = options.Value.TransientFailureRate;

    public void Apply(string raw)
    {
        var evt = Parse(raw);

        // A redelivered or replayed event must not change the state twice.
        if (_appliedEvents.ContainsKey(evt.EventId))
        {
            logger.LogInformation("Event {EventId} already applied, skipping", evt.EventId);
            return;
        }

        // Stands in for a slow database or downstream service.
        if (Random.Shared.NextDouble() < _transientFailureRate)
        {
            throw new TransientFailureException($"read model timed out for order {evt.OrderId}");
        }

        _statusByOrder[evt.OrderId] = evt.Type;
        _appliedEvents[evt.EventId] = true;
        logger.LogInformation("Order {OrderId} is now {Type} (event {EventId})", evt.OrderId, evt.Type, evt.EventId);
    }

    private static OrderEvent Parse(string raw)
    {
        using var document = ParseJson(raw);
        var root = document.RootElement;
        if (root.ValueKind != JsonValueKind.Object)
        {
            throw new InvalidEventException("payload is not a JSON object");
        }

        return new OrderEvent(
            EventId: Text(root, "eventId"),
            OrderId: Text(root, "orderId"),
            Type: Text(root, "type"),
            Amount: Number(root, "amount"));
    }

    private static JsonDocument ParseJson(string raw)
    {
        try
        {
            return JsonDocument.Parse(raw);
        }
        catch (JsonException)
        {
            throw new InvalidEventException("payload is not valid JSON");
        }
    }

    private static string Text(JsonElement root, string name)
    {
        if (root.TryGetProperty(name, out var value)
            && value.ValueKind == JsonValueKind.String
            && !string.IsNullOrWhiteSpace(value.GetString()))
        {
            return value.GetString()!;
        }
        throw new InvalidEventException($"missing {name}");
    }

    private static double Number(JsonElement root, string name)
    {
        if (root.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.Number)
        {
            return value.GetDouble();
        }
        throw new InvalidEventException("amount must be a number");
    }
}
