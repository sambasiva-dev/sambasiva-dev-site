using Temporalio.Activities;
using OrderSaga.Models;

namespace OrderSaga.Activities;

// Each activity calls one service over its API. Temporal retries them, so they must be idempotent.
public class OrderActivities
{
    [Activity] public virtual Task ReserveStockAsync(Order order) { /* call inventory API */ return Task.CompletedTask; }
    [Activity] public virtual Task ReleaseStockAsync(Order order) { /* call inventory API */ return Task.CompletedTask; }
    [Activity] public virtual Task ChargePaymentAsync(Order order) { /* call payment API */ return Task.CompletedTask; }
    [Activity] public virtual Task RefundPaymentAsync(Order order) { /* call payment API */ return Task.CompletedTask; }
    [Activity] public virtual Task ScheduleShippingAsync(Order order) { /* call shipping API */ return Task.CompletedTask; }
}
