import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

type P = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;
const txt = (v: unknown) => typeof v === "string" && v.length > 0 && v.length <= 120;

// Salles partagées du hub, tâches qu'on m'a confiées et notifications (droits vérifiés dans la base)
export async function GET(_req: NextRequest, { params }: P) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "hub" }, { status: 400 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const { data, error } = await supabase.rpc("hub_team", { p_org: id });
  if (error) return NextResponse.json({ error: "lecture" }, { status: 403 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

// Cocher une tâche d'un collègue, ou marquer mes notifications comme lues
export async function POST(req: NextRequest, { params }: P) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "hub" }, { status: 400 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { action?: string; owner?: string; mid?: string; tid?: string; done?: boolean };
  if (b.action === "lues") {
    const { error } = await supabase.rpc("hub_notifs_lues", { p_org: id });
    return error ? NextResponse.json({ error: "écriture" }, { status: 403 }) : new NextResponse(null, { status: 204 });
  }
  if (b.action !== "tache" || !UUID.test(b.owner || "") || !txt(b.mid) || !txt(b.tid) || typeof b.done !== "boolean") return NextResponse.json({ error: "demande" }, { status: 400 });
  const { data, error } = await supabase.rpc("hub_task_done", { p_org: id, p_owner: b.owner, p_meeting: b.mid, p_tid: b.tid, p_done: b.done });
  if (error || !data) return NextResponse.json({ error: "refusé" }, { status: 403 });
  return new NextResponse(null, { status: 204 });
}
