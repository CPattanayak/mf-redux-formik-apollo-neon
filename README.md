# React Module Federation + Shared Redux Store + Formik + Apollo + Neon (Cloudflare)

A sample project demonstrating **customer detail state shared across
independently-built micro-frontends** via a single Redux store, backed
by a real GraphQL API (Apollo Server on a Cloudflare Worker) and a real
database (Neon Postgres) — all on free tiers.

## What this demonstrates

1. **Module Federation** — three independently buildable/deployable apps:
   `shell` (host), `customer-mf` and `order-mf` (remotes).
2. **Shared Redux store across remotes** — `shell` owns one Redux store
   instance and exposes it via Module Federation. `customer-mf`'s Formik
   form dispatches to it; `order-mf`'s `useSelector` reads from it — no
   props, no URL params, no polling. Save a customer on the left, see it
   appear on the right instantly. See `docs/SHARED_STORE.md` for exactly
   how/why this works (and how it breaks if misconfigured).
3. **Formik + Yup** — the customer form's validation and submission.
4. **Apollo Server as a Cloudflare Worker** — GraphQL API, connection-leak-safe
   via Neon's HTTP driver (same pattern as the earlier
   `react-apollo-neon-cloudflare` sample — see that project's README for
   the full leak-avoidance reasoning, reused here unchanged).
5. **Neon Postgres** — `customers` and `orders` tables.
6. **DataLoader for N+1 avoidance** — `Customer.orders` is a nested
   field resolver (the classic N+1 shape: a list of customers, each
   resolving its own orders). `worker/src/loaders.js` batches every
   customer's order lookup in a single request into ONE SQL query via
   `DataLoader`, instead of one query per customer. See
   `docs/DATALOADER.md` for the full explanation and how to observe it
   working.

## Repo layout

```
mf-redux-formik-apollo-neon/
├── shell/          Host app. Owns the Redux store + Apollo Client, exposes both via MF.
├── customer-mf/     Remote. Formik form -> Apollo mutation (Neon) + dispatch to shared store.
├── order-mf/        Remote. useSelector reads the shared store + Apollo query (Neon).
├── worker/          Apollo Server GraphQL API, deployed as a Cloudflare Worker.
├── db/              Neon schema (customers, orders tables).
└── docs/            SHARED_STORE.md (the core concept) + SETUP.md (deploy steps).
```

## Quick start (local)

```bash
# 1. Database
#    Create a free Neon project at neon.tech, then:
psql "$DATABASE_URL" -f db/schema.sql
#    (or paste db/schema.sql into Neon's dashboard SQL Editor)

# 2. Worker (GraphQL API)
cd worker
npm install
npx wrangler dev              # runs on http://localhost:8787
#    In another terminal, set your Neon connection string for local dev
#    the same way you would for deploy — see docs/SETUP.md.

# 3. Three frontend dev servers, each in its own terminal
cd shell        && npm install && npm start   # http://localhost:3000
cd customer-mf  && npm install && npm start   # http://localhost:3001
cd order-mf     && npm install && npm start   # http://localhost:3002

# Open http://localhost:3000 — that's the integrated app.
```

Save a customer in the left panel; watch it appear in the right panel
immediately, and in the "shared store state" debug block at the bottom
of the page — all three are reading the same store.

## A note on Apollo Server's version

`@as-integrations/cloudflare-workers` (the only maintained Apollo +
Cloudflare Workers integration as of this writing) only supports
**Apollo Server v4**, which is past its official end-of-life date. It
still works correctly (verified with a real build in this repo), but if
that matters for your use case, consider **GraphQL Yoga** instead — it
has native, actively-maintained Cloudflare Workers support and a similar
API. Swapping it in would only touch `worker/src/index.js`; `schema.js`,
`resolvers.js`, and `db.js` are framework-agnostic and would carry over
unchanged.

## Deploying for real

See `docs/DEPLOYMENT.md` for the full step-by-step (Worker deploy →
config.js → `scripts/deploy-cloudflare.sh`'s two-pass process for the
three cross-referencing frontend apps). `docs/SETUP.md` has the same
free-tier deployment pattern as the earlier `react-apollo-neon-cloudflare`
sample, for reference on the underlying Neon/Worker setup.
