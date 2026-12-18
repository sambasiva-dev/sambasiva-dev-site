using Temporalio.Exceptions;
using Temporalio.Workflows;
using OrderSaga.Activities;
using OrderSaga.Models;

namespace OrderSaga.Workflows;

[Workflow]
public class OrderSagaWorkflow
{
    [WorkflowRun]
    public async Task PlaceOrderAsync(Order order)
    {
        var options = new ActivityOptions { StartToCloseTimeout = TimeSpan.FromSeconds(30) };

        // Each successful step adds its undo. Undo runs in reverse if a later step fails.
        var compensations = new List<Func<Task>>();
        try
        {
            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ReserveStockAsync(order), options);
            compensations.Add(() => Workflow.ExecuteActivityAsync((OrderActivities a) => a.ReleaseStockAsync(order), options));

            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ChargePaymentAsync(order), options);
            compensations.Add(() => Workflow.ExecuteActivityAsync((OrderActivities a) => a.RefundPaymentAsync(order), options));

            await Workflow.ExecuteActivityAsync((OrderActivities a) => a.ScheduleShippingAsync(order), options);
        }
        catch (ActivityFailureException)
        {
            compensations.Reverse();
            foreach (var undo in compensations) await undo();
            throw;
        }
    }
}
