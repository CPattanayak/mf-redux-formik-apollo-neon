// worker/src/resolvers.js
//
// Every resolver gets `sql` from context — a fresh, request-scoped Neon
// HTTP client (see db.js and index.js). Each query below is one
// stateless HTTPS request; there is no connection object anywhere in
// this file to leak.

function mapCustomer(row) {
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    createdAt: row.created_at,
  };
}

function mapOrder(row) {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    item: row.item,
    quantity: row.quantity,
    createdAt: row.created_at,
  };
}

export const resolvers = {
  Customer: {
    // THIS is the N+1 fix in action. Naive version would be:
    //   orders: async (customer, _a, { sql }) =>
    //     (await sql`SELECT * FROM orders WHERE customer_id = ${customer.id}`).map(mapOrder)
    // — correct, but runs once per customer in the list. Using the
    // loader instead means GraphQL's resolution of N customers'
    // .orders fields collapses into ONE `ordersByCustomerId` batch call,
    // which loaders.js turns into ONE SQL query total, regardless of N.
    orders: async (customer, _args, { loaders }) => {
      return loaders.ordersByCustomerId.load(customer.id);
    },
  },
  Query: {
    customers: async (_p, _a, { sql }) => {
      const rows = await sql`SELECT * FROM customers ORDER BY created_at DESC`;
      return rows.map(mapCustomer);
    },
    customer: async (_p, { id }, { sql }) => {
      const rows = await sql`SELECT * FROM customers WHERE id = ${id}`;
      return rows[0] ? mapCustomer(rows[0]) : null;
    },
    ordersForCustomer: async (_p, { customerId }, { loaders }) => {
      // Routed through the same loader as Customer.orders — if a single
      // request touches this customer's orders via both this query AND
      // a nested "customers { orders }" selection, DataLoader's
      // per-request cache means the second .load() call reuses the
      // first's result instead of issuing a second query.
      return loaders.ordersByCustomerId.load(customerId);
    },
  },
  Mutation: {
    createCustomer: async (_p, { name, email, phone }, { sql }) => {
      const rows = await sql`
        INSERT INTO customers (name, email, phone)
        VALUES (${name}, ${email}, ${phone})
        RETURNING *
      `;
      return mapCustomer(rows[0]);
    },
    updateCustomer: async (_p, { id, name, email, phone }, { sql }) => {
      const rows = await sql`
        UPDATE customers
        SET name = COALESCE(${name}, name),
            email = COALESCE(${email}, email),
            phone = COALESCE(${phone}, phone)
        WHERE id = ${id}
        RETURNING *
      `;
      if (!rows[0]) throw new Error(`Customer ${id} not found`);
      return mapCustomer(rows[0]);
    },
    createOrder: async (_p, { customerId, item, quantity }, { sql }) => {
      const rows = await sql`
        INSERT INTO orders (customer_id, item, quantity)
        VALUES (${customerId}, ${item}, ${quantity})
        RETURNING *
      `;
      return mapOrder(rows[0]);
    },
  },
};
