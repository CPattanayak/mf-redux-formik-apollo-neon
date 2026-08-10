# N+1 queries and the DataLoader fix

## The problem, concretely

`Customer.orders` (see `worker/src/schema.js`) is a **nested field
resolver** — it resolves once per `Customer` object GraphQL is currently
building. A naive implementation:

```js
// DON'T do this
Customer: {
  orders: async (customer, _args, { sql }) =>
    (await sql`SELECT * FROM orders WHERE customer_id = ${customer.id}`).map(mapOrder),
}
```

looks correct and returns correct data — but for this query:

```graphql
{ customers { id name orders { item } } }
```

GraphQL resolves `Query.customers` once (1 query), then calls
`Customer.orders` **once per customer in the result** — 1 query for 10
customers becomes 1 + 10 = 11 queries. 100 customers becomes 101 queries.
This is the classic **N+1 problem**, and it's easy to introduce by
accident because each individual resolver, read in isolation, looks
completely fine.

## The fix: `worker/src/loaders.js`

```js
const ordersByCustomerId = new DataLoader(async (customerIds) => {
  const rows = await sql`
    SELECT * FROM orders WHERE customer_id = ANY(${customerIds})
  `;
  // group + reorder to match customerIds, see loaders.js for the full code
});
```

`DataLoader` batches every `.load(id)` call made during the **same tick**
of the event loop into one call to this batch function. Since GraphQL
resolves all of a list's field resolvers essentially synchronously
(before awaiting), every `Customer.orders` call for the whole list gets
collected and dispatched as a single `ordersByCustomerId` batch call —
which runs exactly **one** SQL query (`= ANY(...)`) regardless of how
many customers were in the list.

Result: the same query above now runs **2 queries total** (1 for
customers, 1 batched query for all their orders), independent of N.

## Why the loader is created per-request, not as a module-level singleton

```js
// worker/src/index.js
context: async ({ env }) => {
  const sql = getSql(env);
  return { sql, loaders: createLoaders(sql) };
},
```

Two reasons converge here, both already established elsewhere in this
project:

1. **DataLoader's cache would leak across requests.** A DataLoader
   instance caches every key it's ever loaded, for its own lifetime —
   that's a *feature* within one request/render (avoids loading the same
   customer's orders twice even if two different fields ask for it), but
   a *bug* if the same instance persisted across different users'
   requests (stale data, or one user's query results leaking into
   another user's response).
2. **Cloudflare Workers have no long-lived process to safely own a
   singleton anyway** — same reasoning as `db.js`'s `getSql(env)` being
   called fresh per request rather than held as a module-level `pg.Pool`.
   A DataLoader instance is cheap (just a `Map` and a microtask queue),
   so creating one per request costs nothing measurable.

## Seeing it work

1. Add a few more customers via the form (customer-mf) and a few orders
   each (order-mf).
2. Open the shell app, scroll to "All customers + nested orders" — this
   panel runs exactly the N+1-shaped query described above.
3. Run `wrangler tail` against the deployed Worker (or watch `wrangler
   dev`'s local output) while reloading that panel — you'll see 2 log
   lines for the request's lifecycle, not one-per-customer, confirming
   the batching. (Wrangler's default logs don't show individual SQL
   queries — if you want to see the literal query count, temporarily add
   a `console.log` inside `loaders.js`'s batch function and inside
   `Query.customers`.)

## Where else this pattern would apply if you extend this project

Any other nested list-of-parents → list-of-children shape is a candidate:
e.g. if you added `Order.customer` (reverse direction) or a
`Customer.recentActivity` field, both would benefit from their own
DataLoader following the same template as `ordersByCustomerId`.
