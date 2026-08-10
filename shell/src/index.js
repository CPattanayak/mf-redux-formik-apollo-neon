// shell/src/index.js
//
// Standard Module Federation bootstrap pattern: this file does the
// dynamic import, deferring the actual render until webpack has
// resolved all shared singleton modules (react, react-redux). Loading
// bootstrap.js synchronously here (a plain top-level import instead of
// import()) can render before shared-module negotiation finishes,
// which is a common source of "two React instances" / broken hooks
// bugs in Module Federation setups — see docs/SHARED_STORE.md.
import("./bootstrap");

