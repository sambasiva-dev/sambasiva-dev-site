// Settings come from environment variables, with defaults for the local Docker Compose setup.
export const config = {
  port: Number(process.env.PORT ?? 8080),
  kafka: {
    brokers: (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    clientId: 'dead-letter-queue-node',
    ordersTopic: process.env.ORDERS_TOPIC ?? 'orders.events',
    deadLetterTopic: process.env.DEAD_LETTER_TOPIC ?? 'orders.events-dlt',
    consumerGroup: process.env.CONSUMER_GROUP ?? 'order-projector',
    replayGroup: process.env.REPLAY_GROUP ?? 'dead-letter-replay',
  },
  retry: {
    // Total attempts for a transient failure, including the first try.
    maxAttempts: Number(process.env.MAX_ATTEMPTS ?? 3),
    backoffMs: Number(process.env.RETRY_BACKOFF_MS ?? 1000),
  },
  // Share of read-model calls that fail on purpose, from 0 to 1, so you can watch the retries.
  transientFailureRate: Number(process.env.TRANSIENT_FAILURE_RATE ?? 0),
  replayIdleMs: Number(process.env.REPLAY_IDLE_MS ?? 10000),
};
