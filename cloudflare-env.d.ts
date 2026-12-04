declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
    APP_PASSWORD_HASH?: string;
    SESSION_SECRET?: string;
  }
}

