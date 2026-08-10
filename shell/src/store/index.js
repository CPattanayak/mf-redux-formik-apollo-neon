// shell/src/store/index.js
//
// ONE store instance, created here in the shell, and exposed to remotes
// via Module Federation's `exposes` (see webpack.config.js's
// `exposes: { "./store": "./src/store/index.js" }`).
//
// customer-mf and order-mf import THIS exact module — not their own
// copy of @reduxjs/toolkit's configureStore — via
// `import { store } from "shell/store"`. Combined with `react-redux` and
// `react`/`react-dom` being marked as MF `shared: { singleton: true }`
// in every app's webpack config, this guarantees:
//   - Only one React instance exists on the page (required for hooks
//     like useSelector to work across federated modules at all)
//   - Only one Redux store instance exists — so a dispatch from
//     customer-mf's Formik form is immediately visible to order-mf's
//     useSelector, because they're both subscribed to the same store,
//     not two independently-created stores that happen to look similar.
//
// See docs/SHARED_STORE.md for the full explanation and failure modes
// if `singleton: true` / `exposes` aren't set up correctly.
import { configureStore } from "@reduxjs/toolkit";
import customerReducer from "./customerSlice";

export const store = configureStore({
  reducer: {
    customer: customerReducer,
  },
});

// FIX: customer-mf and order-mf both do
// `import { setSelectedCustomer } from "shell/store"` /
// `import { clearSelectedCustomer } from "shell/store"` — but this
// module only ever exported `store`. Those imports resolved to
// `undefined`, which surfaces at click-time as
// "TypeError: (0, c.setSelectedCustomer) is not a function" — a
// classic real bug, not a Module Federation singleton/environment
// issue (that failure mode looks different — see docs/SHARED_STORE.md
// for that one). Re-exporting the actions here fixes it.
export { setSelectedCustomer, clearSelectedCustomer } from "./customerSlice";
