import { config } from './config.js';
import { kafka } from './kafka.js';
import { InvalidEventError } from './errors.js';
import { applyEvent } from './projector.js';
import { parkRecord } from './dead-letter.js';

const consumer = kafka.consumer({ groupId: config.kafka.consumerGroup });

export async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.ordersTopic, fromBeginning: true });

  // kafkajs waits for eachMessage to resolve before it commits that offset.
  // It handles one message at a time per partition, so a partition's records keep their order.
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      await handleWithRetries(topic, partition, message);
    },
  });

  console.log(`Consumer started on ${config.kafka.ordersTopic}`);
}

async function handleWithRetries(topic, partition, message) {
  const raw = message.value.toString();

  for (let attempt = 1; ; attempt++) {
    try {
      applyEvent(raw);
      return;
    } catch (error) {
      // Invalid input skips the retries. A transient error gets a bounded number of attempts.
      const transient = !(error instanceof InvalidEventError);
      if (transient && attempt < config.retry.maxAttempts) {
        console.warn(`Attempt ${attempt} failed (${error.message}). Retrying in ${config.retry.backoffMs} ms.`);
        await sleep(config.retry.backoffMs);
        continue;
      }

      // Park the record and return, so the partition moves on. If the park fails, the error
      // propagates and kafkajs redelivers the record instead of skipping it.
      console.error(`Parking offset ${message.offset} after ${attempt} attempt(s): ${error.message}`);
      await parkRecord(topic, partition, message, error, attempt);
      return;
    }
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
