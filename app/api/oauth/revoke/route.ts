import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Retirer l'accès des IA à un hub (ou à tous)
export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { org?: string };
  const org = b.org && /^[0-9a-f-]{36}$/i.test(b.org) ? b.org : null;
  const { error } = await supabase.rpc("mcp_revoke", { p_org: org });
  if (error) return NextResponse.json({ error: "Impossible pour le moment" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
