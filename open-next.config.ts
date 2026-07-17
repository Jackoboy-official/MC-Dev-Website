import { defineCloudflareConfig } from "@opennextjs/cloudflare";

/**
 * OpenNext → Cloudflare Workers adapter config. Builds the Next.js app into a
 * Worker (`.open-next/worker.js`) served behind Cloudflare, per the rebuild
 * plan's hosting decision. Caching/queue overrides can be added here later;
 * defaults are fine for the Phase 0 shell.
 */
export default defineCloudflareConfig();
