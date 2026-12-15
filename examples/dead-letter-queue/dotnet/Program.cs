using DeadLetterQueue.Config;
using DeadLetterQueue.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOptions<DeadLetterOptions>().Bind(builder.Configuration.GetSection("DeadLetter"));
builder.Services.AddSingleton<KafkaPublisher>();
builder.Services.AddSingleton<OrderProjector>();
builder.Services.AddSingleton<DeadLetterWriter>();
builder.Services.AddSingleton<ReplayService>();
builder.Services.AddHostedService<OrderConsumer>();

var app = builder.Build();

// Sends back everything parked in the dead-letter topic. Fix the cause first, or the records fail again and are parked again.
app.MapPost("/replay", async (ReplayService replay, CancellationToken ct) =>
{
    var replayed = await replay.ReplayAsync(ct);
    return Results.Ok(new { replayed });
});

app.Run();
