import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { lireIcal } from "@/lib/ical";

// Lit l'adresse iCal privée d'un agenda (Google, Outlook, iCloud) et renvoie les rendez-vous,
// avec les réponses des invités (accepté, refusé, en attente) pour afficher les présences.
// Lecture seule. Seuls les grands fournisseurs d'agenda sont autorisés (pas d'adresse arbitraire).
export const maxDuration = 20;

const ALLOWED = [/(^|\.)calendar\.google\.com$/, /(^|\.)icloud\.com$/, /(^|\.)outlook\.(live|office365|office)\.com$/, /(^|\.)live\.com$/];

export async function GET(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  let url: URL;
  try { url = new URL((req.nextUrl.searchParams.get("u") || "").replace(/^webcal:\/\//i, "https://")); } catch { return NextResponse.json({ error: "Adresse invalide" }, { status: 400 }); }
  if (url.protocol !== "https:" || !ALLOWED.some((r) => r.test(url.hostname))) return NextResponse.json({ error: "Seuls Google Agenda, Outlook et iCloud sont acceptés" }, { status: 400 });

  let txt = "";
  try {
    // redirections suivies à la main : on ne quitte jamais les fournisseurs autorisés
    let r = await fetch(url, { headers: { Accept: "text/calendar" }, signal: AbortSignal.timeout(12000), redirect: "manual" });
    for (let i = 0; i < 3 && r.status >= 300 && r.status < 400; i++) {
      url = new URL(r.headers.get("location") || "", url);
      if (url.protocol !== "https:" || !ALLOWED.some((x) => x.test(url.hostname))) return NextResponse.json({ error: "Adresse non reconnue" }, { status: 400 });
      r = await fetch(url, { headers: { Accept: "text/calendar" }, signal: AbortSignal.timeout(12000), redirect: "manual" });
    }
    if (r.status === 404 || r.status === 403) return NextResponse.json({ error: "Ce lien ne fonctionne plus, ou ce n'est pas l'adresse secrète" }, { status: 502 });
    if (!r.ok) return NextResponse.json({ error: "L'agenda n'a pas répondu (" + r.status + ")" }, { status: 502 });
    txt = (await r.text()).slice(0, 12_000_000);
  } catch { return NextResponse.json({ error: "L'agenda n'a pas répondu" }, { status: 502 }); }
  if (!/BEGIN:VCALENDAR/.test(txt)) return NextResponse.json({ error: "Ce lien n'est pas une adresse iCal" }, { status: 400 });

  try {
    const { nom, events } = lireIcal(txt);
    return NextResponse.json({ nom, events }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch { return NextResponse.json({ error: "Cet agenda n'a pas pu être lu" }, { status: 502 }); }
}
