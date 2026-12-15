// Permanent: the record is malformed. A retry cannot fix it, so it goes straight to the dead-letter topic.
export class InvalidEventError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidEventError';
  }
}

// Transient: a dependency is slow or unavailable. A retry may succeed.
export class TransientFailureError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TransientFailureError';
  }
}
