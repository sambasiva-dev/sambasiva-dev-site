using Temporalio.Client;
using OrderSaga.Models;
using OrderSaga.Workflows;

// Checkout endpoint (ASP.NET minimal API): starts the workflow and returns immediately.
// Address and task queue come from appsettings.json, or from environment variables such as Temporal__Address.
var builder = WebApplication.CreateBuilder(args);
var address = builder.Configuration["Temporal:Address"] ?? "localhost:7233";
var taskQueue = builder.Configuration["Temporal:TaskQueue"] ?? "orders";

var temporal = await TemporalClient.ConnectAsync(new(address));
var app = builder.Build();

app.MapPost("/checkout", async (Order order) =>
{
    // The workflow ID is the business key, so a duplicate checkout reuses the same saga.
    var workflowId = $"order-{order.Id}";
    await temporal.StartWorkflowAsync(
        (OrderSagaWorkflow wf) => wf.PlaceOrderAsync(order),
        new(id: workflowId, taskQueue: taskQueue));
    return Results.Accepted($"/orders/{order.Id}", new { workflowId });
});

app.Run();
