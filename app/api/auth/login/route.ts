import { env } from "cloudflare:workers";
import { isSameOrigin, issueSession, sessionCookie, verifyPassword } from "../../../../lib/owner-auth";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "잘못된 요청입니다." }, { status: 403 });
  if (!env.APP_PASSWORD_HASH || !env.SESSION_SECRET || !env.DB) return Response.json({ error: "로그인 설정이 완료되지 않았습니다." }, { status: 503 });
  let password = "";
  try { password = String((await request.json() as { password?: unknown }).password || ""); }
  catch { return Response.json({ error: "잘못된 요청입니다." }, { status: 400 }); }
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("INSERT OR IGNORE INTO login_attempts (id, attempts, blocked_until) VALUES (1, 0, 0)").run();
  const reserved = await env.DB.prepare(`
    UPDATE login_attempts
    SET attempts = attempts + 1,
        blocked_until = CASE
          WHEN attempts + 1 >= 5 THEN ?
          WHEN attempts + 1 = 4 THEN ?
          WHEN attempts + 1 = 3 THEN ?
          ELSE 0
        END
    WHERE id = 1 AND blocked_until <= ?
  `).bind(now + 86400, now + 3600, now + 900, now).run();
  if (!reserved.meta.changes) {
    return Response.json({ error: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }
  if (!password || password.length > 256 || !await verifyPassword(password)) {
    return Response.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  await env.DB.prepare("UPDATE login_attempts SET attempts = 0, blocked_until = 0 WHERE id = 1").run();
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(await issueSession()), "Cache-Control": "no-store" } });
}
