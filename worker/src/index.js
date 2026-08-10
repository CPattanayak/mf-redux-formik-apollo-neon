// worker/src/index.js
import { ApolloServer } from "@apollo/server";
import { startServerAndCreateCloudflareWorkersHandler } from "@as-integrations/cloudflare-workers";
import { typeDefs } from "./schema.js";
import { resolvers } from "./resolvers.js";
import { getSql } from "./db.js";
import { createLoaders } from "./loaders.js";

const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: true,
});

const handleGraphQL = startServerAndCreateCloudflareWorkersHandler(server, {
  // FRESH sql client AND fresh loaders per request — see db.js and
  // loaders.js for why neither should be a module-level singleton here.
  context: async ({ env }) => {
    const sql = getSql(env);
    return { sql, loaders: createLoaders(sql) };
  },
});

export default {
  async fetch(request, env, ctx) {
    const allowedOrigin = env.ALLOWED_ORIGIN || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const response = await handleGraphQL(request, env, ctx);

    // Mutate headers on the existing Response rather than reconstructing
    // one from response.body — that stream can only be read once, and
    // re-wrapping it risks a swallowed error surfacing as a bare 500.
    Object.entries(corsHeaders).forEach(([k, v]) => response.headers.set(k, v));
    return response;
  },
};
