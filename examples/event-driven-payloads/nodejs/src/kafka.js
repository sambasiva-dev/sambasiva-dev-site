import { Kafka, logLevel } from 'kafkajs';
import { config } from './config.js';

const kafka = new Kafka({
  clientId: 'payload-claim-check-node',
  brokers: config.kafka.brokers,
  logLevel: logLevel.WARN,
});

// Idempotent producer: retries do not create duplicate records in the topic.
export const producer = kafka.producer({ idempotent: true, maxInFlightRequests: 1 });

// The consumer retries longer, because the broker can take a few seconds to load its group coordinator after startup.
export const consumer = kafka.consumer({
  groupId: config.kafka.consumerGroup,
  retry: { initialRetryTime: 500, retries: 10 },
});
