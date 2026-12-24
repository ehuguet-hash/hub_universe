import { NextResponse } from "next/server";
import { resourceMeta, CORS, SITE } from "@/lib/mcp/config";

// /.well-known/oauth-protected-resource/mcp/<hub> : la ressource protégée d'un hub
export async function GET(_req: Request, { params }: { params: Promise<{ org: string }> }) {
  const org = (await params).org;
  return NextResponse.json({ ...resourceMeta(), resource: /^[0-9a-f-]{36}$/i.test(org) ? SITE + "/mcp/" + org : resourceMeta().resource }, { headers: CORS });
}
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
