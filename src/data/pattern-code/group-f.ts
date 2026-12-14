import type { PatternCode } from '../system-design-patterns';

export const groupFCode: Record<string, PatternCode[]> = {
  'hot-partition': [
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Service
public class LikeCounterService {

    private static final int BUCKETS = 16;
    private final ReactiveStringRedisTemplate redis;

    public LikeCounterService(ReactiveStringRedisTemplate redis) {
        this.redis = redis;
    }

    // Pick a random bucket so one viral post spreads its writes across 16 keys.
    public Mono<Long> like(String postId) {
        int bucket = ThreadLocalRandom.current().nextInt(BUCKETS);
        return redis.opsForValue().increment("likes:" + postId + "#" + bucket);
    }

    // Fan out to every bucket without blocking, then sum the results.
    public Mono<Long> count(String postId) {
        return Flux.range(0, BUCKETS)
                .flatMap(i -> redis.opsForValue().get("likes:" + postId + "#" + i)
                        .map(Long::parseLong)
                        .defaultIfEmpty(0L))
                .reduce(0L, Long::sum);
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using StackExchange.Redis;

public sealed class LikeCounterService
{
    private const int Buckets = 16;
    private readonly IDatabase _redis;

    public LikeCounterService(IConnectionMultiplexer multiplexer)
    {
        _redis = multiplexer.GetDatabase();
    }

    // Each like goes to a random bucket, so one viral post never hits a single key.
    public Task<long> LikeAsync(string postId)
    {
        int bucket = Random.Shared.Next(Buckets);
        return _redis.StringIncrementAsync("likes:" + postId + "#" + bucket);
    }

    // A read fetches every bucket in one round trip and sums the results.
    public async Task<long> CountAsync(string postId)
    {
        RedisKey[] keys = Enumerable.Range(0, Buckets)
            .Select(i => (RedisKey)("likes:" + postId + "#" + i))
            .ToArray();
        RedisValue[] values = await _redis.StringGetAsync(keys);

        long total = 0;
        foreach (RedisValue value in values)
        {
            if (value.HasValue)
            {
                total += (long)value;
            }
        }
        return total;
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Redis from 'ioredis';

const BUCKETS = 16;
const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');

// Each like goes to a random bucket, so one viral post never hits a single key.
export async function like(postId: string): Promise<number> {
  const bucket = Math.floor(Math.random() * BUCKETS);
  return redis.incr('likes:' + postId + '#' + bucket);
}

// A read fetches every bucket in one round trip and sums the results.
export async function count(postId: string): Promise<number> {
  const keys = Array.from({ length: BUCKETS }, (_, i) => 'likes:' + postId + '#' + i);
  const values = await redis.mget(keys);
  return values.reduce<number>((sum, v) => sum + (v === null ? 0 : Number(v)), 0);
}`
    }
  ],
  'split-brain': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@RestController
@RequestMapping("/accounts")
public class AccountController {

    private final LeaseMonitor lease;
    private final AccountWriter writer;

    public AccountController(LeaseMonitor lease, AccountWriter writer) {
        this.lease = lease;
        this.writer = writer;
    }

    @PutMapping("/{id}/balance")
    public ResponseEntity<Void> updateBalance(@PathVariable long id,
                                              @RequestHeader("X-Fencing-Token") long token,
                                              @RequestBody BalanceUpdate body) {
        // Step down: without a majority of heartbeats, this node stops accepting writes.
        if (!lease.hasQuorum()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).build();
        }
        writer.updateBalance(id, body.balance(), token);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(StaleLeaderException.class)
    public ResponseEntity<String> handleStale(StaleLeaderException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ex.getMessage());
    }

    public record BalanceUpdate(BigDecimal balance) {}
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Service
public class AccountWriter {

    private final DatabaseClient db;

    public AccountWriter(DatabaseClient db) {
        this.db = db;
    }

    // The update applies only when the stored token is older than the incoming one.
    public Mono<Void> updateBalance(long accountId, BigDecimal balance, long fencingToken) {
        return db.sql("UPDATE accounts SET balance = :balance, fence_token = :setToken "
                        + "WHERE id = :id AND fence_token < :token")
                .bind("balance", balance)
                .bind("setToken", fencingToken)
                .bind("token", fencingToken)
                .bind("id", accountId)
                .fetch()
                .rowsUpdated()
                .flatMap(updated -> {
                    if (updated == 0) {
                        return Mono.<Void>error(new StaleLeaderException(
                                "Write rejected: token " + fencingToken + " is not newer"));
                    }
                    return Mono.<Void>empty();
                });
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `using Microsoft.AspNetCore.Mvc;

var app = WebApplication.CreateBuilder(args).Build();

app.MapPut("/accounts/{id:long}/balance", async (long id,
    [FromHeader(Name = "X-Fencing-Token")] long token,
    BalanceUpdate body, LeaseMonitor lease, AccountWriter writer) =>
{
    // Step down: without a majority of heartbeats, this node stops accepting writes.
    if (!lease.HasQuorum)
    {
        return Results.StatusCode(503);
    }
    try
    {
        await writer.UpdateBalanceAsync(id, body.Balance, token);
        return Results.NoContent();
    }
    catch (StaleLeaderException ex)
    {
        return Results.Conflict(ex.Message);
    }
});

public record BalanceUpdate(decimal Balance);

public sealed class AccountWriter(AppDbContext db)
{
    // The update runs only when the stored token is older than the incoming one.
    public async Task UpdateBalanceAsync(long accountId, decimal balance, long fencingToken)
    {
        int updated = await db.Accounts
            .Where(a => a.Id == accountId && a.FenceToken < fencingToken)
            .ExecuteUpdateAsync(s => s
                .SetProperty(a => a.Balance, balance)
                .SetProperty(a => a.FenceToken, fencingToken));

        if (updated == 0)
        {
            throw new StaleLeaderException(
                "Write rejected: token " + fencingToken + " is not newer than the stored token");
        }
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `import Fastify from 'fastify';
import { Pool } from 'pg';

const app = Fastify();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Replace with a check against the lease service: true only while a majority of heartbeats answer.
const hasQuorum = (): boolean => true;

app.put<{ Params: { id: string }; Body: { balance: string } }>('/accounts/:id/balance', async (req, reply) => {
  // Step down: without a majority, this node stops accepting writes.
  if (!hasQuorum()) {
    return reply.code(503).send({ error: 'no quorum' });
  }

  const token = Number(req.headers['x-fencing-token']);
  // The fencing check runs in the same statement as the update.
  const result = await pool.query(
    'UPDATE accounts SET balance = $1, fence_token = $2 WHERE id = $3 AND fence_token < $2',
    [req.body.balance, token, req.params.id]
  );

  if (result.rowCount === 0) {
    return reply.code(409).send({ error: 'stale fencing token' });
  }
  return reply.code(204).send();
});`
    }
  ],
  'clock-skew': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: `@Service
public class ProfileService {

    private final HybridLogicalClock clock;
    private final ProfileRepository profiles;

    public ProfileService(HybridLogicalClock clock, ProfileRepository profiles) {
        this.clock = clock;
        this.profiles = profiles;
    }

    // A local edit is stamped by the clock, so it sorts after anything this node has seen.
    @Transactional
    public void rename(String userId, String name) {
        applyIfNewer(userId, name, clock.now());
    }

    // A replicated edit merges its stamp into the clock, then keeps the newer value.
    @Transactional
    public void applyRemote(String userId, String name, HybridLogicalClock.Timestamp remote) {
        clock.receive(remote);
        applyIfNewer(userId, name, remote);
    }

    private void applyIfNewer(String userId, String name, HybridLogicalClock.Timestamp stamp) {
        Profile current = profiles.findById(userId).orElse(null);
        if (current == null || stamp.compareTo(current.stamp()) > 0) {
            profiles.save(new Profile(userId, name, stamp));
        }
    }
}`
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: `@Service
public class ReplicationClient {

    private final HybridLogicalClock clock;
    private final WebClient replica;

    public ReplicationClient(HybridLogicalClock clock, WebClient.Builder builder) {
        this.clock = clock;
        this.replica = builder.baseUrl("http://replica:8080").build();
    }

    // Stamp each write, send the stamp with it, then merge the replica's stamp back into our clock.
    public Mono<HybridLogicalClock.Timestamp> replicate(String key, String value) {
        return Mono.fromCallable(clock::now)
                .flatMap(stamp -> replica.put()
                        .uri("/kv/{key}", key)
                        .header("X-HLC-Physical", String.valueOf(stamp.physical()))
                        .header("X-HLC-Counter", String.valueOf(stamp.counter()))
                        .bodyValue(value)
                        .retrieve()
                        .toBodilessEntity()
                        .map(resp -> {
                            long physical = Long.parseLong(resp.getHeaders().getFirst("X-HLC-Physical"));
                            int counter = Integer.parseInt(resp.getHeaders().getFirst("X-HLC-Counter"));
                            return clock.receive(new HybridLogicalClock.Timestamp(physical, counter));
                        }));
    }
}`
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: `public readonly record struct HlcTimestamp(long Physical, int Counter) : IComparable<HlcTimestamp>
{
    public int CompareTo(HlcTimestamp other) =>
        Physical != other.Physical ? Physical.CompareTo(other.Physical) : Counter.CompareTo(other.Counter);
}

public sealed class HybridLogicalClock
{
    private readonly object _lock = new();
    private readonly Func<long> _wallClockMillis;
    private long _lastPhysical;
    private int _counter;

    public HybridLogicalClock() : this(() => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()) { }

    public HybridLogicalClock(Func<long> wallClockMillis) => _wallClockMillis = wallClockMillis;

    // Stamp a local write.
    public HlcTimestamp Now()
    {
        lock (_lock)
        {
            long pt = _wallClockMillis();
            if (pt > _lastPhysical) { _lastPhysical = pt; _counter = 0; }
            else { _counter++; }
            return new HlcTimestamp(_lastPhysical, _counter);
        }
    }

    // Merge a stamp received from another node, so later local writes sort after it.
    public HlcTimestamp Receive(HlcTimestamp remote)
    {
        lock (_lock)
        {
            long pt = _wallClockMillis();
            long max = Math.Max(pt, Math.Max(_lastPhysical, remote.Physical));
            if (max == _lastPhysical && max == remote.Physical) _counter = Math.Max(_counter, remote.Counter) + 1;
            else if (max == _lastPhysical) _counter++;
            else if (max == remote.Physical) _counter = remote.Counter + 1;
            else _counter = 0;
            _lastPhysical = max;
            return new HlcTimestamp(_lastPhysical, _counter);
        }
    }
}`
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: `export interface HlcTimestamp {
  physical: number;
  counter: number;
}

export class HybridLogicalClock {
  private lastPhysical = 0;
  private counter = 0;

  constructor(private readonly wallClock: () => number = () => Date.now()) {}

  // Stamp a local write.
  now(): HlcTimestamp {
    const pt = this.wallClock();
    if (pt > this.lastPhysical) {
      this.lastPhysical = pt;
      this.counter = 0;
    } else {
      this.counter++;
    }
    return { physical: this.lastPhysical, counter: this.counter };
  }

  // Merge a stamp received from another node, so later local writes sort after it.
  receive(remote: HlcTimestamp): HlcTimestamp {
    const max = Math.max(this.wallClock(), this.lastPhysical, remote.physical);
    if (max === this.lastPhysical && max === remote.physical) {
      this.counter = Math.max(this.counter, remote.counter) + 1;
    } else if (max === this.lastPhysical) {
      this.counter++;
    } else if (max === remote.physical) {
      this.counter = remote.counter + 1;
    } else {
      this.counter = 0;
    }
    this.lastPhysical = max;
    return { physical: this.lastPhysical, counter: this.counter };
  }
}`
    }
  ]
};
