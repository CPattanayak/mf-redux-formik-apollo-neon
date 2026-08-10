# Deploying to Cloudflare (Pages + Workers), free tier

## Overview

| Piece | Where | Command |
|---|---|---|
| `worker` (Apollo Server + Neon) | Cloudflare Workers | `cd worker && npm run deploy` |
| `shell` | Cloudflare Pages | `scripts/deploy-cloudflare.sh` (from repo root) |
| `customer-mf` | Cloudflare Pages | `scripts/deploy-cloudflare.sh` |
| `order-mf` | Cloudflare Pages | `scripts/deploy-cloudflare.sh` |

## 1. Deploy the Worker first

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put DATABASE_URL     # paste your Neon pooled connection string
npm run deploy
```

Note the printed URL, e.g.
`https://customer-order-worker.YOUR-SUBDOMAIN.workers.dev`. Your GraphQL
endpoint is that + `/graphql`.

## 2. Fill in each app's `config/config.prod.js`

```js
// shell/config/config.prod.js, customer-mf/config/config.prod.js,
// order-mf/config/config.prod.js — same value in all three
window.__APP_CONFIG__ = {
  GRAPHQL_URL: "https://customer-order-worker.YOUR-SUBDOMAIN.workers.dev/graphql",
};
```

## 3. Deploy the three frontend apps (two-pass, see the script's comment)

```bash
# from the repo root
bash scripts/deploy-cloudflare.sh
```

**Pass 1**: this creates 3 Cloudflare Pages projects (`shell`,
`customer-mf`, `order-mf`) using placeholder cross-reference URLs — MF
won't work correctly yet, that's expected. Wrangler prints each app's
real `*.pages.dev` URL as it deploys.

**Fill in the real URLs**, replacing every `CHANGE-ME` placeholder:

- `shell/webpack.prod.cf.js` → `CUSTOMER_MF_URL`, `ORDER_MF_URL` (from
  customer-mf's and order-mf's deployed URLs)
- `customer-mf/webpack.prod.cf.js` → `SHELL_URL` (from shell's deployed URL)
- `order-mf/webpack.prod.cf.js` → `SHELL_URL` (same)

**Pass 2**: run `bash scripts/deploy-cloudflare.sh` again. Now all three
apps' Module Federation config correctly points at each other's real
deployed URLs.

## 4. Why config.js needs an absolute URL, not `/config.js` or a relative path

Each app's `index.html` uses:
```html
<script src="<%= htmlWebpackPlugin.options.CONFIG_JS_URL %>"></script>
```
built from the exact same `publicPath` as the JS bundle in each
`webpack.*.js`. This was deliberately NOT written as a plain
`<script src="/config.js">`:

- **Root-relative (`/config.js`)** breaks if the app is ever served from
  a subpath rather than a domain root (not an issue on Pages specifically
  since each Pages project's root IS the app root, but this pattern
  matters the moment you self-host via S3/MinIO under a folder prefix —
  see the `combined-project` sample for that exact failure mode).
- **Plain relative (`config.js`)** breaks if `shell`'s
  `historyApiFallback`-driven client-side routing ever serves
  `index.html` at a path like `/customers` directly (hard refresh or
  deep link) — the relative path would resolve against `/customers`,
  not the real deploy root.

An absolute URL built from `publicPath` is correct in both cases,
regardless of what path the browser happens to be on.

## 5. Cache headers

`public/_headers` in each app sets:
```
/remoteEntry.js
  Access-Control-Allow-Origin: *
  Cache-Control: no-cache

/config.js
  Cache-Control: no-store
```
`remoteEntry.js` and `config.js` must never be cached — the first
because it's the manifest telling other apps which hashed chunk files to
load, the second because it's swapped per-environment/deploy and a
stale cached copy could point at the wrong Worker URL after a redeploy.

## 6. CORS on the Worker

Once you have your real shell URL, restrict `ALLOWED_ORIGIN`:

```bash
cd worker
npx wrangler deploy --var ALLOWED_ORIGIN:https://shell.YOUR-SUBDOMAIN.pages.dev
```

## Cost

Same free tiers as the rest of this sample — Neon free tier, Workers'
100k requests/day, unlimited Cloudflare Pages projects. Three separate
Pages projects doesn't cost more than one.
