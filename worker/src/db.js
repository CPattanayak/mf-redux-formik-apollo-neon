// worker/src/db.js
//
// HTTP driver, not a TCP pool — see docs/ARCHITECTURE.md for the full
// reasoning (same pattern as the react-apollo-neon-cf project). Short
// version: Cloudflare Workers have no long-lived process to safely own
// a persistent connection pool, so we use Neon's stateless HTTP client
// instead — nothing to leak because nothing is held open between
// requests.
import { neon } from "@neondatabase/serverless";

export function getSql(env) {
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set. Run: wrangler secret put DATABASE_URL"
    );
  }
  return neon(env.DATABASE_URL);
}
