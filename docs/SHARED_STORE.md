# How the shared Redux store actually works

## Two ways to populate the shared store, both dispatch the same action

`customer-mf` has two entry points into the shared store, both ending at
`dispatch(setSelectedCustomer(...))`:

1. **Formik form** — creates a NEW customer via the `createCustomer`
   mutation, then selects it.
2. **Customer picker** (the "Existing customers" list above the form) —
   queries `customers` and lets you select any customer already in Neon,
   including ones seeded by `db/schema.sql` or created in a *previous*
   session. Without this, order-mf could only ever show orders for a
   customer created in the current browser session — every pre-existing
   customer would be permanently unreachable through the UI.

Both paths write to the exact same store instance, so order-mf doesn't
know or care which one was used.

## Why the mechanism, precisely

1. **`shell/src/store/index.js`** creates ONE `configureStore(...)` call,
   producing one JavaScript object (`store`) in the shell's memory.
2. **`shell/webpack.config.js`**'s `ModuleFederationPlugin` `exposes`
   this exact module:
   ```js
   exposes: { "./store": "./src/store/index.js" }
   ```
3. `customer-mf` and `order-mf` each declare `shell` as a `remotes`
   entry, and do `import { setSelectedCustomer } from "shell/store"` /
   `import { clearSelectedCustomer } from "shell/store"`. At runtime,
   this fetches `shell`'s `remoteEntry.js` and pulls the **live module
   instance** — not a copy, not a re-execution of `store/index.js` — the
   same `store` object created in step 1.
4. Both remotes also use `react-redux`'s `useSelector`/`useDispatch`,
   reading from the `<Provider store={store}>` that wraps the whole tree
   in `shell/src/App.jsx`. Since React context works across the whole
   rendered tree regardless of which federated bundle a component's code
   came from, `useSelector` inside `order-mf` sees updates dispatched
   from inside `customer-mf` — both are "inside" the same `Provider`.

## Why `shared: { singleton: true }` is not optional

Every app's `webpack.config.js` marks `react`, `react-dom`,
`react-redux`, `@reduxjs/toolkit`, and `@apollo/client` as:
```js
shared: {
  react: { singleton: true, requiredVersion: false },
  // ...
}
```

If you forget this in even ONE app, that app may bundle its **own copy**
of `react-redux` instead of reusing the shell's. Since React context
(what `useSelector`/`Provider` are built on) is tied to a specific
module instance of the `createContext` call inside `react-redux`, two
different copies of `react-redux` produce two different context objects
— `useSelector` in the misconfigured app would either throw ("could not
find react-redux context") or silently read from nothing, even though
the Provider IS present in the tree. This is the single most common
failure mode when people first try this pattern — always check `shared`
matches across every app first if something "should" work but doesn't.

## Why `exposes` (not a shared npm package) for the store itself

You might expect to publish the store as its own npm package that all
three apps `npm install`. That approach also works, but produces a
**different** store instance per app unless you additionally do
something to force a singleton (e.g., attach it to `window`) — each
`npm install` copy runs its own `configureStore()` call independently.

Module Federation's `exposes`/`remotes` mechanism sidesteps this
entirely: there is exactly one `store/index.js` module ever *executed*
(inside the shell), and every other app references that live instance
via the federation runtime rather than re-executing the file themselves.
This is why `exposes` was chosen here over a shared package.

## What's actually shared vs not, in this demo

| | Shared? | How |
|---|---|---|
| Redux store (customer state) | ✅ Yes | MF `exposes`/`remotes`, `shell/store` |
| React/ReactDOM instance | ✅ Yes | MF `shared: { singleton: true }` |
| Apollo Client + cache | ✅ Yes | Also exposed via `shell/apolloClient` — not currently imported by the remotes in this demo (they create their own client when running standalone), but wired the same way as the store if you want one shared cache across all three apps. Try importing it in `CustomerForm.jsx`/`OrderSummary.jsx` instead of relying on ApolloProvider's context alone, as an exercise. |
| GraphQL data (customers/orders) | Not directly shared | Each app queries Neon independently via Apollo; they stay in sync because they're hitting the same backend, not because of a shared cache in this demo |

## Failure modes worth deliberately trying (for learning)

- Remove `singleton: true` from `react-redux` in `order-mf`'s webpack
  config only, rebuild, and reload — watch the "shared store" panel stop
  updating even though customer-mf's save still succeeds.
- Change `shell`'s `store/index.js` to create the store with a different
  variable name than what's imported — webpack will fail to resolve the
  named export at build time, a much friendlier failure than the
  singleton mismatch above.
