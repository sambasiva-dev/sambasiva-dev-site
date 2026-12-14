import CircuitBreakerScene from './CircuitBreakerScene.astro';
import RetryWithBackoffScene from './RetryWithBackoffScene.astro';
import BulkheadScene from './BulkheadScene.astro';
import TransactionalOutboxScene from './TransactionalOutboxScene.astro';
import SagaScene from './SagaScene.astro';
import IdempotentConsumerScene from './IdempotentConsumerScene.astro';
import CacheAsideScene from './CacheAsideScene.astro';
import RateLimiterScene from './RateLimiterScene.astro';
import DeadLetterQueueScene from './DeadLetterQueueScene.astro';
import ApiGatewayScene from './ApiGatewayScene.astro';
import BackendForFrontendScene from './BackendForFrontendScene.astro';
import DatabasePerServiceScene from './DatabasePerServiceScene.astro';
import CqrsScene from './CqrsScene.astro';
import CompetingConsumersScene from './CompetingConsumersScene.astro';
import LoadSheddingScene from './LoadSheddingScene.astro';
import CanaryReleaseScene from './CanaryReleaseScene.astro';
import ShardingScene from './ShardingScene.astro';
import StranglerFigScene from './StranglerFigScene.astro';
import ServiceDiscoveryScene from './ServiceDiscoveryScene.astro';
import ServiceMeshSidecarScene from './ServiceMeshSidecarScene.astro';
import ApiCompositionScene from './ApiCompositionScene.astro';
import EventSourcingScene from './EventSourcingScene.astro';
import ReadReplicasScene from './ReadReplicasScene.astro';
import ClaimCheckScene from './ClaimCheckScene.astro';
import HedgedRequestsScene from './HedgedRequestsScene.astro';
import HealthChecksScene from './HealthChecksScene.astro';
import DistributedTracingScene from './DistributedTracingScene.astro';
import FeatureTogglesScene from './FeatureTogglesScene.astro';
import LeaderElectionScene from './LeaderElectionScene.astro';
import ConsistentHashingScene from './ConsistentHashingScene.astro';
import HotPartitionScene from './HotPartitionScene.astro';
import SplitBrainScene from './SplitBrainScene.astro';
import ClockSkewScene from './ClockSkewScene.astro';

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
  'dead-letter-queue': DeadLetterQueueScene,
  'api-gateway': ApiGatewayScene,
  'backend-for-frontend': BackendForFrontendScene,
  'database-per-service': DatabasePerServiceScene,
  'cqrs': CqrsScene,
  'competing-consumers': CompetingConsumersScene,
  'load-shedding': LoadSheddingScene,
  'canary-release': CanaryReleaseScene,
  'sharding': ShardingScene,
  'strangler-fig': StranglerFigScene,
  'service-discovery': ServiceDiscoveryScene,
  'service-mesh-sidecar': ServiceMeshSidecarScene,
  'api-composition': ApiCompositionScene,
  'event-sourcing': EventSourcingScene,
  'read-replicas': ReadReplicasScene,
  'claim-check': ClaimCheckScene,
  'hedged-requests': HedgedRequestsScene,
  'health-checks': HealthChecksScene,
  'distributed-tracing': DistributedTracingScene,
  'feature-toggles': FeatureTogglesScene,
  'leader-election': LeaderElectionScene,
  'consistent-hashing': ConsistentHashingScene,
  'hot-partition': HotPartitionScene,
  'split-brain': SplitBrainScene,
  'clock-skew': ClockSkewScene
};
