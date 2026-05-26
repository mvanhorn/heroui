import {defineCloudflareConfig} from "@opennextjs/cloudflare";

/**
 * OpenNext configuration for deploying to Cloudflare Workers.
 *
 * To enable R2-backed incremental caching, install
 * `@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache`
 * and bind the `NEXT_INC_CACHE_R2_BUCKET` R2 bucket in `wrangler.jsonc`.
 *
 * Docs: https://opennext.js.org/cloudflare
 */
export default defineCloudflareConfig({});
