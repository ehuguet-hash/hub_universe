import { NextResponse } from "next/server";
import { resourceMeta, CORS, SITE } from "@/lib/mcp/config";

// /.well-known/oauth-protected-resource/mcp/<hub> : la ressource protégée d'un hub
export async function GET(_req: Request, { params }: { params: Promise<{ p: string[] }> }) {
  const p = (await params).p || [];
  const org = p[0] === "mcp" && /^[0-9a-f-]{36}$/i.test(p[1] || "") ? p[1] : "";
  return NextResponse.json({ ...resourceMeta(), resource: org ? SITE + "/mcp/" + org : resourceMeta().resource }, { headers: CORS });
}
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
