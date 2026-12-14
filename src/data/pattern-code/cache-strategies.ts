import type { PatternCode } from '../system-design-patterns';

// Code for the four cache write and read policies. Each tab lists its files: the code,
// then the project file (pom.xml, csproj, package.json) and its config (application.yml, appsettings.json).
export const cacheStrategyCode: Record<string, PatternCode[]> = {
  'read-through': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: [`@Configuration
public class ProductCacheConfig {

    // The loader runs on a miss. The application only calls productCache.get(id).
    @Bean
    public LoadingCache<String, Product> productCache(ProductRepository repository) {
        return Caffeine.newBuilder()
                .maximumSize(10_000)
                .expireAfterWrite(Duration.ofMinutes(10))
                .build(id -> repository.findById(id).orElseThrow());
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
# The cache size and the 10-minute TTL are set in ProductCacheConfig, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-read-through</artifactId>
    <version>1.0.0</version>
    <name>product-read-through</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- In-process cache with a loader (LoadingCache) -->
        <dependency>
            <groupId>com.github.ben-manes.caffeine</groupId>
            <artifactId>caffeine</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: [`@Configuration
public class ProductCacheConfig {

    // Async loader: on a miss the cache calls the reactive repository and stores the future.
    @Bean
    public AsyncLoadingCache<String, Product> productCache(ProductRepository repository) {
        return Caffeine.newBuilder()
                .maximumSize(10_000)
                .expireAfterWrite(Duration.ofMinutes(10))
                .buildAsync((id, executor) -> repository.findById(id).toFuture());
    }
}

@Service
public class ProductService {

    private final AsyncLoadingCache<String, Product> productCache;

    public ProductService(AsyncLoadingCache<String, Product> productCache) {
        this.productCache = productCache;
    }

    // Callers ask the cache only. A miss is loaded through the loader above.
    public Mono<Product> getProduct(String id) {
        return Mono.fromFuture(productCache.get(id));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
# The cache size and the 10-minute TTL are set in ProductCacheConfig, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-read-through-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-read-through-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductRepository (R2DBC, non-blocking SQL) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- In-process async cache with a loader (AsyncLoadingCache) -->
        <dependency>
            <groupId>com.github.ben-manes.caffeine</groupId>
            <artifactId>caffeine</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: [`public sealed class ProductReadThrough(AppDbContext db, IMemoryCache cache)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);

    // The loader is defined once. Callers never query the database for reads.
    public Task<Product?> GetProductAsync(string id) =>
        cache.GetOrCreateAsync("product:" + id, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = Ttl;
            return await db.Products.FindAsync(id);
        });
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext. IMemoryCache comes with the web SDK. -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ['**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`.']
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: [`import { LRUCache } from 'lru-cache';
import { Pool } from 'pg';

interface Product { id: string; name: string; price: number; }

const db = new Pool({ connectionString: process.env.DATABASE_URL });

// The loader is set once, with the cache. Callers ask for a product and never query the database.
const products = new LRUCache<string, Product>({
  max: 10_000,
  ttl: 10 * 60 * 1000,
  fetchMethod: async (id: string) => {
    const { rows } = await db.query('SELECT id, name, price FROM products WHERE id = $1', [id]);
    return rows[0];  // undefined when the product does not exist
  }
});

export function getProduct(id: string): Promise<Product | undefined> {
  return products.fetch(id);
}`, `// file: package.json
{
  "name": "product-read-through",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-read-through.js"
  },
  "dependencies": {
    "lru-cache": "^11.0.2",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ['The `package.json` lists the dependencies. Run `npm install`, then `npm run build`.']
    }
  ],
  'write-through': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: [`@Service
public class PriceService {

    private final ProductRepository repository;
    private final RedisTemplate<String, Product> redis;

    public PriceService(ProductRepository repository, RedisTemplate<String, Product> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    public Product updatePrice(String id, BigDecimal price) {
        Product product = repository.findById(id).orElseThrow();
        product.setPrice(price);
        Product saved = repository.save(product);                                  // 1. database first
        redis.opsForValue().set("product:" + id, saved, Duration.ofMinutes(10));   // 2. then the cache
        return saved;
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379
  jpa:
    open-in-view: false`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-through</artifactId>
    <version>1.0.0</version>
    <name>product-write-through</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- RedisTemplate for the cache write -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: [`@Service
public class PriceService {

    private final ProductRepository repository;                    // R2DBC
    private final ReactiveRedisTemplate<String, Product> redis;

    public PriceService(ProductRepository repository, ReactiveRedisTemplate<String, Product> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    public Mono<Product> updatePrice(String id, BigDecimal price) {
        return repository.findById(id)
                .switchIfEmpty(Mono.error(new NoSuchElementException("product not found: " + id)))
                .flatMap(product -> {
                    product.setPrice(price);
                    return repository.save(product);                          // 1. database first
                })
                .flatMap(saved -> redis.opsForValue()
                        .set("product:" + saved.getId(), saved, Duration.ofMinutes(10))   // 2. then the cache
                        .thenReturn(saved));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-through-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-write-through-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- ReactiveRedisTemplate for the cache write -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: [`public sealed class PriceService(AppDbContext db, IConnectionMultiplexer redis)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    private readonly IDatabase _cache = redis.GetDatabase();

    public async Task<Product> UpdatePriceAsync(string id, decimal price)
    {
        Product product = await db.Products.FindAsync(id) ?? throw new KeyNotFoundException(id);
        product.Price = price;
        await db.SaveChangesAsync();                                  // 1. database first
        await _cache.StringSetAsync("product:" + id,                  // 2. then the cache
            JsonSerializer.Serialize(product), Ttl);
        return product;
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />

    <!-- IConnectionMultiplexer from StackExchange.Redis -->
    <PackageReference Include="StackExchange.Redis" Version="2.8.16" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets",
    "Redis": "localhost:6379"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ['**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`.']
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: [`import Redis from 'ioredis';
import { Pool } from 'pg';

interface Product { id: string; name: string; price: number; }

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TTL_SECONDS = 600;

export async function updatePrice(id: string, price: number): Promise<Product> {
  // 1. Database first. RETURNING gives back the row that was written.
  const { rows } = await db.query(
    'UPDATE products SET price = $2 WHERE id = $1 RETURNING id, name, price', [id, price]);
  const product: Product | undefined = rows[0];
  if (product === undefined) throw new Error('product not found: ' + id);

  // 2. Then the cache, so the next read sees the new price.
  await redis.set('product:' + id, JSON.stringify(product), 'EX', TTL_SECONDS);
  return product;
}`, `// file: package.json
{
  "name": "product-write-through",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-write-through.js"
  },
  "dependencies": {
    "ioredis": "^5.4.1",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ['The `package.json` lists the dependencies. Run `npm install`, then `npm run build`.']
    }
  ],
  'write-behind': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: [`@Service
public class ViewCounterService {

    private final Map<String, LongAdder> pending = new ConcurrentHashMap<>();
    private final ProductStatsRepository repository;

    public ViewCounterService(ProductStatsRepository repository) {
        this.repository = repository;
    }

    // Write path: update memory and return at once.
    public void recordView(String productId) {
        pending.computeIfAbsent(productId, id -> new LongAdder()).increment();
    }

    // Flush path: every 5 seconds, write each batch to the database.
    // The application class needs @EnableScheduling.
    @Scheduled(fixedDelay = 5000)
    public void flush() {
        pending.forEach((id, counter) -> {
            long delta = counter.sumThenReset();
            if (delta == 0) return;
            try {
                repository.addViews(id, delta);
            } catch (RuntimeException ex) {
                counter.add(delta);   // put the batch back and retry on the next flush
            }
        });
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
# The 5-second flush interval is set in ViewCounterService, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-behind</artifactId>
    <version>1.0.0</version>
    <name>product-write-behind</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- ProductStatsRepository (JPA). @Scheduled comes with the core starter. -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: [`@Service
public class ViewCounterService {

    private final Map<String, LongAdder> pending = new ConcurrentHashMap<>();
    private final ProductStatsRepository repository;   // R2DBC

    public ViewCounterService(ProductStatsRepository repository) {
        this.repository = repository;
    }

    // Write path: update memory and return at once.
    public void recordView(String productId) {
        pending.computeIfAbsent(productId, id -> new LongAdder()).increment();
    }

    // Flush path: every 5 seconds, take each batch and write it without blocking.
    // The application class needs @EnableScheduling.
    @Scheduled(fixedDelay = 5000)
    public void flush() {
        Map<String, Long> batch = new HashMap<>();
        pending.forEach((id, counter) -> {
            long delta = counter.sumThenReset();
            if (delta > 0) batch.put(id, delta);
        });

        Flux.fromIterable(batch.entrySet())
                .flatMap(entry -> repository.addViews(entry.getKey(), entry.getValue())
                        .onErrorResume(ex -> {
                            // Put the batch back and retry on the next flush.
                            pending.computeIfAbsent(entry.getKey(), id -> new LongAdder()).add(entry.getValue());
                            return Mono.empty();
                        }))
                .subscribe();
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
# The 5-second flush interval is set in ViewCounterService, not here.`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>product-write-behind-reactive</artifactId>
    <version>1.0.0</version>
    <name>product-write-behind-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- ProductStatsRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: [`public sealed class ViewCounter(IServiceScopeFactory scopes) : BackgroundService
{
    private readonly ConcurrentDictionary<string, long> _pending = new();

    // Write path: update memory and return at once.
    public void RecordView(string productId) =>
        _pending.AddOrUpdate(productId, 1, (_, count) => count + 1);

    // Flush path: every 5 seconds, write each batch to the database.
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (await timer.WaitForNextTickAsync(stoppingToken))
            await FlushAsync();
    }

    private async Task FlushAsync()
    {
        foreach (string id in _pending.Keys.ToArray())
        {
            if (!_pending.TryRemove(id, out long delta)) continue;
            try
            {
                using var scope = scopes.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                await db.Database.ExecuteSqlInterpolatedAsync(
                    $"UPDATE product_stats SET views = views + {delta} WHERE product_id = {id}");
            }
            catch
            {
                // Put the batch back and retry on the next flush.
                _pending.AddOrUpdate(id, delta, (_, count) => count + delta);
            }
        }
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext. BackgroundService comes with the web SDK. -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ['**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`.']
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: [`import { Pool } from 'pg';

const db = new Pool({ connectionString: process.env.DATABASE_URL });
const pending = new Map<string, number>();

// Write path: update memory and return at once.
export function recordView(productId: string): void {
  pending.set(productId, (pending.get(productId) ?? 0) + 1);
}

// Flush path: every 5 seconds, write each batch to the database.
setInterval(() => { void flush(); }, 5000);

async function flush(): Promise<void> {
  // Take the batch out first, so views recorded during the flush go into the next one.
  const batch = [...pending];
  pending.clear();
  for (const [id, delta] of batch) {
    try {
      await db.query('UPDATE product_stats SET views = views + $2 WHERE product_id = $1', [id, delta]);
    } catch {
      pending.set(id, (pending.get(id) ?? 0) + delta);  // put the batch back for the next flush
    }
  }
}`, `// file: package.json
{
  "name": "product-write-behind",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/product-write-behind.js"
  },
  "dependencies": {
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ['The `package.json` lists the dependencies. Flush the pending batch on shutdown too, or the last few seconds are lost.']
    }
  ],
  'write-around': [
    {
      label: 'Spring Boot (Java)',
      language: 'java',
      code: [`@Service
public class OrderArchiveService {

    private final OrderRepository repository;

    public OrderArchiveService(OrderRepository repository) {
        this.repository = repository;
    }

    // Write-around: the write goes to the database only. The cache is not touched.
    public Order archive(Order order) {
        return repository.save(order);
    }

    // Reads fill the cache on demand, as in cache-aside.
    // The application class needs @EnableCaching.
    @Cacheable(value = "orders", key = "#id")
    public Order getOrder(String id) {
        return repository.findById(id).orElseThrow();
    }
}`, `// file: application.yml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  jpa:
    open-in-view: false
  cache:
    type: redis
    redis:
      time-to-live: 10m
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>order-archive</artifactId>
    <version>1.0.0</version>
    <name>order-archive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- REST endpoints -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>

        <!-- OrderRepository (JPA) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- @Cacheable on reads, backed by Redis -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-cache</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: 'Spring WebFlux (Java)',
      language: 'java',
      code: [`@Service
public class OrderArchiveService {

    private final OrderRepository repository;                   // R2DBC
    private final ReactiveRedisTemplate<String, Order> redis;

    public OrderArchiveService(OrderRepository repository, ReactiveRedisTemplate<String, Order> redis) {
        this.repository = repository;
        this.redis = redis;
    }

    // Write-around: the write goes to the database only. The cache is not touched.
    public Mono<Order> archive(Order order) {
        return repository.save(order);
    }

    // Reads fill the cache on demand, as in cache-aside.
    public Mono<Order> getOrder(String id) {
        String key = "order:" + id;
        return redis.opsForValue().get(key)
                .switchIfEmpty(repository.findById(id)
                        .flatMap(order -> redis.opsForValue()
                                .set(key, order, Duration.ofMinutes(10))
                                .thenReturn(order)));
    }
}`, `// file: application.yml
spring:
  r2dbc:
    url: r2dbc:postgresql://localhost:5432/shop
    username: shop
    # password comes from the environment or a secrets store
  data:
    redis:
      host: localhost
      port: 6379`, `// file: pom.xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.4.5</version>
        <relativePath/>
    </parent>

    <groupId>com.example</groupId>
    <artifactId>order-archive-reactive</artifactId>
    <version>1.0.0</version>
    <name>order-archive-reactive</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <!-- Non-blocking HTTP -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-webflux</artifactId>
        </dependency>

        <!-- OrderRepository (R2DBC) -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-r2dbc</artifactId>
        </dependency>
        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>r2dbc-postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>

        <!-- ReactiveRedisTemplate for the cache read -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-redis-reactive</artifactId>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>io.projectreactor</groupId>
            <artifactId>reactor-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`]
    },
    {
      label: '.NET (C#)',
      language: 'csharp',
      code: [`public sealed class OrderArchiveService(AppDbContext db, IConnectionMultiplexer redis)
{
    private static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    private readonly IDatabase _cache = redis.GetDatabase();

    // Write-around: the write goes to the database only. The cache is not touched.
    public async Task<Order> ArchiveAsync(Order order)
    {
        db.Orders.Add(order);
        await db.SaveChangesAsync();
        return order;
    }

    // Reads fill the cache on demand, as in cache-aside.
    public async Task<Order?> GetOrderAsync(string id)
    {
        string key = "order:" + id;
        RedisValue cached = await _cache.StringGetAsync(key);
        if (cached.HasValue)
            return JsonSerializer.Deserialize<Order>(cached.ToString());

        Order? order = await db.Orders.FindAsync(id);
        if (order is not null)
            await _cache.StringSetAsync(key, JsonSerializer.Serialize(order), Ttl);
        return order;
    }
}`, `// file: ProductCatalog.csproj
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- EF Core with PostgreSQL, for AppDbContext -->
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.11" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.11" />

    <!-- IConnectionMultiplexer from StackExchange.Redis -->
    <PackageReference Include="StackExchange.Redis" Version="2.8.16" />
  </ItemGroup>

</Project>`, `// file: appsettings.json
{
  "ConnectionStrings": {
    "Postgres": "Host=localhost;Port=5432;Database=shop;Username=shop;Password=set-in-user-secrets",
    "Redis": "localhost:6379"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}`],
      notes: ['**Secrets:** keep the database password in user-secrets or environment variables, not in `appsettings.json`.']
    },
    {
      label: 'Node.js (TypeScript)',
      language: 'typescript',
      code: [`import Redis from 'ioredis';
import { Pool } from 'pg';

interface Order { id: string; customerId: string; total: number; }

const redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const TTL_SECONDS = 600;

// Write-around: the write goes to the database only. The cache is not touched.
export async function archiveOrder(order: Order): Promise<void> {
  await db.query('INSERT INTO orders (id, customer_id, total) VALUES ($1, $2, $3)',
    [order.id, order.customerId, order.total]);
}

// Reads fill the cache on demand, as in cache-aside.
export async function getOrder(id: string): Promise<Order | null> {
  const key = 'order:' + id;
  const cached = await redis.get(key);
  if (cached !== null) return JSON.parse(cached) as Order;

  const { rows } = await db.query(
    'SELECT id, customer_id AS "customerId", total FROM orders WHERE id = $1', [id]);
  const order: Order | null = rows[0] ?? null;
  if (order !== null) await redis.set(key, JSON.stringify(order), 'EX', TTL_SECONDS);
  return order;
}`, `// file: package.json
{
  "name": "order-archive",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "build": "tsc",
    "start": "node --env-file=.env dist/order-archive.js"
  },
  "dependencies": {
    "ioredis": "^5.4.1",
    "pg": "^8.13.1"
  },
  "devDependencies": {
    "@types/node": "^22.10.2",
    "@types/pg": "^8.11.10",
    "typescript": "^5.7.2"
  }
}`],
      notes: ['The `package.json` lists the dependencies. Run `npm install`, then `npm run build`.']
    }
  ]
};
