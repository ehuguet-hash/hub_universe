import { NextResponse, type NextRequest } from "next/server";
import { CORS } from "@/lib/mcp/config";
import { handleMcp } from "@/lib/mcp/handler";

// Serveur MCP de Hub Universe pour un hub : https://www.hub-universe.fr/mcp/<hub>
export const maxDuration = 30;
export async function POST(req: NextRequest, { params }: { params: Promise<{ org: string }> }) { return handleMcp(req, /^[0-9a-f-]{36}$/i.test((await params).org) ? (await params).org : "00000000-0000-0000-0000-000000000000"); }
export function GET() { return new NextResponse(null, { status: 405, headers: { ...CORS, Allow: "POST" } }); }
export function DELETE() { return new NextResponse(null, { status: 405, headers: CORS }); }
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
