import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from './activities';

// Runs the saga and its activities on the task queue from the environment.
// TEMPORAL_ADDRESS defaults to localhost:7233. Start with: npm run worker
async function run(): Promise<void> {
  const connection = await NativeConnection.connect({
    address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',
  });
  const worker = await Worker.create({
    connection,
    workflowsPath: require.resolve('./workflows'),
    activities,
    taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? 'orders',
  });
  await worker.run();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
