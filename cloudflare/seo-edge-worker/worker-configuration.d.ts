// Generated/synchronized Wrangler binding & Workers runtime contract for egygram-seo-edge.
// Re-generate after modifying wrangler.jsonc bindings with: `npx wrangler types`
declare namespace Cloudflare {
  interface Env {
    SITE_ORIGIN: string;
    SUPABASE_URL: string;
    INDEXNOW_PUBLIC_KEY: string;
    SUPABASE_ANON_KEY: string;
    INDEXNOW_WEBHOOK_SECRET?: string;
  }
}
interface Env extends Cloudflare.Env {}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface ExportedHandler<E = Env> {
  fetch?(request: Request, env: E, ctx: ExecutionContext): Response | Promise<Response>;
}

interface CacheStorage {
  readonly default: Cache;
}

interface SubtleCrypto {
  timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean;
}
