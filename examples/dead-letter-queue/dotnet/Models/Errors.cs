namespace DeadLetterQueue.Models;

// Permanent: the record is malformed, and a retry cannot fix it.
public sealed class InvalidEventException(string message) : Exception(message);

// Transient: a dependency is slow or unavailable, and a retry may succeed.
public sealed class TransientFailureException(string message) : Exception(message);
