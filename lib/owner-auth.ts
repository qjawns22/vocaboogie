import { env } from "cloudflare:workers";
import { cookies } from "next/headers";

const COOKIE = "vocaboogie_session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;
const encoder = new TextEncoder();

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hmacKey() {
  const secret = env.SESSION_SECRET;
  if (!secret || secret.length < 32) return null;
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function verifyPassword(password: string): Promise<boolean> {
  const encoded = env.APP_PASSWORD_HASH;
  if (!encoded || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(encoded)) return false;
  const [salt, expected] = encoded.split(":");
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const actual = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: Uint8Array.from(salt.match(/../g)!, (part) => parseInt(part, 16)), iterations: 100_000 }, key, 256));
  const expectedBytes = Uint8Array.from(expected.match(/../g)!, (part) => parseInt(part, 16));
  let diff = 0;
  actual.forEach((byte, index) => { diff |= byte ^ expectedBytes[index]; });
  return diff === 0;
}

export async function issueSession(): Promise<string> {
  const key = await hmacKey();
  if (!key) throw new Error("Session secret is not configured");
  const expiry = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const message = `owner:${expiry}`;
  const signature = hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(message))));
  return `${expiry}.${signature}`;
}

export async function isOwner(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  const match = value?.match(/^(\d{10})\.([a-f0-9]{64})$/);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  const key = await hmacKey();
  if (!key) return false;
  const signature = Uint8Array.from(match[2].match(/../g)!, (part) => parseInt(part, 16));
  return crypto.subtle.verify("HMAC", key, signature, encoder.encode(`owner:${match[1]}`));
}

export function sessionCookie(value: string): string {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}

export function clearSessionCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}
