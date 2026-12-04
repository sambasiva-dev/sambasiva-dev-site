---
title: "REST API Design Principles: A Practical Guide for Beginners and Experienced Developers"
description: "A practical guide to REST API design: resource-based URIs, HTTP methods, idempotency with examples, status codes, consistent JSON, error handling, pagination, filtering, sorting, and safe versioning."
pubDate: 2024-12-04
tags: ["REST", "API Design", "HTTP", "Web Services", "Architecture"]
category: ["Architecture", "API"]
draft: false
featured: false
readingTime: "15 min read"
---

## Overview

An **API** (Application Programming Interface) is how one program talks to another. When your mobile app loads a list of orders, it usually sends an HTTP request to a server and gets back data, often in JSON. A **REST API** is an API designed around the principles of REST, which stands for Representational State Transfer.

REST is an architectural style, not a strict standard. Nothing enforces it, so every team makes its own choices. That's why two APIs that look similar can feel completely different to use. Some endpoints are predictable and some are confusing. Some failures are clear and others are a mystery.

This article covers the principles that make an API easy to use, safe to retry, and possible to change later. Each section explains the idea, shows an example, and gives you a rule you can follow.

### Quick glossary

- **Resource:** a thing your API manages, such as a customer, an order, or an invoice.
- **Endpoint:** a URL plus an HTTP method, such as `GET /orders/42`.
- **Request:** what the client sends. It includes a method, a URL, headers, and sometimes a body.
- **Response:** what the server returns. It includes a status code, headers, and sometimes a body.
- **Client:** the program calling the API, such as a web browser, a mobile app, or another service.
- **Idempotent:** an operation that gives the same result no matter how many times you run it.

## 1. Model resources, not actions

REST is built around resources. Your endpoints should name the things, and HTTP methods should describe what you do to them.

Compare these two designs:

```http
# Action-oriented (often called RPC style)
POST /createOrder
POST /cancelOrder?id=42
GET  /getOrderDetails?id=42

# Resource-oriented (REST style)
POST /orders                  # create an order
GET  /orders/42               # read order 42
POST /orders/42/cancellation  # cancel order 42
```

The second version is easier to learn. Once a client knows `/orders/42` exists, it can reasonably guess that `/orders/42/items` exists too.

**Rule of thumb:** put nouns in the URL and verbs in the HTTP method.

Some actions don't fit neatly into create, read, update, or delete. Cancelling an order is one example. Model it as a sub-resource, such as `/orders/42/cancellation`, instead of inventing a verb-based endpoint.

Keep nesting shallow. `/customers/7/orders` is readable. Going deeper, such as `/customers/7/orders/42/items/3/discounts`, is hard to read and hard to change. Once a resource has its own identity, give it a top-level path such as `/discounts/3`.

## 2. Use HTTP methods for what they mean

The HTTP specification defines what each method is for. Clients, proxies, caches, and retry libraries all rely on those definitions, so follow them.

| Method | Purpose | Example |
|--------|---------|---------|
| `GET` | Read a resource. Must not change anything. | `GET /orders/42` |
| `POST` | Create a resource, or trigger a process. | `POST /orders` |
| `PUT` | Replace a resource at a known URL. | `PUT /orders/42` |
| `PATCH` | Change only some fields of a resource. | `PATCH /orders/42` |
| `DELETE` | Remove a resource. | `DELETE /orders/42` |

Two terms come up often, and they matter for the next section:

- **Safe:** the request doesn't change server state. `GET` is safe.
- **Idempotent:** sending the same request several times has the same effect as sending it once. `GET`, `PUT`, and `DELETE` are idempotent. `POST` is not.

Never use `GET` to change data. Browsers, caches, and crawlers assume `GET` is harmless. If a `GET` deletes something, a crawler can wipe your data.

## 3. Idempotency: making retries safe

This is one of the most important ideas in API design, and it's often misunderstood, so let's go through it slowly.

### The problem

Networks fail. A client sends a request, and the server processes it, but the response never arrives. The client doesn't know whether the action happened. Most clients will retry. If the action isn't idempotent, the retry causes a second effect.

Imagine a payment:

1. The app sends `POST /payments` to charge a customer 500.
2. The server charges the card and creates payment `pay_1`.
3. The response is lost on the way back.
4. The app times out and sends the same request again.
5. Without protection, the customer is charged twice.

Idempotency prevents this. A retried request should produce the same result as the first one, not a second charge.

### Idempotent and non-idempotent methods

| Method | Idempotent? | Why |
|--------|------------|-----|
| `GET` | Yes | Reading twice returns the same data. |
| `PUT` | Yes | Setting a resource to the same state twice leaves it in the same state. |
| `DELETE` | Yes | Deleting something that is already gone leaves the same result. Return `404` or `204` consistently. |
| `PATCH` | Depends | `PATCH { "count": count + 1 }` is not idempotent. `PATCH { "status": "SHIPPED" }` is. |
| `POST` | No | Each call usually creates something new. |

### How to use `PUT` for idempotent updates

`PUT` sends the full state of the resource. Sending it twice has no extra effect.

```http
PUT /orders/42
Content-Type: application/json

{
  "status": "SHIPPED",
  "shippingAddress": "221B Baker Street"
}
```

Run this once or five times, and order 42 ends up shipped at the same address. Make sure the body describes the final state, not an instruction like "add 1 to the count".

### How to use `Idempotency-Key` for `POST`

`POST` can't be idempotent by definition, because it creates something each time. For operations that must not run twice, such as payments, orders, or sending emails, use an **idempotency key**.

The client creates a unique value, usually a UUID, and sends it in a header:

```http
POST /payments
Idempotency-Key: 8f3c2a1e-6b7d-4c9a-9e21-5d4f0b7a1c3e
Content-Type: application/json

{
  "amount": 500,
  "currency": "USD",
  "customerId": "7"
}
```

The server responds:

```http
HTTP/1.1 201 Created
Location: /payments/pay_1
Content-Type: application/json

{ "id": "pay_1", "amount": 500, "currency": "USD", "status": "SUCCEEDED" }
```

If the response is lost, the client sends the same request with the same key:

```http
POST /payments
Idempotency-Key: 8f3c2a1e-6b7d-4c9a-9e21-5d4f0b7a1c3e
```

The server recognizes the key and returns the stored result from the first call. It does not charge the card again.

### How the server implements it

You don't need to build this for every endpoint, but it helps to know how it works. A common approach:

1. When a request arrives with a key, check whether the key already exists.
2. If it's new, store the key with a status of "in progress", then process the request.
3. When processing finishes, store the response along with the key.
4. If the same key arrives again, return the stored response. Don't process it again.
5. If the same key arrives with a different request body, reject it with an error. The client is reusing a key by mistake.
6. If a duplicate arrives while the first request is still running, return `409 Conflict` so the client knows to wait and retry.
7. Delete keys after a fixed time, such as 24 hours.

### Rules for clients

- Generate a new key for each new operation, and reuse the same key only when retrying that same operation.
- Keep the request body the same when retrying.
- Retry only on network errors, timeouts, and `5xx` responses. Don't retry a `400` or `422` without changing the request.
- Use exponential backoff between retries, such as 1 second, then 2, then 4.

Idempotency handles retries of the same request. It doesn't stop two different users from overwriting each other's changes. For that, see section 4.

## 4. Handle concurrent updates with `ETag` and `If-Match`

When two users edit the same resource at the same time, you need a way to detect conflicts. This is called **optimistic concurrency**: assume conflicts are rare, and check for them at the moment of writing. HTTP does this with **conditional requests**, which let the client say "apply this change only if the resource is still the version I last saw."

The server sends an `ETag` (entity tag) with a resource. The ETag is a version fingerprint, often a version number or a hash of the content:

```http
GET /orders/42

HTTP/1.1 200 OK
ETag: "v7"
Content-Type: application/json

{ "id": "42", "status": "PENDING" }
```

The client sends that value back in `If-Match` when it updates the resource:

```http
PUT /orders/42
If-Match: "v7"
Content-Type: application/json

{ "id": "42", "status": "SHIPPED" }
```

- If the current version is still `"v7"`, the server applies the change and returns a new ETag, such as `"v8"`.
- If someone else already changed the order, the current version is no longer `"v7"`. The server refuses the change:

```http
HTTP/1.1 412 Precondition Failed
```

**Why this matters:** without it, two people can edit the same order at the same time, and the second save silently overwrites the first. This is called a **lost update**. With `If-Match`, the second save fails and the client can reload the latest version before trying again.

This is mainly a concurrency control, not a retry tool, but it helps with retries too. If the first `PUT` succeeded and the response was lost, the retry sends the old ETag. The version has changed, so the server returns `412` instead of applying the same change again. The client then needs to re-read the resource and check what happened.

Use the same header to protect against accidental deletes:

```http
DELETE /orders/42
If-Match: "v8"
```

You can also use `If-None-Match: *` to create a resource only if it doesn't exist yet:

```http
PUT /customers/7
If-None-Match: *
Content-Type: application/json

{ "name": "Asha" }
```

If a customer with ID 7 already exists, the server returns `412 Precondition Failed` instead of overwriting it.

**How the client uses it:**

1. `GET` the resource and keep the `ETag` from the response.
2. Send the change with `If-Match` set to that ETag.
3. If you get `412`, `GET` the latest version, apply your change again, and check whether it's still needed.
4. Don't copy the ETag from an old response. Always use the one from the most recent read.

**How the server uses it:** store a version number on each row and generate the ETag from it. On each write, compare the `If-Match` value with the stored version. Do the comparison and the update in one atomic database statement, such as `UPDATE orders SET ... WHERE id = 42 AND version = 7`. Otherwise two requests can pass the check at the same time.

If you want the server to insist on this header, it can return `428 Precondition Required` when a write arrives without `If-Match`.

## 5. Use status codes honestly

The status code is part of the API contract. A client should be able to decide its next step from the status alone.

The most useful codes:

- **`200 OK`:** the request succeeded and the response has a body.
- **`201 Created`:** a new resource was created. Include a `Location` header that points to it.
- **`204 No Content`:** the request succeeded and there's no body, such as after a `DELETE`.
- **`400 Bad Request`:** the request is malformed, for example invalid JSON.
- **`401 Unauthorized`:** the caller isn't authenticated. Send a valid token or log in.
- **`403 Forbidden`:** the caller is authenticated but not allowed to do this.
- **`404 Not Found`:** the resource doesn't exist.
- **`409 Conflict`:** the request conflicts with the current state, such as a duplicate or an outdated version.
- **`422 Unprocessable Content`:** the JSON is valid, but the values fail validation, such as a negative quantity. Some teams use `400` for this instead. Pick one and document it.
- **`429 Too Many Requests`:** the client hit a rate limit. Send a `Retry-After` header.
- **`500 Internal Server Error`:** something broke on the server. The client can usually retry later.

**Common mistake:** returning `200 OK` with `{"success": false}` in the body. Monitoring tools, caches, retry logic, and client libraries check the status code first. If the status says success, they treat the request as successful.

## 6. Keep requests stateless

Each request should include everything the server needs to handle it: the authentication token, the parameters, and any other context. The server shouldn't rely on memory of earlier requests.

Stateless design lets you run several copies of your service behind a load balancer. Any copy can handle any request, so you can add or remove copies as traffic changes.

Stateless doesn't mean your system has no data. Data still lives in a database. It means the conversation between the client and server doesn't depend on session memory stored on one particular server. Tokens such as OAuth 2.0 access tokens or JWTs carry the identity on every request.

## 7. Keep naming and JSON consistent

Consistency matters more than any single rule. Once a client learns one endpoint, it should be able to predict the others.

- **Use plural nouns for collections:** `/orders`, `/customers`. Not `/order`.
- **Use one casing style.** A common choice is lowercase with hyphens in URLs (`/order-items`) and `camelCase` in JSON fields. Pick one and stick with it.
- **Use the same field name for the same meaning.** If orders have `createdAt`, customers should have `createdAt`, not `created_on`.
- **Use ISO 8601 timestamps in UTC,** such as `2026-12-04T09:30:00Z`.
- **Include units or currency.** Return `"amount": 129.50, "currency": "USD"`, not just `129.50`.
- **Use a fixed set of values for status fields.** `"status": "SHIPPED"` should always be one of a documented list.

```json
{
  "id": "42",
  "status": "SHIPPED",
  "customerId": "7",
  "totalAmount": { "value": 129.50, "currency": "USD" },
  "createdAt": "2026-12-01T10:15:00Z"
}
```

Use the same envelope for every list response. If one list returns `{ "items": [...] }`, every list should do the same.

## 8. Return errors in a standard format

When a request fails, the client needs three things: the status code, a machine-readable error type, and a message a developer can read. Don't invent a different error format for each endpoint.

The standard to follow is **RFC 9457, "Problem Details for HTTP APIs"**, which replaced RFC 7807. It uses the media type `application/problem+json`:

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://api.example.com/problems/validation-error",
  "title": "Validation failed",
  "status": 422,
  "detail": "One or more fields are invalid.",
  "instance": "/orders",
  "errors": [
    { "field": "quantity", "message": "Must be greater than 0" },
    { "field": "currency", "message": "Unsupported currency code 'XYZ'" }
  ]
}
```

- `type` identifies the kind of problem.
- `title` is a short summary.
- `status` repeats the HTTP status code.
- `detail` explains this specific failure.
- `instance` identifies the request, or the resource involved.

Don't leak internals. Stack traces, SQL queries, and server hostnames belong in your logs, not in the response. Include a request or trace ID in the response so support can find the matching log entry.

## 9. Design collections for growth

A list endpoint that returns everything works in development and fails in production. A table with 100 rows loads instantly. A table with 10 million rows can crash your server or time out the client.

Every collection endpoint should support three things from the start:

1. **Pagination:** return a page at a time.
2. **Filtering:** return only the items the client asks for.
3. **Sorting:** return items in a predictable order.

Here's a full request that uses all three:

```http
GET /orders?status=SHIPPED&sort=-createdAt&limit=20
```

This asks for shipped orders, newest first, with 20 items per page. We'll go through each part below.

### 9.1 Pagination

Pagination splits a long list into pages. The client asks for one page, then asks for the next.

Two common approaches:

**Offset pagination** uses a page number or an offset:

```http
GET /orders?page=3&size=20
GET /orders?offset=40&limit=20
```

It's simple to understand and works well for admin screens with page numbers. Its weaknesses:

- Large offsets are slow, because the database must count past all the skipped rows.
- If someone inserts a new order while the client is paging, the client may see the same order twice or miss one.

**Cursor pagination** uses a pointer to the last item the client received:

```http
GET /orders?limit=20
```

```json
{
  "items": [
    { "id": "42", "createdAt": "2026-12-01T10:15:00Z" },
    { "id": "41", "createdAt": "2026-12-01T09:50:00Z" }
  ],
  "nextCursor": "eyJpZCI6NDEsImNyZWF0ZWRBdCI6IjIwMjYtMTItMDFUMDk6NTA6MDBaIn0"
}
```

The client sends the cursor to get the next page:

```http
GET /orders?limit=20&cursor=eyJpZCI6NDEsImNyZWF0ZWRBdCI6IjIwMjYtMTItMDFUMDk6NTA6MDBaIn0
```

The cursor is usually an encoded form of the last item's sort key. Clients should treat it as an opaque string and not try to parse it.

Cursor pagination is faster on large tables and handles new inserts better. It's usually the better default for APIs that serve feeds, logs, or large datasets. Its downside is that clients can't jump straight to page 50.

**Rules for pagination:**

- Always set a default page size, such as 20.
- Enforce a maximum page size, such as 100. If the client asks for 10,000, return 100.
- Tell the client how to get the next page, either with `nextCursor` or with a `next` link.
- Return a clear empty result, `"items": []`, instead of an error when no rows match.

### 9.2 Filtering

Filtering lets the client narrow the results. Use query parameters for filters:

```http
GET /orders?status=SHIPPED
GET /orders?status=SHIPPED&customerId=7
GET /orders?createdAfter=2026-11-01T00:00:00Z&createdBefore=2026-12-01T00:00:00Z
```

Guidelines:

- **Use clear names that match the fields.** `status=SHIPPED` is clearer than `s=1`.
- **Combine filters with AND.** `status=SHIPPED&customerId=7` returns shipped orders for customer 7.
- **Support ranges with explicit names.** `createdAfter` and `createdBefore` are clearer than `date=...` with unclear behavior.
- **Allow only known filters.** If a client sends `?colour=red` and `colour` isn't a valid filter, return `400 Bad Request` with a clear message. Silently ignoring it hides bugs.
- **Validate values.** An unknown status like `status=DANCING` should return a clear error, not an empty list that makes the client think there's no data.

Some APIs allow multiple values for one filter, such as `status=SHIPPED,DELIVERED`. Choose this carefully and document it. Once you allow it, every filter needs to handle lists.

### 9.3 Sorting

Sorting controls the order of the results. A common convention is the `sort` parameter, where a leading `-` means descending order:

```http
GET /orders?sort=createdAt        # oldest first
GET /orders?sort=-createdAt       # newest first
GET /orders?sort=status,-createdAt  # status first, then newest within each status
```

Guidelines:

- **Set a default sort order** so results are predictable, such as `-createdAt`.
- **Allow only indexed or approved fields.** Sorting on an unindexed column in a large table can be slow. Maintain a list of sortable fields and reject others.
- **Add a unique tiebreaker.** If many orders share the same `createdAt`, the order of those rows can change between requests. Adding `id` as a final sort key makes the order stable. This matters for cursor pagination too.

### 9.4 Putting pagination, filtering, and sorting together

Here's a complete example that a client might send, and a response with the expected shape:

```http
GET /orders?status=SHIPPED&customerId=7&sort=-createdAt&limit=2
```

```json
{
  "items": [
    { "id": "42", "status": "SHIPPED", "customerId": "7", "createdAt": "2026-12-01T10:15:00Z" },
    { "id": "38", "status": "SHIPPED", "customerId": "7", "createdAt": "2026-11-28T16:02:00Z" }
  ],
  "nextCursor": "eyJpZCI6MzgsImNyZWF0ZWRBdCI6IjIwMjYtMTEtMjhUMTY6MDI6MDBaIn0"
}
```

The client then requests the next page with the same filters and sort, plus the cursor:

```http
GET /orders?status=SHIPPED&customerId=7&sort=-createdAt&limit=2&cursor=eyJpZCI6MzgsImNyZWF0ZWRBdCI6IjIwMjYtMTEtMjhUMTY6MDI6MDBaIn0
```

Keep the filters and sort the same between pages. Changing them mid-way gives confusing results. Many APIs include the filter and sort inside the cursor so the server enforces this.

## 10. Version the API and evolve it safely

Your API will change. The goal is to change it without breaking the clients that depend on it.

**Prefer additive changes.** Adding an optional field or a new endpoint usually doesn't break existing clients. Renaming a field, removing one, or changing its type usually does.

**Write clients that ignore unknown fields.** This lets you add fields later without breaking them.

**When you must break compatibility, version the API.** Common options:

- **Version in the path,** such as `/v2/orders`. Simple, visible, and the most common choice.
- **Version in a header or media type,** such as `Accept: application/vnd.example.v2+json`. Keeps URLs stable, but is harder for beginners to find and test.

Whichever you choose, publish a deprecation policy. Announce the change early, send a `Deprecation` or `Sunset` header where possible, and give clients a realistic migration window. Old versions cost money to maintain, so plan when you'll retire them.

### A note on links (HATEOAS)

Hypermedia means responses include links to related actions and resources, so clients can follow links instead of building URLs themselves:

```json
{
  "id": "42",
  "status": "SHIPPED",
  "_links": {
    "self": { "href": "/orders/42" },
    "items": { "href": "/orders/42/items" },
    "cancel": { "href": "/orders/42/cancellation" }
  }
}
```

Full hypermedia clients are uncommon, but links are a cheap way to make an API easier to explore.

## Common mistakes to avoid

- Verbs in URLs, such as `/getOrders` or `/deleteCustomer`.
- Using `GET` to change data.
- Returning `200 OK` for errors.
- Returning different error formats from different endpoints.
- Returning every row in a list with no pagination.
- Retrying a `POST` payment without an idempotency key.
- Updating a resource without checking its version, which lets one save silently overwrite another (use `ETag` and `If-Match`).
- Renaming a field in a live API without a new version.

## A checklist for your next API

Before you release an endpoint, check these questions:

1. Does the URL name a resource, and does the HTTP method describe the action?
2. Is it clear which methods are idempotent, and is `POST` protected with an idempotency key where duplicates would cause harm?
3. Do the status codes match what happened?
4. Does the request include everything needed, with no hidden server session?
5. Do field names, casing, and timestamps match the rest of the API?
6. Do errors use one consistent format?
7. Does every list support pagination, a maximum page size, filtering, and a stable sort order?
8. Can you change this later without breaking clients?

You don't need to get everything perfect on the first release. Start with the rules that prevent the most pain: resource-based URLs, correct methods, honest status codes, idempotent retries, and paginated lists. Then write your conventions down, review them in code reviews, and use an OpenAPI specification with a linter such as Spectral to catch mistakes before they ship.

Security deserves its own article. Authentication, authorization, input validation, and rate limiting matter just as much as the design choices here.
