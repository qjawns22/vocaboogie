import { env } from "cloudflare:workers";
import { isSameOrigin, issueSession, sessionCookie, verifyPassword } from "../../../../lib/owner-auth";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "잘못된 요청입니다." }, { status: 403 });
  if (!env.APP_PASSWORD_HASH || !env.SESSION_SECRET) return Response.json({ error: "로그인 설정이 완료되지 않았습니다." }, { status: 503 });
  let password = "";
  try { password = String((await request.json() as { password?: unknown }).password || ""); }
  catch { return Response.json({ error: "잘못된 요청입니다." }, { status: 400 }); }
  if (!password || password.length > 256 || !await verifyPassword(password)) {
    return Response.json({ error: "비밀번호가 올바르지 않습니다." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie(await issueSession()), "Cache-Control": "no-store" } });
}
