import { NextResponse, type NextRequest } from "next/server";

// Ouvre le hub choisi, qui importe le contenu partagé
export function GET(req: NextRequest) {
  const t = req.nextUrl.searchParams.get("t") || "", hub = req.nextUrl.searchParams.get("hub") || "";
  if (!/^[0-9a-f]{20,80}$/.test(t) || !/^[0-9a-f-]{36}$/i.test(hub)) return NextResponse.redirect(new URL("/app", req.url));
  return NextResponse.redirect(new URL(`/app/hub/${hub}?import=${t}`, req.url));
}
