namespace PayloadClaimCheck.Models;

public sealed record PublishResult(string MessageId, string Mode, long PayloadBytes);
