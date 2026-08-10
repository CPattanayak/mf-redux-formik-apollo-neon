// worker/src/loaders.js
//
// Fixes the N+1 problem for Customer.orders (see schema.js's comment on
// that field). Without this, a query like:
//
//   { customers { id orders { item } } }
//
// would run 1 query for the customer list, then N more queries (one per
// customer) inside Customer.orders' resolver — classic N+1.
//
// DataLoader collapses all the individual `.load(customerId)` calls
// GraphQL makes while resolving each customer in the SAME tick of the
// event loop into ONE batch function call, which we implement as ONE
// SQL query using `= ANY(...)` instead of N separate queries.
//
// IMPORTANT: create a FRESH DataLoader per request (see index.js's
// context function), never a module-level singleton. Two unrelated
// reasons converge on the same answer here:
//   1. DataLoader's per-instance cache would otherwise leak stale data
//      across different requests/users in a long-lived process.
//   2. In a Cloudflare Worker specifically, there's no guaranteed
//      long-lived process to safely own a singleton at all — same
//      "fresh per request, nothing held open" principle as db.js's
//      getSql(). A DataLoader instance is cheap (a Map + a queue), so
//      creating one per request costs nothing.
import DataLoader from "dataloader";

function mapOrder(row) {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    item: row.item,
    quantity: row.quantity,
    createdAt: row.created_at,
  };
}

export function createLoaders(sql) {
  const ordersByCustomerId = new DataLoader(async (customerIds) => {
    // ONE query for every customer requested in this batch, instead of
    // one query per customer. customerIds is an array like ["1","2","3"].
    const rows = await sql`
      SELECT * FROM orders
      WHERE customer_id = ANY(${customerIds})
      ORDER BY created_at DESC
    `;

    // DataLoader requires the returned array to be the SAME LENGTH and
    // ORDER as the input keys — group rows by customer_id, then map
    // each input key to its group (or [] if that customer has no orders).
    const grouped = new Map();
    for (const row of rows) {
      const key = String(row.customer_id);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(mapOrder(row));
    }
    return customerIds.map((id) => grouped.get(String(id)) || []);
  });

  return { ordersByCustomerId };
}
