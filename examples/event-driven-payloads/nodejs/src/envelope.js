import { createHash } from 'node:crypto';

export const EVENT_TYPE = 'document.submitted';

// Lowercase hex SHA-256, the same value the Java and .NET examples produce.
export const sha256Hex = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Builds the message that travels through the broker. Same JSON shape in every language example.
// mode 'inline' carries the whole document in `payload`.
// mode 'claim-check' carries a pointer to the blob in `claimCheck`.
export function createEnvelope({ messageId, bytes, mode, document, claimCheck }) {
  return {
    messageId,
    eventType: EVENT_TYPE,
    mode,
    contentType: 'application/json',
    payloadBytes: bytes.length,
    sha256: sha256Hex(bytes),
    ...(mode === 'inline' ? { payload: document } : { claimCheck }),
    publishedAt: new Date().toISOString(),
  };
}
