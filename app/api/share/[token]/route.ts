import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Contenu partagé (relu chez le propriétaire à chaque fois)
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const { data, error } = await supabase.rpc("share_snapshot", { p_token: token });
  if (error) return NextResponse.json({ error: "Lecture impossible" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Ce partage n'est plus actif" }, { status: 404 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
