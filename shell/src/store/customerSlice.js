// shell/src/store/customerSlice.js
//
// This slice is the actual "shared state" in the shared-store demo.
// customer-mf writes to it (via a Formik form); order-mf reads from it
// (to show "Order for: <customer name>") — both against the SAME store
// instance, not two separate copies. See shell/src/store/index.js and
// docs/SHARED_STORE.md for how that singleton is achieved across
// independently-built/deployed apps.
import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  selectedCustomer: null, // { id, name, email, phone }
};

const customerSlice = createSlice({
  name: "customer",
  initialState,
  reducers: {
    setSelectedCustomer(state, action) {
      state.selectedCustomer = action.payload;
    },
    clearSelectedCustomer(state) {
      state.selectedCustomer = null;
    },
  },
});

export const { setSelectedCustomer, clearSelectedCustomer } = customerSlice.actions;
export default customerSlice.reducer;
