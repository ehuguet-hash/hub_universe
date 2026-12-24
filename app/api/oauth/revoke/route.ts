import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Retirer l'accès de toutes les IA connectées à mon compte
export async function POST() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const { error } = await supabase.rpc("mcp_revoke_all");
  if (error) return NextResponse.json({ error: "Impossible pour le moment" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
