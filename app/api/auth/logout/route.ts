import { clearSessionCookie, isSameOrigin } from "../../../../lib/owner-auth";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({ error: "잘못된 요청입니다." }, { status: 403 });
  return Response.json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie(), "Cache-Control": "no-store" } });
}
