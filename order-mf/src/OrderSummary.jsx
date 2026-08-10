// order-mf/src/OrderSummary.jsx
//
// The payoff of the whole demo: this component NEVER receives the
// selected customer as a prop, a URL param, or a separate fetch — it
// reads it straight from the shared Redux store via useSelector,
// against the exact same store instance customer-mf's Formik form just
// dispatched to (see shell/src/store/index.js's comment for why that's
// guaranteed to be one instance, not two).
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, gql } from "@apollo/client";
import { useState } from "react";
import { clearSelectedCustomer } from "shell/store";

const ORDERS_FOR_CUSTOMER = gql`
  query OrdersForCustomer($customerId: ID!) {
    ordersForCustomer(customerId: $customerId) {
      id
      item
      quantity
      createdAt
    }
  }
`;

const CREATE_ORDER = gql`
  mutation CreateOrder($customerId: ID!, $item: String!, $quantity: Int!) {
    createOrder(customerId: $customerId, item: $item, quantity: $quantity) {
      id
      item
      quantity
    }
  }
`;

export default function OrderSummary() {
  const dispatch = useDispatch();
  // THIS is the cross-micro-frontend read: no props, no context passed
  // down from a parent that both apps share — just the shared store.
  const customer = useSelector((s) => s.customer.selectedCustomer);
  const [item, setItem] = useState("");
  const [quantity, setQuantity] = useState(1);

  const { data, loading, refetch } = useQuery(ORDERS_FOR_CUSTOMER, {
    variables: { customerId: customer?.id },
    skip: !customer,
    // fetchPolicy: "cache-and-network",
    //  pollInterval: 5000,
  });

  const [createOrder, { loading: creating }] = useMutation(CREATE_ORDER, {
    onCompleted: () => {
      setItem("");
      setQuantity(1);
      refetch();
    },
  });

  if (!customer) {
    return (
      <p style={styles.empty}>
        No customer selected yet. Save a customer in customer-mf (left panel) —
        it'll appear here immediately via the shared store, no page reload.
      </p>
    );
  }

  return (
    <div>
      <p>
        Order for: <strong>{customer.name}</strong> ({customer.email})
      </p>
      <button style={styles.clearButton} onClick={() => dispatch(clearSelectedCustomer())}>
        Clear selection
      </button>

      <h4>Orders</h4>
      {loading && <p>Loading orders…</p>}
      <ul>
        {data?.ordersForCustomer.map((o) => (
          <li key={o.id}>
            {o.item} × {o.quantity}
          </li>
        ))}
      </ul>

      <form
        style={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (!item.trim()) return;
          createOrder({ variables: { customerId: customer.id, item, quantity: Number(quantity) } });
        }}
      >
        <input style={styles.input} placeholder="Item" value={item} onChange={(e) => setItem(e.target.value)} />
        <input
          style={{ ...styles.input, width: 60 }}
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <button type="submit" disabled={creating} style={styles.button}>
          {creating ? "Adding…" : "Add Order"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  empty: { color: "#666", fontStyle: "italic" },
  clearButton: { fontSize: 12, marginBottom: 12, cursor: "pointer" },
  form: { display: "flex", gap: 8, marginTop: 8 },
  input: { padding: 6, border: "1px solid #ccc", borderRadius: 6, fontSize: 13 },
  button: { padding: "6px 12px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" },
};
