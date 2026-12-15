// The version grows by one with every change to the order, so a consumer can tell old or repeated events from new ones.
public record OrderEvent(string OrderId, string CustomerId, string Type, long Version, DateTimeOffset OccurredAt);
