# Convex search indexer

Set of convex actions, mutations, webhooks used to keep developer resources
(stack + docs) Algolia search index up to date.

This project is useful for an example of building a "headless" Convex
project–one without a UI.

## Deployment

Pushes to `main` deploy to the production Convex deployment via the
[`Deploy to production`](.github/workflows/deploy.yml) GitHub Actions workflow
(it can also be run manually from the Actions tab). It requires a production
deploy key in the `CONVEX_DEPLOY_KEY` repository secret.
