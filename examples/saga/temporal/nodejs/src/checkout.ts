import express from 'express';
import { Connection, Client } from '@temporalio/client';
import { placeOrder } from './workflows';

// Checkout endpoint (Express): starts the workflow and returns immediately.
// Settings come from the environment: TEMPORAL_ADDRESS, TEMPORAL_TASK_QUEUE and PORT.
async function main(): Promise<void> {
  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',
  });
  const client = new Client({ connection });
  const taskQueue = process.env.TEMPORAL_TASK_QUEUE ?? 'orders';

  const app = express();
  app.use(express.json());

  app.post('/checkout', async (req, res) => {
    const order = req.body;
    // The workflow ID is the business key, so a duplicate checkout reuses the same saga.
    const handle = await client.workflow.start(placeOrder, {
      taskQueue,
      workflowId: `order-${order.id}`,
      args: [order],
    });
    res.status(202).json({ workflowId: handle.workflowId });
  });

  app.listen(Number(process.env.PORT ?? 3000));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
