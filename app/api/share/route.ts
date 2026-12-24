import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Réglages de partage d'un projet ou d'une réunion (comme Google Drive)
const ok = (s: string | null) => !!s && /^[\w-]{1,80}$/.test(s);

export async function GET(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const q = req.nextUrl.searchParams, org = q.get("org"), kind = q.get("kind"), ref = q.get("ref");
  if (!ok(org) || !ok(ref) || !["project", "meeting"].includes(kind || "")) return NextResponse.json({ error: "Demande invalide" }, { status: 400 });
  const { data } = await supabase.from("hub_shares").select("token, role, active").eq("owner_id", user.id).eq("org_id", org!).eq("kind", kind!).eq("ref_id", ref!).maybeSingle();
  return NextResponse.json(data || { token: null, role: "lecteur", active: false });
}

export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { org?: string; kind?: string; ref?: string; role?: string; active?: boolean };
  if (!ok(b.org || null) || !ok(b.ref || null) || !["project", "meeting"].includes(b.kind || "")) return NextResponse.json({ error: "Demande invalide" }, { status: 400 });
  const role = b.role === "editeur" ? "editeur" : "lecteur";
  const { data: ex } = await supabase.from("hub_shares").select("token").eq("owner_id", user.id).eq("org_id", b.org!).eq("kind", b.kind!).eq("ref_id", b.ref!).maybeSingle();
  const token = ex?.token || Array.from(crypto.getRandomValues(new Uint8Array(18)), (x) => x.toString(16).padStart(2, "0")).join("");
  const row = { token, owner_id: user.id, org_id: b.org!, kind: b.kind!, ref_id: b.ref!, role, active: b.active !== false, updated_at: new Date().toISOString() };
  const { error } = ex ? await supabase.from("hub_shares").update(row).eq("token", token) : await supabase.from("hub_shares").insert(row);
  if (error) return NextResponse.json({ error: "Partage impossible" }, { status: 400 });
  return NextResponse.json({ token, role, active: row.active });
}
