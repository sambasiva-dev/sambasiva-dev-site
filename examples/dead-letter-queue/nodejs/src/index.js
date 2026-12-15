import http from 'node:http';
import { config } from './config.js';
import { producer } from './kafka.js';
import { startConsumer } from './consumer.js';
import { replayDeadLetters } from './replay.js';

await producer.connect();
await startConsumer();

let replaying = false;

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/replay') {
    if (replaying) {
      return send(res, 409, { error: 'a replay is already running' });
    }
    replaying = true;
    try {
      // Fix the cause before you replay. A record that still fails is parked again.
      const replayed = await replayDeadLetters();
      return send(res, 200, { replayed });
    } catch (error) {
      return send(res, 500, { error: error.message });
    } finally {
      replaying = false;
    }
  }
  return send(res, 404, { error: 'not found' });
});

server.listen(config.port, () => {
  console.log(`Listening on port ${config.port}`);
});

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}
