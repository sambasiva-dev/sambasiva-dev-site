using Microsoft.Extensions.Configuration;
using Temporalio.Client;
using Temporalio.Worker;
using OrderSaga.Activities;
using OrderSaga.Workflows;

namespace OrderSaga.Worker;

// Runs the saga and its activities on the task queue from configuration.
// Run it as a hosted service or a second process, separate from the web API.
public static class OrderWorker
{
    public static async Task RunAsync(IConfiguration config)
    {
        var address = config["Temporal:Address"] ?? "localhost:7233";
        var taskQueue = config["Temporal:TaskQueue"] ?? "orders";

        var client = await TemporalClient.ConnectAsync(new(address));
        using var worker = new TemporalWorker(client, new TemporalWorkerOptions(taskQueue)
            .AddWorkflow<OrderSagaWorkflow>()
            .AddAllActivities(new OrderActivities()));
        await worker.ExecuteAsync();
    }
}
