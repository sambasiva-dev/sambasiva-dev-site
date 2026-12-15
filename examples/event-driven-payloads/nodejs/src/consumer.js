import { config } from './config.js';
import { sha256Hex } from './envelope.js';
import { consumer } from './kafka.js';
import { getObject, deleteObject } from './storage.js';

export async function startConsumer() {
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.topic, fromBeginning: true });

  // kafkajs commits an offset after eachMessage resolves, so a message is acknowledged only after it is handled.
  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        await handle(message.value.toString());
      } catch (error) {
        // Demo behaviour: log and skip. A production consumer sends this record to a dead-letter topic.
        console.error(`Failed to process offset ${message.offset}: ${error.message}`);
      }
    },
  });

  console.log(`Consumer started on topic ${config.kafka.topic}`);
}

async function handle(json) {
  const envelope = JSON.parse(json);

  if (envelope.mode === 'inline') {
    console.log(`Inline message ${envelope.messageId} (${envelope.payloadBytes} bytes)`);
    processDocument(envelope.payload, envelope.messageId);
    return;
  }

  if (envelope.mode === 'claim-check') {
    const { key } = envelope.claimCheck;
    const bytes = await getObject(key);

    if (bytes === null) {
      // The blob is gone. Either a redelivered message was already processed, or the lifecycle rule expired it.
      console.warn(`Claim ${key} not found. Treating as already processed.`);
      return;
    }

    if (sha256Hex(bytes) !== envelope.sha256) {
      throw new Error(`Checksum mismatch for ${envelope.messageId}`);
    }

    processDocument(JSON.parse(bytes.toString()), envelope.messageId);

    // Delete only after the work succeeds.
    await deleteObject(key);
    return;
  }

  throw new Error(`Unknown mode: ${envelope.mode}`);
}

function processDocument(document, messageId) {
  console.log(`Processed document for message ${messageId} (${Object.keys(document).length} top-level fields)`);
}
