import { httpRouter } from "convex/server";
import { env, httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

// https://vercel.com/docs/webhooks/webhooks-api#deployment.promoted
type VercelWebhookEvent = {
  id?: string;
  type?: string;
  payload?: {
    deployment?: { id?: string; url?: string };
    project?: { id?: string };
  };
};

// The Vercel project of docs.convex.dev (convex-dev/docs).
const VERCEL_DOCS_PROJECT_ID = "prj_rqZYRcRVjgtjv1SyCltd6pGtch0Y";

// Webhook called by Sanity on Stack content changes.
const indexStack = httpAction(async ({ runAction }, request) => {
  const secret = request.headers.get("x-indexer-secret");
  if (secret === null) {
    console.error("Index webhook called without x-indexer-secret header");
    return new Response(null, {
      status: 403,
    });
  }
  if (secret !== env.SEARCH_INDEXER_SECRET) {
    console.error(
      "Index webhook called with incorrect x-indexer-secret header",
    );
    return new Response(null, {
      status: 403,
    });
  }

  await runAction(internal.stack.index, {});
  return new Response(null, {
    status: 200,
  });
});

// Webhook called by Vercel on documentation changes. `deployment.promoted`
// fires once a production deployment serves production traffic, including the
// automatic promotion after each build of the production branch, so the crawl
// sees the new docs.
const indexDocsVercel = httpAction(async ({ scheduler }, request) => {
  const secret = env.VERCEL_WEBHOOK_SECRET;
  if (secret === undefined) {
    console.error("VERCEL_WEBHOOK_SECRET is not set");
    return new Response(null, { status: 500 });
  }
  const signature = request.headers.get("x-vercel-signature");
  if (signature === null) {
    console.error("Index webhook called without x-vercel-signature header");
    return new Response(null, { status: 403 });
  }

  // The signature covers the raw body, so it's checked before parsing.
  const body = await request.text();
  if (!(await isValidVercelSignature(secret, body, signature))) {
    console.error("Index webhook called with incorrect x-vercel-signature");
    return new Response(null, { status: 403 });
  }

  let event: VercelWebhookEvent;
  try {
    event = JSON.parse(body) as VercelWebhookEvent;
  } catch (error) {
    console.error("Failed to parse Vercel webhook payload", error);
    return new Response(null, { status: 400 });
  }

  const deploymentId = event.payload?.deployment?.id ?? "unknown";
  if (
    event.type !== "deployment.promoted" ||
    event.payload?.project?.id !== VERCEL_DOCS_PROJECT_ID
  ) {
    console.log(
      `Skipping docs index for Vercel event type=${event.type ?? "unknown"} project=${event.payload?.project?.id ?? "unknown"} deployment=${deploymentId}`,
    );
    return new Response(null, { status: 202 });
  }

  console.log(
    `Starting docs index for Vercel production deployment id=${deploymentId}`,
  );
  // Vercel expects a response within 30 seconds, and the crawl takes longer.
  await scheduler.runAfter(0, internal.docs.index, {});
  return new Response(null, { status: 200 });
});

// Vercel sends the hex HMAC-SHA1 of the raw body, keyed with the webhook's
// secret. `crypto.subtle.verify` compares in constant time.
async function isValidVercelSignature(
  secret: string,
  body: string,
  signature: string,
): Promise<boolean> {
  if (!/^[0-9a-f]{40}$/i.test(signature)) {
    return false;
  }
  const signatureBytes = new Uint8Array(
    signature.match(/../g)!.map(byte => parseInt(byte, 16)),
  );
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["verify"],
  );
  return await crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes,
    encoder.encode(body),
  );
}

const http = httpRouter();

http.route({
  path: "/index/stack",
  method: "POST",
  handler: indexStack,
});
http.route({
  path: "/index/docs/vercel",
  method: "POST",
  handler: indexDocsVercel,
});

export default http;
