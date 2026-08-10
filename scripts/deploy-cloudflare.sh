#!/bin/bash
set -e

# scripts/deploy-cloudflare.sh
#
# Builds and deploys shell, customer-mf, and order-mf to Cloudflare
# Pages via Wrangler. Run from the repo root.
#
# Prerequisites:
#   npm install -g wrangler   (or rely on each app's local devDependency
#                               via npx, which this script uses)
#   npx wrangler login        (once, from any of the three app folders)
#
# Usage:
#   bash scripts/deploy-cloudflare.sh
#
# ── THE TWO-PASS PROBLEM ──────────────────────────────────────────────
# shell needs customer-mf's and order-mf's remoteEntry.js URLs (in its
# ModuleFederationPlugin `remotes`), and customer-mf/order-mf each need
# shell's remoteEntry.js URL. But none of those URLs exist until AFTER
# each app has been deployed to Cloudflare Pages at least once — Pages
# assigns the *.pages.dev URL, you can't know it in advance.
#
# So this is a two-pass process:
#   PASS 1: deploy all three with PLACEHOLDER URLs in their
#           webpack.prod.cf.js files (already there, look for
#           "CHANGE-ME"). This creates the 3 Pages projects and gets you
#           their real URLs, but Module Federation won't actually work
#           yet — that's expected and fine for pass 1.
#   PASS 2: edit shell/webpack.prod.cf.js, customer-mf/webpack.prod.cf.js,
#           order-mf/webpack.prod.cf.js — replace every "CHANGE-ME" URL
#           with the real *.pages.dev URL Wrangler printed in pass 1.
#           Also fill in shell/config/config.prod.js (and the other two
#           apps' config/config.prod.js) with your real deployed Worker
#           URL from the customer-order-worker deploy.
#           Then run this script again — now everything cross-references
#           correctly.
#
# Once you have real custom domains (not *.pages.dev) this becomes a
# non-issue — same two-pass dance only needed once, the first time.

echo "=== Building and deploying shell ==="
cd shell
npm install
npm run cfbuild
cp config/config.prod.js dist/config.js
npx wrangler pages deploy dist --project-name=shell
cd ..

echo "=== Building and deploying customer-mf ==="
cd customer-mf
npm install
npm run cfbuild
cp config/config.prod.js dist/config.js
npx wrangler pages deploy dist --project-name=customer-mf
cd ..

echo "=== Building and deploying order-mf ==="
cd order-mf
npm install
npm run cfbuild
cp config/config.prod.js dist/config.js
npx wrangler pages deploy dist --project-name=order-mf
cd ..

echo ""
echo "Deployed. If any webpack.prod.cf.js still has a CHANGE-ME URL in"
echo "it, this was PASS 1 — go fill in the real *.pages.dev URLs Wrangler"
echo "just printed above (one per app), then run this script again."
echo ""
echo "Also confirm each app's config/config.prod.js points at your real"
echo "deployed customer-order-worker URL (see worker/README or"
echo "docs/SETUP.md), not the placeholder YOUR-SUBDOMAIN one."
