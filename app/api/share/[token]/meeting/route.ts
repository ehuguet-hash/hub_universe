import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Un Éditeur enregistre une réunion du contenu partagé chez le propriétaire
export async function PUT(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return NextResponse.json({ error: "Demande invalide" }, { status: 400 });
  const { data: ok, error } = await supabase.rpc("share_put_meeting", { p_token: token, p_data: data });
  if (error || !ok) return NextResponse.json({ error: "Modification refusée" }, { status: 403 });
  return NextResponse.json({ ok: true });
}
