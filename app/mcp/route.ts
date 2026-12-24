import { NextResponse, type NextRequest } from "next/server";
import { CORS } from "@/lib/mcp/config";
import { handleMcp } from "@/lib/mcp/handler";

// Serveur MCP de Hub Universe (tous les hubs autorisés)
export const maxDuration = 30;
export async function POST(req: NextRequest) { return handleMcp(req); }
export function GET() { return new NextResponse(null, { status: 405, headers: { ...CORS, Allow: "POST" } }); }
export function DELETE() { return new NextResponse(null, { status: 405, headers: CORS }); }
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
