namespace DeadLetterQueue.Models;

// One order event as it appears on the topic. OrderProjector checks each field before it is used.
public sealed record OrderEvent(string EventId, string OrderId, string Type, double Amount);
