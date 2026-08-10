// worker/src/schema.js
export const typeDefs = /* GraphQL */ `
  type Customer {
    id: ID!
    name: String!
    email: String!
    phone: String!
    createdAt: String!
    # NOTE: this is the field that creates an N+1 risk. Querying
    # "customers { id orders { item } }" resolves Customer.orders once
    # PER customer in the list — without batching, that's 1 query for
    # the customer list + N queries (one per customer) for orders.
    # See worker/src/loaders.js for the DataLoader fix.
    orders: [Order!]!
  }

  type Order {
    id: ID!
    customerId: ID!
    item: String!
    quantity: Int!
    createdAt: String!
  }

  type Query {
    customers: [Customer!]!
    customer(id: ID!): Customer
    ordersForCustomer(customerId: ID!): [Order!]!
  }

  type Mutation {
    createCustomer(name: String!, email: String!, phone: String!): Customer!
    updateCustomer(id: ID!, name: String, email: String, phone: String): Customer!
    createOrder(customerId: ID!, item: String!, quantity: Int!): Order!
  }
`;
