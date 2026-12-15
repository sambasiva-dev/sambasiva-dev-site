import { config } from './config.js';
import { InvalidEventError, TransientFailureError } from './errors.js';

// The read model keeps the latest status of each order. Applied event IDs are remembered,
// so a redelivered or replayed event is skipped instead of applied twice.
const statusByOrder = new Map();
const appliedEvents = new Set();

export function parseEvent(raw) {
  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    throw new InvalidEventError('payload is not valid JSON');
  }

  if (typeof event !== 'object' || event === null || Array.isArray(event)) {
    throw new InvalidEventError('payload is not a JSON object');
  }
  for (const field of ['eventId', 'orderId', 'type']) {
    if (typeof event[field] !== 'string' || event[field].trim() === '') {
      throw new InvalidEventError(`missing ${field}`);
    }
  }
  if (typeof event.amount !== 'number') {
    throw new InvalidEventError('amount must be a number');
  }
  return event;
}

export function applyEvent(raw) {
  const event = parseEvent(raw);

  if (appliedEvents.has(event.eventId)) {
    console.log(`Event ${event.eventId} already applied, skipping`);
    return;
  }

  // Stands in for a slow database or downstream service.
  if (Math.random() < config.transientFailureRate) {
    throw new TransientFailureError(`read model timed out for order ${event.orderId}`);
  }

  statusByOrder.set(event.orderId, event.type);
  appliedEvents.add(event.eventId);
  console.log(`Order ${event.orderId} is now ${event.type} (event ${event.eventId})`);
}
