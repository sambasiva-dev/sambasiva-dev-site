using System.Text.Json;
using Amazon.Runtime;
using Amazon.S3;
using Confluent.Kafka;
using Microsoft.Extensions.Options;
using PayloadClaimCheck.Options;
using PayloadClaimCheck.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<PayloadOptions>(builder.Configuration.GetSection("Payloads"));

// S3 client. ServiceURL and ForcePathStyle point it at MinIO locally.
builder.Services.AddSingleton<IAmazonS3>(sp =>
{
    var storage = sp.GetRequiredService<IOptions<PayloadOptions>>().Value.Storage;
    return new AmazonS3Client(
        new BasicAWSCredentials(storage.AccessKey, storage.SecretKey),
        new AmazonS3Config
        {
            ServiceURL = storage.Endpoint,
            AuthenticationRegion = storage.Region,
            ForcePathStyle = true,
        });
});

// One producer for the whole app. Idempotence prevents duplicates when the producer retries.
builder.Services.AddSingleton<IProducer<string, string>>(sp =>
{
    var options = sp.GetRequiredService<IOptions<PayloadOptions>>().Value;
    return new ProducerBuilder<string, string>(new ProducerConfig
    {
        BootstrapServers = options.BootstrapServers,
        Acks = Acks.All,
        EnableIdempotence = true,
    }).Build();
});

builder.Services.AddSingleton<ClaimStore>();
builder.Services.AddSingleton<PublishService>();
builder.Services.AddHostedService<ConsumerService>();

var app = builder.Build();

// A nullable bool makes ?forceInline optional. A plain bool query parameter is required in minimal APIs.
app.MapPost("/publish", async (JsonElement document, bool? forceInline, PublishService publisher, CancellationToken ct) =>
{
    try
    {
        var result = await publisher.PublishAsync(document, forceInline ?? false, ct);
        return Results.Accepted(value: result);
    }
    catch (ProduceException<string, string> ex) when (ex.Error.Code == ErrorCode.MsgSizeTooLarge)
    {
        return Results.Problem(
            statusCode: StatusCodes.Status413PayloadTooLarge,
            title: "MESSAGE_TOO_LARGE",
            detail: ex.Error.Reason);
    }
});

app.Run();
