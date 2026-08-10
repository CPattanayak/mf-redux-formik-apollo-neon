// shell/src/apolloClient.js
//
// Exposed via Module Federation (see webpack.config.js's `exposes`) so
// customer-mf and order-mf both query/mutate through the SAME
// ApolloClient instance and cache — not three separate caches that
// could disagree with each other after a mutation in one app.
import { ApolloClient, InMemoryCache, HttpLink } from "@apollo/client";

const graphqlUrl =
  (typeof window !== "undefined" && window.__APP_CONFIG__?.GRAPHQL_URL) ||
  "http://localhost:8787/graphql";

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri: graphqlUrl }),
  cache: new InMemoryCache(),
});
