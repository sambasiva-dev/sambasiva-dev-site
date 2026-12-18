using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using ReadReplicas.Data;
using ReadReplicas.Models;

var builder = WebApplication.CreateBuilder(args);

// Two data sources, one per database. Each is registered under a key, so a class that asks
// for "replica" cannot receive the primary by mistake.
builder.Services.AddKeyedSingleton<NpgsqlDataSource>("primary",
    (_, _) => NpgsqlDataSource.Create(builder.Configuration.GetConnectionString("Primary")!));
builder.Services.AddKeyedSingleton<NpgsqlDataSource>("replica",
    (_, _) => NpgsqlDataSource.Create(builder.Configuration.GetConnectionString("Replica")!));
builder.Services.AddSingleton<PrimaryOrderStore>();
builder.Services.AddSingleton<ReplicaOrderStore>();

var app = builder.Build();

// Writes always go to the primary.
app.MapPost("/orders", async (CreateOrderRequest body, PrimaryOrderStore primary, CancellationToken ct) =>
{
    if (string.IsNullOrWhiteSpace(body.CustomerId) || body.TotalCents < 0)
    {
        return Results.BadRequest(new { error = "customerId is required and totalCents must be >= 0" });
    }

    var order = await primary.CreateAsync(body.CustomerId, body.TotalCents, ct);
    return Results.Created($"/orders/{order.Id}", order);
});

// Reads go to the replica by default. "X-Consistency: strong" reads from the primary.
app.MapGet("/orders/{id:guid}", async (Guid id, HttpContext http, PrimaryOrderStore primary, ReplicaOrderStore replica, CancellationToken ct) =>
{
    var strong = string.Equals(http.Request.Headers["X-Consistency"], "strong", StringComparison.OrdinalIgnoreCase);
    http.Response.Headers["X-Served-By"] = strong ? "primary" : "replica";

    var order = strong ? await primary.GetAsync(id, ct) : await replica.GetAsync(id, ct);
    return order is null ? Results.NotFound() : Results.Ok(order);
});

app.MapGet("/orders", async (string? customerId, int? limit, HttpContext http, ReplicaOrderStore replica, CancellationToken ct) =>
{
    if (string.IsNullOrEmpty(customerId))
    {
        return Results.BadRequest(new { error = "customerId query parameter is required" });
    }

    http.Response.Headers["X-Served-By"] = "replica";
    var orders = await replica.ListByCustomerAsync(customerId, Math.Clamp(limit ?? 20, 1, 100), ct);
    return Results.Ok(orders);
});

app.MapGet("/replication/lag", async (ReplicaOrderStore replica, CancellationToken ct) =>
    Results.Ok(new { replicaLagSeconds = await replica.ReplicationLagSecondsAsync(ct) }));

app.Run();
