# Setup & Deployment

## 1. Neon database (free)

Same as the `react-apollo-neon-cloudflare` sample:

1. Create a free project at https://neon.tech
2. Copy the **pooled** connection string (has `-pooler` in the hostname)
3. Run the schema:
   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```
   or paste `db/schema.sql` into Neon's dashboard SQL Editor.

## 2. Worker (Apollo Server GraphQL API)

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put DATABASE_URL      # paste the pooled connection string
npm run deploy
```

Note the printed URL, e.g. `https://customer-order-worker.YOUR-SUBDOMAIN.workers.dev`.
Your GraphQL endpoint is that + `/graphql`.

## 3. Each frontend app, deployed to its own Cloudflare Pages project

Each of `shell`, `customer-mf`, `order-mf` needs:

1. A **production** webpack config with the real deployed URLs (this
   repo only ships each app's `webpack.config.js` as a dev-mode config,
   for clarity as a sample project — see the `combined-project` sample
   for the full dev/qa/prod-per-app pattern if you want to productionize
   this).
2. A `config.js` stamped with the real Worker's `/graphql` URL, same
   runtime-config pattern used in `react-apollo-neon-cloudflare`.
3. Its own Cloudflare Pages project, with the OTHER two apps'
   **deployed** `remoteEntry.js` URLs substituted into its
   `ModuleFederationPlugin`'s `remotes` (replacing the
   `http://localhost:300X` values).

Order of deploys matters somewhat because each app's `remotes` config
needs to point at where the OTHER apps will live — deploy all three
once with placeholder/empty remotes to get their real `*.pages.dev`
URLs, then redeploy each with the real cross-references filled in.

## 4. CORS

Same as before — restrict `ALLOWED_ORIGIN` in `worker/wrangler.toml` to
your real shell app's Pages URL once you have it, then redeploy the
Worker.

## Cost

Same three free tiers as `react-apollo-neon-cloudflare` — Neon free
tier, Workers' 100k requests/day free tier, unlimited Cloudflare Pages —
extended here to three Pages projects instead of one, which is still
within the free tier (no per-project cost on Pages).
