import { NextResponse, type NextRequest } from "next/server";

/** Optional HTTP Basic auth: active only when APP_PASSWORD is set (any username). */
export function proxy(req: NextRequest) {
  const pass = process.env.APP_PASSWORD;
  if (!pass) return NextResponse.next();
  const [scheme, token] = (req.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && token) {
    const given = Buffer.from(token, "base64").toString();
    if (given.slice(given.indexOf(":") + 1) === pass) return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "www-authenticate": 'Basic realm="TradeDesk", charset="UTF-8"' },
  });
}

export const config = { matcher: ["/((?!_next/static|favicon.ico).*)"] };
