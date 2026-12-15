import express from 'express';
import { config } from './config.js';
import { producer, consumer } from './kafka.js';
import { publish } from './publisher.js';
import { startConsumer } from './consumer.js';

const app = express();

// Express rejects bodies over 100 KB by default. Raise the limit so the 3 MB demo document can be received.
app.use(express.json({ limit: '16mb' }));

app.post('/publish', async (req, res, next) => {
  try {
    const forceInline = req.query.forceInline === 'true';
    const result = await publish(req.body, { forceInline });
    res.status(202).json(result);
  } catch (error) {
    if (error.type === 'MESSAGE_TOO_LARGE') {
      res.status(413).json({ code: 'MESSAGE_TOO_LARGE', message: error.message });
      return;
    }
    next(error);
  }
});

// Errors from express.json (bad JSON, body too large) keep their own status.
app.use((error, req, res, next) => {
  res.status(error.status ?? 502).json({ code: 'PUBLISH_FAILED', message: error.message });
});

async function main() {
  await producer.connect();
  await startConsumer();

  app.listen(config.port, () => {
    console.log(`Listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    await consumer.disconnect();
    await producer.disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});
