import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

const COLLS = ["projects", "meetings", "settings", "contacts", "calls"];
type P = { params: Promise<{ id: string; coll: string; doc: string }> };

async function ctx(p: P["params"]) {
  const { id, coll, doc } = await p;
  if (!COLLS.includes(coll) || !doc || doc.length > 120) return { bad: true as const };
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  return { id, coll, doc, supabase, user };
}

export async function GET(_req: NextRequest, { params }: P) {
  const c = await ctx(params);
  if ("bad" in c) return NextResponse.json({ error: "requête" }, { status: 400 });
  if (!c.user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const { data } = await c.supabase.from("hub_docs").select("doc_id, data")
    .eq("org_id", c.id).eq("user_id", c.user.id).eq("coll", c.coll).eq("doc_id", c.doc).maybeSingle();
  return NextResponse.json(data ? { id: data.doc_id, data: data.data } : null);
}

export async function PUT(req: NextRequest, { params }: P) {
  const c = await ctx(params);
  if ("bad" in c) return NextResponse.json({ error: "requête" }, { status: 400 });
  if (!c.user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.data !== "object") return NextResponse.json({ error: "données" }, { status: 400 });
  if (JSON.stringify(body.data).length > 900_000) return NextResponse.json({ error: "trop volumineux" }, { status: 413 });
  const { error } = await c.supabase.from("hub_docs").upsert({
    org_id: c.id, user_id: c.user.id, coll: c.coll, doc_id: c.doc, data: body.data, updated_at: new Date().toISOString(),
  });
  if (error) return NextResponse.json({ error: "écriture" }, { status: 403 });
  return new NextResponse(null, { status: 204 });
}

export async function DELETE(_req: NextRequest, { params }: P) {
  const c = await ctx(params);
  if ("bad" in c) return NextResponse.json({ error: "requête" }, { status: 400 });
  if (!c.user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  await c.supabase.from("hub_docs").delete().eq("org_id", c.id).eq("user_id", c.user.id).eq("coll", c.coll).eq("doc_id", c.doc);
  return new NextResponse(null, { status: 204 });
}
