using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.Extensions.Options;
using PayloadClaimCheck.Options;

namespace PayloadClaimCheck.Services;

/// Blob storage for large payloads.
public sealed class ClaimStore(IAmazonS3 s3, IOptions<PayloadOptions> options)
{
    public string Bucket { get; } = options.Value.Storage.Bucket;

    public async Task PutAsync(string key, byte[] bytes, CancellationToken ct)
    {
        using var stream = new MemoryStream(bytes);
        await s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = Bucket,
            Key = key,
            ContentType = "application/json",
            InputStream = stream,
        }, ct);
    }

    /// Returns null when the blob does not exist.
    public async Task<byte[]?> GetAsync(string key, CancellationToken ct)
    {
        try
        {
            using var response = await s3.GetObjectAsync(Bucket, key, ct);
            using var buffer = new MemoryStream();
            await response.ResponseStream.CopyToAsync(buffer, ct);
            return buffer.ToArray();
        }
        catch (AmazonS3Exception ex) when (ex.ErrorCode == "NoSuchKey")
        {
            return null;
        }
    }

    public Task DeleteAsync(string key, CancellationToken ct) =>
        s3.DeleteObjectAsync(Bucket, key, ct);
}
