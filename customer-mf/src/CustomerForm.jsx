// customer-mf/src/CustomerForm.jsx
//
// Two ways to populate the shared store's selectedCustomer, both ending
// at the same dispatch(setSelectedCustomer(...)):
//   1. Formik form below -> createCustomer mutation -> newly created
//      customer becomes selected.
//   2. CustomerPicker (existing customers already in Neon, e.g. seeded
//      rows or ones created in a PREVIOUS session) -> just a "Select"
//      button, no mutation needed, dispatches the customer straight
//      from the customers query's cached result.
// Without #2, order-mf could only ever show orders for a customer
// created in the CURRENT browser session — every other customer already
// in the database would be permanently unreachable through this UI.
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useMutation, useQuery } from "@apollo/client";
import { useDispatch, useSelector } from "react-redux";
import { gql } from "@apollo/client";
import { setSelectedCustomer } from "shell/store";

const CREATE_CUSTOMER = gql`
  mutation CreateCustomer($name: String!, $email: String!, $phone: String!) {
    createCustomer(name: $name, email: $email, phone: $phone) {
      id
      name
      email
      phone
    }
  }
`;

const GET_CUSTOMERS = gql`
  query GetCustomers {
    customers {
      id
      name
      email
      phone
    }
  }
`;

const CustomerSchema = Yup.object({
  name: Yup.string().trim().required("Name is required"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  phone: Yup.string().trim().required("Phone is required"),
});

function CustomerPicker() {
  const dispatch = useDispatch();
  const selected = useSelector((s) => s.customer.selectedCustomer);
  const { data, loading, error, refetch } = useQuery(GET_CUSTOMERS);

  if (loading) return <p>Loading customers…</p>;
  if (error) return <p style={styles.error}>{error.message}</p>;

  return (
    <div style={styles.pickerWrap}>
      <div style={styles.pickerHeader}>
        <h4 style={{ margin: 0 }}>Existing customers</h4>
        <button type="button" style={styles.refreshButton} onClick={() => refetch()}>
          Refresh
        </button>
      </div>
      <ul style={styles.pickerList}>
        {data.customers.map((c) => {
          const isSelected = selected?.id === c.id;
          return (
            <li key={c.id} style={styles.pickerRow}>
              <span>
                {c.name} <span style={{ color: "#666" }}>({c.email})</span>
              </span>
              <button
                type="button"
                style={isSelected ? styles.selectedButton : styles.selectButton}
                onClick={() => dispatch(setSelectedCustomer(c))}
              >
                {isSelected ? "Selected" : "Select"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function CustomerForm() {
  const dispatch = useDispatch();
  const [createCustomer, { loading, error }] = useMutation(CREATE_CUSTOMER, {
    // Keep the customer picker's list in sync after creating a new one,
    // without needing a manual refetch() call from this component too.
    refetchQueries: [{ query: GET_CUSTOMERS }],
  });

  return (
    <div>
      <CustomerPicker />

      <h4>Create a new customer</h4>
      <Formik
        initialValues={{ name: "", email: "", phone: "" }}
        validationSchema={CustomerSchema}
        onSubmit={async (values, { resetForm }) => {
          const { data } = await createCustomer({ variables: values });
          // This dispatch is what makes the customer visible to order-mf —
          // both apps are subscribed to the SAME store instance.
          dispatch(setSelectedCustomer(data.createCustomer));
          resetForm();
        }}
      >
        <Form style={styles.form}>
          <label style={styles.label}>
            Name
            <Field name="name" style={styles.input} />
            <ErrorMessage name="name" component="div" render={(msg) => <div style={styles.error}>{msg}</div>} />
          </label>

          <label style={styles.label}>
            Email
            <Field name="email" type="email" style={styles.input} />
            <ErrorMessage name="email" component="div" render={(msg) => <div style={styles.error}>{msg}</div>} />
          </label>

          <label style={styles.label}>
            Phone
            <Field name="phone" style={styles.input} />
            <ErrorMessage name="phone" component="div" render={(msg) => <div style={styles.error}>{msg}</div>} />
          </label>

          <button type="submit" disabled={loading} style={styles.button}>
            {loading ? "Saving…" : "Save Customer"}
          </button>

          {error && <p style={styles.error}>{error.message}</p>}
        </Form>
      </Formik>
    </div>
  );
}

const styles = {
  pickerWrap: { border: "1px solid #e5e7eb", borderRadius: 8, padding: 12, marginBottom: 16 },
  pickerHeader: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  pickerList: { listStyle: "none", padding: 0, margin: "8px 0 0", display: "flex", flexDirection: "column", gap: 6 },
  pickerRow: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 },
  refreshButton: { fontSize: 12, padding: "2px 8px", cursor: "pointer" },
  selectButton: { fontSize: 12, padding: "4px 10px", cursor: "pointer", background: "#fff", border: "1px solid #4f46e5", color: "#4f46e5", borderRadius: 4 },
  selectedButton: { fontSize: 12, padding: "4px 10px", cursor: "default", background: "#4f46e5", border: "1px solid #4f46e5", color: "#fff", borderRadius: 4 },
  form: { display: "flex", flexDirection: "column", gap: 10 },
  label: { display: "flex", flexDirection: "column", fontSize: 13, gap: 4 },
  input: { padding: 8, border: "1px solid #ccc", borderRadius: 6, fontSize: 14 },
  error: { color: "#dc2626", fontSize: 12 },
  button: { padding: "8px 16px", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" },
};
