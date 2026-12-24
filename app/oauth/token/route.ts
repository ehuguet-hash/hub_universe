import { NextResponse, type NextRequest } from "next/server";
import { anon, CORS } from "@/lib/mcp/config";

// Échange du code d'autorisation (PKCE) ou renouvellement des jetons
export async function POST(req: NextRequest) {
  const type = req.headers.get("content-type") || "";
  const f: Record<string, string> = type.includes("json") ? await req.json().catch(() => ({})) : Object.fromEntries(new URLSearchParams(await req.text()));
  const err = (e: string, d: string) => NextResponse.json({ error: e, error_description: d }, { status: 400, headers: { ...CORS, "Cache-Control": "no-store" } });
  const db = anon();
  let r: { data: unknown; error: unknown };
  if (f.grant_type === "authorization_code") {
    if (!f.code || !f.code_verifier) return err("invalid_request", "code et code_verifier requis");
    r = await db.rpc("mcp_redeem_code", { p_code: f.code, p_verifier: f.code_verifier, p_redirect: f.redirect_uri || null });
  } else if (f.grant_type === "refresh_token") {
    if (!f.refresh_token) return err("invalid_request", "refresh_token requis");
    r = await db.rpc("mcp_refresh", { p_refresh: f.refresh_token });
  } else return err("unsupported_grant_type", "type non pris en charge");
  const t = r.data as { access_token: string; refresh_token: string; expires_in: number } | null;
  if (r.error || !t) return err("invalid_grant", "autorisation expirée ou invalide");
  return NextResponse.json({ access_token: t.access_token, token_type: "Bearer", expires_in: t.expires_in, refresh_token: t.refresh_token, scope: "hub" }, { headers: { ...CORS, "Cache-Control": "no-store" } });
}
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
