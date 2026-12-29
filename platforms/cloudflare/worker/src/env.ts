export type Env = {
  DB: D1Database;
  ROOM_DO: DurableObjectNamespace;
  MCP_DO: DurableObjectNamespace;
  IMAGES: R2Bucket;
  /** Cloudflare Email Sending; under `alchemy dev` it writes `.eml` files instead. */
  EMAIL?: SendEmail;
  EMAIL_FROM?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  BETTER_AUTH_TRUSTED_ORIGINS?: string;
  DIAGNOSTIC_TOKEN?: string;
  ANTHROPIC_API_KEY?: string;
  GOOGLE_AI_API_KEY?: string;
};
