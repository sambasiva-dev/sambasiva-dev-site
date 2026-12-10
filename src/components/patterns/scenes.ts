import CircuitBreakerScene from './CircuitBreakerScene.astro';
import RetryWithBackoffScene from './RetryWithBackoffScene.astro';
import BulkheadScene from './BulkheadScene.astro';
import TransactionalOutboxScene from './TransactionalOutboxScene.astro';
import SagaScene from './SagaScene.astro';
import IdempotentConsumerScene from './IdempotentConsumerScene.astro';
import CacheAsideScene from './CacheAsideScene.astro';
import RateLimiterScene from './RateLimiterScene.astro';
import DeadLetterQueueScene from './DeadLetterQueueScene.astro';

// Maps a pattern slug to its animated scene. Each scene is a self-contained Astro component.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const patternScenes: Record<string, any> = {
  'circuit-breaker': CircuitBreakerScene,
  'retry-with-backoff': RetryWithBackoffScene,
  'bulkhead': BulkheadScene,
  'transactional-outbox': TransactionalOutboxScene,
  'saga': SagaScene,
  'idempotent-consumer': IdempotentConsumerScene,
  'cache-aside': CacheAsideScene,
  'rate-limiter': RateLimiterScene,
  'dead-letter-queue': DeadLetterQueueScene
};
