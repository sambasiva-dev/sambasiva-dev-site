namespace ReadReplicas.Models;

public sealed record Order(
    Guid Id,
    string CustomerId,
    string Status,
    long TotalCents,
    DateTimeOffset CreatedAt);

public sealed record CreateOrderRequest(string? CustomerId, long TotalCents);
