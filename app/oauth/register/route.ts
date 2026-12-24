import { NextResponse, type NextRequest } from "next/server";
import { CORS, redirectOk } from "@/lib/mcp/config";

// Enregistrement automatique de l'assistant IA (client public, sans secret : la sécurité repose sur PKCE)
export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { client_name?: string; redirect_uris?: string[] };
  const uris = (b.redirect_uris || []).filter((u) => typeof u === "string");
  if (!uris.length || !uris.every(redirectOk)) return NextResponse.json({ error: "invalid_redirect_uri", error_description: "Assistant IA non reconnu" }, { status: 400, headers: CORS });
  const id = "hu_" + crypto.randomUUID().replace(/-/g, "");
  return NextResponse.json({
    client_id: id, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: (b.client_name || "Assistant IA").slice(0, 100),
    redirect_uris: uris, token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"],
  }, { status: 201, headers: CORS });
}
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
