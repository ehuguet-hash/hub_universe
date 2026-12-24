import { NextResponse } from "next/server";
import { resourceMeta, CORS } from "@/lib/mcp/config";
export const dynamic = "force-static";
export function GET() { return NextResponse.json(resourceMeta(), { headers: CORS }); }
export function OPTIONS() { return new NextResponse(null, { status: 204, headers: CORS }); }
