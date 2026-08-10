// customer-mf/scripts/copy-headers.js
//
// Runs automatically after "npm run cfbuild" (postbuild script in
// package.json). HtmlWebpackPlugin only emits the templated index.html
// into dist/ — it does NOT copy other files from public/, so _headers
// (Cloudflare Pages CORS rules) and config.js (runtime config) have to
// be copied here manually.
const fs = require("fs");
const path = require("path");

function copyIfExists(name) {
  const src = path.join(__dirname, "..", "public", name);
  const dest = path.join(__dirname, "..", "dist", name);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${name} to dist/`);
  } else {
    console.warn(`No public/${name} found — skipping copy.`);
  }
}

copyIfExists("_headers");
// This is the PLACEHOLDER config.js (points at localhost) — deploy
// scripts overwrite dist/config.js with config/config.prod.js AFTER
// this build step, right before upload. Copying it here just means a
// bare `npm run cfbuild` always produces a working dist/ on its own.
copyIfExists("config.js");
