import { NextResponse } from "next/server";
import { authMeta, CORS } from "@/lib/mcp/config";
export const dynamic = "force-static";
export function GET() { return NextResponse.json(authMeta(), { headers: CORS }); }
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
