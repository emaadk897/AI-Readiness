import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/*
  Optional demo access gate.

  When DEMO_PASSWORD is set (e.g. on the public Vercel deployment), the whole
  app — pages AND /api/* — sits behind HTTP Basic Auth, so a leaked URL can't
  drive live Opus 4.8 on our credits. When it's unset (local dev), there is no
  gate and the app behaves normally.
*/
export function middleware(req: NextRequest) {
  const password = process.env.DEMO_PASSWORD;
  if (!password) return NextResponse.next(); // gate disabled (e.g. local dev)

  const user = process.env.DEMO_USER || "crucible";
  const header = req.headers.get("authorization");

  if (header?.startsWith("Basic ")) {
    const decoded = atob(header.slice("Basic ".length));
    const sep = decoded.indexOf(":");
    const u = decoded.slice(0, sep);
    const p = decoded.slice(sep + 1);
    if (u === user && p === password) return NextResponse.next();
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Crucible demo", charset="UTF-8"' },
  });
}

export const config = {
  // Gate everything except Next internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
