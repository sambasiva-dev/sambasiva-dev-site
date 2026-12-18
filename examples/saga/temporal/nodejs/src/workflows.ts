import { proxyActivities, CancellationScope } from '@temporalio/workflow';
import type * as activities from './activities';
import type { Order } from './activities';

const act = proxyActivities<typeof activities>({
  startToCloseTimeout: '30 seconds',
  retry: { maximumAttempts: 5 },
});

export async function placeOrder(order: Order): Promise<void> {
  // Each successful step adds its undo. Undo runs in reverse if a later step fails.
  const compensations: Array<() => Promise<void>> = [];
  try {
    await act.reserveStock(order);
    compensations.unshift(() => act.releaseStock(order));

    await act.chargePayment(order);
    compensations.unshift(() => act.refundPayment(order));

    await act.scheduleShipping(order);
  } catch (err) {
    // Run compensations even if the workflow is cancelled.
    await CancellationScope.nonCancellable(async () => {
      for (const undo of compensations) await undo();
    });
    throw err;
  }
}
