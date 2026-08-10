// customer-mf/src/bootstrap.js
//
// NOTE: because CustomerForm.jsx does a static
// `import { setSelectedCustomer } from "shell/store"`, this is a hard
// dependency on the shell — shell's dev server (port 3000) must ALSO be
// running for this file to work, even though you're loading customer-mf
// directly at localhost:3001. webpack's static `remotes` config (see
// webpack.config.js) resolves that import by fetching shell's
// remoteEntry.js at runtime; if shell isn't up, that fetch fails and
// CustomerForm won't render at all.
//
// This is intentional here — it demonstrates that "remotes" declared in
// webpack.config.js are a HARD coupling, unlike the dynamic
// runtime-resolved remotes pattern (see the combined-project sample),
// which degrades more gracefully. For a real app, decide deliberately
// which style fits your deployment needs.
//
// The Provider/store below is a throwaway LOCAL store — it exists only
// so this file has something to render around CustomerForm; it is NOT
// what CustomerForm actually writes to (CustomerForm's dispatch goes to
// shell's real store via the shell/store import above, regardless of
// this local one existing).
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { ApolloProvider, ApolloClient, InMemoryCache, HttpLink } from "@apollo/client";
import CustomerForm from "./CustomerForm";

const localCustomerSlice = createSlice({
  name: "customer",
  initialState: { selectedCustomer: null },
  reducers: { setSelectedCustomer: (s, a) => { s.selectedCustomer = a.payload; } },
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
        <h1>customer-mf (standalone)</h1>
        <CustomerForm />
      </div>
    </Provider>
  </ApolloProvider>
);
