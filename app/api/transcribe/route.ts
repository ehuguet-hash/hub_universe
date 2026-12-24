import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Transcription d'un enregistrement audio (quand la dictée du navigateur n'est pas disponible, par ex. sur iPhone).
// Service : OpenAI (gpt-4o-mini-transcribe), activé seulement si OPENAI_API_KEY est renseignée dans Vercel.
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: "Transcription audio pas encore activée" }, { status: 501 });

  // limite d'usage par personne et par jour (sans effet tant que la migration 0011 n'est pas installée)
  const { data: reste, error: eq } = await supabase.rpc("ia_compter");
  if (!eq && reste === false) return NextResponse.json({ error: "limite" }, { status: 429 });
  const type = req.headers.get("content-type") || "audio/webm";
  const buf = await req.arrayBuffer();
  if (buf.byteLength < 2000) return NextResponse.json({ error: "Enregistrement vide" }, { status: 400 });
  if (buf.byteLength > 24 * 1024 * 1024) return NextResponse.json({ error: "Enregistrement trop long : coupez-le en plusieurs parties" }, { status: 413 });

  const ext = type.includes("mp4") || type.includes("m4a") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  const form = new FormData();
  form.append("file", new Blob([buf], { type }), "reunion." + ext);
  form.append("model", "gpt-4o-mini-transcribe");
  form.append("language", "fr");
  const r = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + key }, body: form });
  if (!r.ok) return NextResponse.json({ error: "Le service de transcription n'a pas répondu" }, { status: 502 });
  const j = (await r.json()) as { text?: string };
  return NextResponse.json({ text: (j.text || "").trim() });
}
