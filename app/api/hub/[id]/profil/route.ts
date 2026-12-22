import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) || null : null);

// Ma fiche partagée avec les membres de mes hubs (nom, fonction, coordonnées)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ error: "données" }, { status: 400 });
  const { error } = await supabase.from("profiles").update({
    prenom: clip(b.prenom, 80), nom: clip(b.nom, 80),
    email_contact: clip(b.email, 200), telephone: clip(b.telephone, 40), linkedin: clip(b.linkedin, 300),
  }).eq("id", user.id);
  if (error) return NextResponse.json({ error: "profil" }, { status: 500 });
  if (typeof b.poste === "string") await supabase.rpc("set_my_poste", { p_org: id, p_poste: b.poste.slice(0, 120) });
  return new NextResponse(null, { status: 204 });
}
