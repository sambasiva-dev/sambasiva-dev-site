import express from 'express';
import { config } from './config.js';
import { closePools } from './db.js';
import { createOrder, getOrder, listOrders, replicationLagSeconds } from './orders.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const app = express();
app.use(express.json());

// Writes always go to the primary.
app.post('/orders', async (req, res) => {
  const { customerId, totalCents } = req.body ?? {};
  if (typeof customerId !== 'string' || customerId.trim() === '' || !Number.isInteger(totalCents) || totalCents < 0) {
    return res.status(400).json({ error: 'customerId (string) and totalCents (integer >= 0) are required' });
  }
  const order = await createOrder({ customerId, totalCents });
  res.status(201).location(`/orders/${order.id}`).json(order);
});

// Reads go to the replica by default. "X-Consistency: strong" reads from the primary.
app.get('/orders/:id', async (req, res) => {
  if (!UUID.test(req.params.id)) {
    return res.status(400).json({ error: 'id must be a UUID' });
  }
  const strong = req.get('X-Consistency') === 'strong';
  const servedBy = strong ? 'primary' : 'replica';
  const order = await getOrder(req.params.id, { strong });
  res.set('X-Served-By', servedBy);
  if (!order) {
    return res.status(404).json({ error: 'not found' });
  }
  res.json(order);
});

app.get('/orders', async (req, res) => {
  const customerId = req.query.customerId;
  if (typeof customerId !== 'string' || customerId === '') {
    return res.status(400).json({ error: 'customerId query parameter is required' });
  }
  const limit = Math.min(Math.max(Number(req.query.limit ?? 20) || 20, 1), 100);
  res.set('X-Served-By', 'replica');
  res.json(await listOrders(customerId, limit));
});

app.get('/replication/lag', async (req, res) => {
  res.json({ replicaLagSeconds: await replicationLagSeconds() });
});

// Express 5 passes rejected promises from async handlers here.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'internal error' });
});

const server = app.listen(config.port, () => {
  console.log(`read-replicas listening on http://localhost:${config.port}`);
});

// Stop accepting requests, then close the pools so the process can exit.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => closePools().finally(() => process.exit(0)));
  });
}
