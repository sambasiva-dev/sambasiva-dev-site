---
title: "Designing Multi-Tenant Services with Spring Boot"
description: "A practical starting point for tenant identification, isolation, and service design."
pubDate: 2026-10-20
tags: ["Java", "Spring Boot", "Architecture"]
category: "Architecture"
draft: false
featured: true
readingTime: "8 min read"
---

<figure class="post-figure post-figure-hero">
  <img src="/blog/multi-tenant-spring-boot/cover.svg" alt="Cover illustration comparing three tenant isolation models: a shared schema with a tenant key, one database with a schema per tenant, and a separate database per tenant." width="1200" height="630" />
  <figcaption>Three common ways to separate tenant data, each trading isolation for operational cost.</figcaption>
</figure>

Multi-tenancy lets one application serve multiple customers while enforcing clear boundaries between their data and operations. The right design depends on isolation requirements, regulatory constraints, cost, and operational complexity.

## Start with the isolation model

Common approaches include a shared schema with a tenant key, separate schemas, or a separate database per tenant. Each has different operational and security trade-offs.

| Model | Benefits | Trade-offs |
| --- | --- | --- |
| Shared schema | Lower operational overhead | Strong tenant filtering is essential |
| Schema per tenant | More logical separation | Migrations and connection management become harder |
| Database per tenant | Stronger isolation options | Higher provisioning and maintenance costs |

<figure class="post-figure">
  <img src="/blog/multi-tenant-spring-boot/isolation-models.svg" alt="Three columns. Shared schema: one table holds all tenants, separated by a tenant key. Schema per tenant: one database with a schema for each tenant. Database per tenant: a separate database for each tenant." width="960" height="480" loading="lazy" />
  <figcaption>Each step up adds separation, and with it more operational work.</figcaption>
</figure>

## High-level architecture

```mermaid
flowchart TD
    Client[Client] --> Gateway[API Gateway]
    Gateway --> Auth[Authentication and tenant resolution]
    Auth --> Service[Spring Boot service]
    Service --> Policy[Tenant access policy]
    Policy --> DB[(Tenant-aware data store)]
```

Tenant identity must be derived from a trusted authentication and authorization context. A client-provided header by itself is not proof that the caller may access that tenant.

<figure class="post-figure">
  <img src="/blog/multi-tenant-spring-boot/trusted-tenant.svg" alt="Two flows. Unsafe: a client-sent tenant ID is used as given, so the service may expose other tenants' data. Safer: the caller is authenticated and authorized for the selected tenant, and the tenant context then scopes data access." width="960" height="480" loading="lazy" />
  <figcaption>Verify the caller before the tenant ID is trusted.</figcaption>
</figure>

## Represent tenant context explicitly

```java
public record TenantContext(String tenantId) {
    public TenantContext {
        if (tenantId == null || tenantId.isBlank()) {
            throw new IllegalArgumentException("tenantId is required");
        }
    }
}
```

This small value object makes tenant context visible in method signatures and tests. In a real application, tenant resolution and authorization should be handled in a well-defined request boundary.

## Implementation checklist

- Authenticate the caller before resolving tenant access.
- Validate that the caller is authorized for the selected tenant.
- Apply tenant filtering consistently to reads, writes, caches, and background jobs.
- Include tenant context in logs and traces without exposing sensitive data.
- Test cross-tenant access attempts explicitly.
- Plan schema changes, migrations, backups, and tenant offboarding.

## Key takeaway

Tenant isolation is a system-wide property, not just a database query condition. Design and test it across every path where tenant-scoped data can flow.
