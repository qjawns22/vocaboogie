import { env } from "cloudflare:workers";
import { isOwner, isSameOrigin } from "../../../lib/owner-auth";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
function reply(body: unknown, status = 200) { return Response.json(body, { status, headers }); }
function validState(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  return Array.isArray(data.words) && Array.isArray(data.wrongNotes) && typeof data.day === "string" && typeof data.dayAnswers === "number";
}
export async function GET(request: Request) {
  if (!await isOwner()) return reply({ error: "로그인이 필요합니다." }, 401);
  if (!env.DB) return reply({ error: "저장소에 연결할 수 없습니다." }, 503);
  const since = new URL(request.url).searchParams.get("since");
  if (since !== null && /^\d+$/.test(since)) {
    const current = await env.DB.prepare("SELECT version FROM vocab_states WHERE user_id = ?").bind("owner").first<{ version: number }>();
    if ((current?.version ?? 0) === Number(since)) return reply({ version: current?.version ?? 0, unchanged: true });
  }
  const row = await env.DB.prepare("SELECT payload, version FROM vocab_states WHERE user_id = ?").bind("owner").first<{ payload: string; version: number }>();
  if (!row) return reply({ state: null, version: 0, userId: "owner" });
  return new Response('{"state":' + row.payload + ',"version":' + row.version + ',"userId":"owner"}', {
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}
export async function PUT(request: Request) {
  if (!await isOwner()) return reply({ error: "로그인이 필요합니다." }, 401);
  if (!isSameOrigin(request)) return reply({ error: "잘못된 요청입니다." }, 403);
  let body: { state?: unknown; expectedVersion?: unknown };
  try { body = await request.json(); } catch { return reply({ error: "잘못된 요청입니다." }, 400); }
  if (!validState(body.state) || !Number.isSafeInteger(body.expectedVersion) || Number(body.expectedVersion) < 0) return reply({ error: "잘못된 단어장입니다." }, 400);
  const payload = JSON.stringify(body.state);
  if (payload.length > 2_000_000) return reply({ error: "단어장이 너무 큽니다." }, 413);
  const version = Number(body.expectedVersion);
  if (!env.DB) return reply({ error: "저장소에 연결할 수 없습니다." }, 503);
  const result = version === 0
    ? await env.DB.prepare("INSERT OR IGNORE INTO vocab_states (user_id, payload, version, updated_at) VALUES (?, ?, 1, ?)").bind("owner", payload, Date.now()).run()
    : await env.DB.prepare("UPDATE vocab_states SET payload = ?, version = version + 1, updated_at = ? WHERE user_id = ? AND version = ?").bind(payload, Date.now(), "owner", version).run();
  if (!result.meta.changes) return reply({ error: "다른 기기에서 단어장이 변경됐습니다." }, 409);
  return reply({ version: version + 1 });
}
