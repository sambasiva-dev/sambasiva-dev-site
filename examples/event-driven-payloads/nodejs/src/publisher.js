import { randomUUID } from 'node:crypto';
import { config } from './config.js';
import { createEnvelope } from './envelope.js';
import { putObject } from './storage.js';
import { producer } from './kafka.js';

/**
 * The publishing side. It decides between the inline path and the claim-check path,
 * then sends one envelope to the broker.
 *
 * @param document any JSON value
 * @param options.forceInline send any size inline. Used only to show what happens without claim check.
 */
export async function publish(document, { forceInline = false } = {}) {
  const bytes = Buffer.from(JSON.stringify(document));
  const messageId = randomUUID();
  const inline = forceInline || bytes.length <= config.inlineLimitBytes;

  let envelope;
  if (inline) {
    envelope = createEnvelope({ messageId, bytes, mode: 'inline', document });
  } else {
    // Step 1: store the blob first, so a reference never points at a missing object.
    const key = `claims/${messageId}.json`;
    await putObject(key, bytes);

    // Step 2: publish only the small envelope with the claim.
    envelope = createEnvelope({
      messageId,
      bytes,
      mode: 'claim-check',
      claimCheck: { bucket: config.storage.bucket, key },
    });
  }

  await producer.send({
    topic: config.kafka.topic,
    messages: [{
      key: messageId,
      value: JSON.stringify(envelope),
      headers: { 'x-payload-mode': envelope.mode },
    }],
  });

  return { messageId, mode: envelope.mode, payloadBytes: bytes.length };
}
