// shell/src/App.jsx
import { Suspense, lazy } from "react";
import { Provider, useSelector } from "react-redux";
import { ApolloProvider, useQuery, gql } from "@apollo/client";
import { store } from "./store";
import { apolloClient } from "./apolloClient";

const CustomerForm = lazy(() => import("customer/CustomerForm"));
const OrderSummary = lazy(() => import("order/OrderSummary"));

function SharedStoreDebug() {
  // Reads from the SAME store instance customer-mf writes to — proves
  // the shell itself sees updates too, not just order-mf.
  const selectedCustomer = useSelector((s) => s.customer.selectedCustomer);
  return (
    <pre style={styles.debug}>
      {JSON.stringify({ "shared store: customer.selectedCustomer": selectedCustomer }, null, 2)}
    </pre>
  );
}

// This is deliberately the N+1-shaped query: a list of customers, each
// with a nested `orders` selection. Without worker/src/loaders.js, the
// server would run 1 query for the customer list + 1 query PER customer
// for orders. With the DataLoader wired into Customer.orders (see
// resolvers.js), the server runs exactly 2 queries total, regardless of
// how many customers exist. Watch the Worker's logs (`wrangler tail`)
// while this loads to see it happen.
const ALL_CUSTOMERS_WITH_ORDERS = gql`
  query AllCustomersWithOrders {
    customers {
      id
      name
      orders {
        id
        item
        quantity
      }
    }
  }
`;

function CustomersWithOrdersDebug() {
  const { data, loading, error } = useQuery(ALL_CUSTOMERS_WITH_ORDERS);
  if (loading) return <p>Loading…</p>;
  if (error) return <p style={{ color: "#dc2626" }}>{error.message}</p>;
  return <pre style={styles.debug}>{JSON.stringify(data.customers, null, 2)}</pre>;
}

export default function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <Provider store={store}>
        <div style={styles.page}>
          <h1>Customer / Order — Module Federation + Shared Redux Store</h1>
          <p style={styles.subtitle}>
            customer-mf (Formik + Apollo mutation) writes to the shared store;
            order-mf reads the SAME store — no props, no URL params, no duplicated state.
          </p>

          <div style={styles.grid}>
            <section style={styles.panel}>
              <h2>customer-mf</h2>
              <Suspense fallback={<p>Loading customer-mf…</p>}>
                <CustomerForm />
              </Suspense>
            </section>

            <section style={styles.panel}>
              <h2>order-mf</h2>
              <Suspense fallback={<p>Loading order-mf…</p>}>
                <OrderSummary />
              </Suspense>
            </section>
          </div>

          <h3>Shared store state (read by the shell itself)</h3>
          <SharedStoreDebug />

          <h3>
            All customers + nested orders (DataLoader-batched — see
            worker/src/loaders.js)
          </h3>
          <CustomersWithOrdersDebug />
        </div>
      </Provider>
    </ApolloProvider>
  );
}

const styles = {
  page: { maxWidth: 960, margin: "40px auto", fontFamily: "sans-serif", padding: "0 16px" },
  subtitle: { color: "#666" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 },
  panel: { border: "1px solid #e5e7eb", borderRadius: 8, padding: 16 },
  debug: { background: "#111827", color: "#a7f3d0", padding: 12, borderRadius: 8, fontSize: 13, overflowX: "auto" },
};
