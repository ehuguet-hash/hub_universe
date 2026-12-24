import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Synthèse de réunion par Claude (clé ANTHROPIC_API_KEY dans les variables Vercel)
export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ error: "synthese_non_configuree" }, { status: 503 });
  // limite d'usage par personne et par jour (sans effet tant que la migration 0011 n'est pas installée)
  const { data: reste, error: eq } = await supabase.rpc("ia_compter");
  if (!eq && reste === false) return NextResponse.json({ error: "limite" }, { status: 429 });
  const body = await req.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt : "";
  if (!prompt || prompt.length > 400_000) return NextResponse.json({ error: "texte" }, { status: 400 });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (r.status === 429) return NextResponse.json({ error: "limite" }, { status: 429 });
  if (!r.ok) return NextResponse.json({ error: "ia" }, { status: 502 });
  const d = await r.json();
  const text: string = (d.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  if (!body.json) return NextResponse.json({ text });
  try {
    const t = text.replace(/```json|```/g, "");
    return NextResponse.json({ json: JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)) });
  } catch {
    return NextResponse.json({ error: "format" }, { status: 502 });
  }
}
