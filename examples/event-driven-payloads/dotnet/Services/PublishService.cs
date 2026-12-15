using System.Text;
using System.Text.Json;
using Confluent.Kafka;
using Microsoft.Extensions.Options;
using PayloadClaimCheck.Models;
using PayloadClaimCheck.Options;
using PayloadClaimCheck.Util;

namespace PayloadClaimCheck.Services;

/// The publishing side. It decides between the inline path and the claim-check path,
/// then sends one envelope to the broker.
public sealed class PublishService(
    ClaimStore claims,
    IProducer<string, string> producer,
    IOptions<PayloadOptions> options)
{
    public const string EventType = "document.submitted";

    private readonly PayloadOptions _options = options.Value;

    /// forceInline = true sends any size inline. Used only to show what happens without claim check.
    public async Task<PublishResult> PublishAsync(JsonElement document, bool forceInline, CancellationToken ct)
    {
        byte[] bytes = JsonSerializer.SerializeToUtf8Bytes(document, Json.Options);
        string messageId = Guid.NewGuid().ToString();
        string sha256 = Checksums.Sha256Hex(bytes);
        bool inline = forceInline || bytes.Length <= _options.InlineLimitBytes;

        Envelope envelope;
        if (inline)
        {
            envelope = new Envelope(messageId, EventType, "inline", "application/json",
                bytes.Length, sha256, document, null, DateTimeOffset.UtcNow);
        }
        else
        {
            // Step 1: store the blob first, so a reference never points at a missing object.
            string key = $"claims/{messageId}.json";
            await claims.PutAsync(key, bytes, ct);

            // Step 2: publish only the small envelope with the claim.
            envelope = new Envelope(messageId, EventType, "claim-check", "application/json",
                bytes.Length, sha256, null, new ClaimCheck(claims.Bucket, key), DateTimeOffset.UtcNow);
        }

        await SendAsync(envelope, ct);
        return new PublishResult(messageId, envelope.Mode, bytes.Length);
    }

    private async Task SendAsync(Envelope envelope, CancellationToken ct)
    {
        var message = new Message<string, string>
        {
            Key = envelope.MessageId,
            Value = JsonSerializer.Serialize(envelope, Json.Options),
            Headers = new Headers { { "x-payload-mode", Encoding.UTF8.GetBytes(envelope.Mode) } },
        };
        await producer.ProduceAsync(_options.Topic, message, ct);
    }
}
