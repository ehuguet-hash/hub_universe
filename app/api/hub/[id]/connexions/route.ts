import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

type P = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;

// Mes outils branchés sur ce hub (l'adresse complète n'est jamais renvoyée)
export async function GET(_req: NextRequest, { params }: P) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "hub" }, { status: 400 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const { data, error } = await supabase.rpc("hub_connexions_liste", { p_org: id });
  if (error) return NextResponse.json({ error: "lecture" }, { status: 403 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest, { params }: P) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "hub" }, { status: 400 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; id?: string; outil?: string; cible?: string; url?: string; evenements?: string[] };
  if (b.action === "ajouter") {
    if (typeof b.url !== "string" || typeof b.outil !== "string" || !Array.isArray(b.evenements)) return NextResponse.json({ error: "demande" }, { status: 400 });
    const { data, error } = await supabase.rpc("hub_connexion_ajouter", { p_org: id, p_outil: b.outil, p_cible: String(b.cible || ""), p_url: b.url, p_evenements: b.evenements.map(String) });
    if (error) return NextResponse.json({ error: /adresse|maximum/.test(error.message) ? error.message : "Connexion refusée" }, { status: 400 });
    return NextResponse.json({ id: data });
  }
  if (!UUID.test(b.id || "") || !["supprimer", "pause", "reprendre", "tester"].includes(b.action || "")) return NextResponse.json({ error: "demande" }, { status: 400 });
  const { data, error } = await supabase.rpc("hub_connexion_changer", { p_id: b.id, p_action: b.action });
  if (error || !data) return NextResponse.json({ error: "refusé" }, { status: 403 });
  return new NextResponse(null, { status: 204 });
}
