import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    ALGOLIA_API_KEY: v.string(),
    // Authenticates the Sanity webhook, and signs the Netlify webhook's JWT.
    SEARCH_INDEXER_SECRET: v.string(),
  },
});

export default app;
