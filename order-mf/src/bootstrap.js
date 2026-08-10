// order-mf/src/bootstrap.js
//
// Same hard-dependency-on-shell caveat as customer-mf/src/bootstrap.js —
// OrderSummary imports "shell/store", so shell's dev server (port 3000)
// must be running even to test order-mf "standalone" at port 3002.
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { ApolloProvider, ApolloClient, InMemoryCache, HttpLink } from "@apollo/client";
import OrderSummary from "./OrderSummary";

const localCustomerSlice = createSlice({
  name: "customer",
  initialState: { selectedCustomer: null },
  reducers: {},
});
const localStore = configureStore({ reducer: { customer: localCustomerSlice.reducer } });

const apolloClient = new ApolloClient({
  link: new HttpLink({ uri: window.__APP_CONFIG__?.GRAPHQL_URL || "http://localhost:8787/graphql" }),
  cache: new InMemoryCache(),
});

createRoot(document.getElementById("root")).render(
  <ApolloProvider client={apolloClient}>
    <Provider store={localStore}>
      <div style={{ maxWidth: 480, margin: "40px auto", fontFamily: "sans-serif" }}>
        <h1>order-mf (standalone)</h1>
        <OrderSummary />
      </div>
    </Provider>
  </ApolloProvider>
);
