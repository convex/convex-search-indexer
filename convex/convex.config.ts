import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    ALGOLIA_API_KEY: v.string(),
    // Authenticates the Sanity webhook, and signs the Netlify webhook's JWT.
    SEARCH_INDEXER_SECRET: v.string(),
    // The secret of the docs.convex.dev deployment webhook in Vercel. Without
    // it, the Vercel webhook fails.
    VERCEL_WEBHOOK_SECRET: v.optional(v.string()),
  },
});

export default app;
