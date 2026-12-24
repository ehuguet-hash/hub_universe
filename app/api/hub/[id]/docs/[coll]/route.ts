import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

const COLLS = ["projects", "meetings", "settings", "contacts", "calls"];

// Tous les documents d'une collection (mes salles, projets ou réunions dans ce hub)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string; coll: string }> }) {
  const { id, coll } = await params;
  if (!COLLS.includes(coll)) return NextResponse.json({ error: "collection" }, { status: 400 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const { data, error } = await supabase.from("hub_docs").select("doc_id, data").eq("org_id", id).eq("user_id", user.id).eq("coll", coll);
  if (error) return NextResponse.json({ error: "lecture" }, { status: 500 });
  return NextResponse.json((data || []).map((d) => ({ id: d.doc_id, data: d.data })));
}
