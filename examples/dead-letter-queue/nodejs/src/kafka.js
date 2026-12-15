import { Kafka, logLevel } from 'kafkajs';
import { config } from './config.js';

export const kafka = new Kafka({
  clientId: config.kafka.clientId,
  brokers: config.kafka.brokers,
  logLevel: logLevel.WARN,
});

// Idempotent producer: a retried send does not write the same record twice.
// One producer serves the dead-letter writes and the replay.
export const producer = kafka.producer({ idempotent: true, maxInFlightRequests: 1 });
