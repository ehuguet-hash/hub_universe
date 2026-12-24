import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Lit l'adresse iCal privée d'un agenda (Google, Outlook, iCloud) et renvoie les rendez-vous,
// avec les réponses des invités (accepté, refusé, en attente) pour afficher les présences.
// Lecture seule. Seuls les grands fournisseurs d'agenda sont autorisés (pas d'adresse arbitraire).
export const maxDuration = 20;

const ALLOWED = [/(^|\.)calendar\.google\.com$/, /(^|\.)icloud\.com$/, /(^|\.)outlook\.(live|office365|office)\.com$/, /(^|\.)live\.com$/];

type Ev = { uid: string; titre: string; lieu: string; debut: string; fin: string; invites: { email: string; nom: string; rep: "oui" | "non" | "att" }[] };

function unfold(t: string) { return t.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, ""); }
function unesc(v: string) { return v.replace(/\\n/gi, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\"); }
function toDate(v: string, params: string): Date | null {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = "00", mi = "00", s = "00", z] = m;
  void params;
  if (z) return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  // heure locale (fuseau nommé ou sans fuseau) : on considère l'heure de Paris, celle de nos utilisateurs
  const guess = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
  const off = new Date(guess.toLocaleString("en-US", { timeZone: "Europe/Paris" })).getTime() - new Date(guess.toLocaleString("en-US", { timeZone: "UTC" })).getTime();
  return new Date(guess.getTime() - off);
}

export async function GET(req: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  let url: URL;
  try { url = new URL((req.nextUrl.searchParams.get("u") || "").replace(/^webcal:\/\//i, "https://")); } catch { return NextResponse.json({ error: "Adresse invalide" }, { status: 400 }); }
  if (url.protocol !== "https:" || !ALLOWED.some((r) => r.test(url.hostname))) return NextResponse.json({ error: "Seuls Google Agenda, Outlook et iCloud sont acceptés" }, { status: 400 });

  let txt = "";
  try {
    const r = await fetch(url, { headers: { Accept: "text/calendar" }, signal: AbortSignal.timeout(12000), redirect: "follow" });
    if (!r.ok) return NextResponse.json({ error: "L'agenda n'a pas répondu (" + r.status + ")" }, { status: 502 });
    txt = (await r.text()).slice(0, 8_000_000);
  } catch { return NextResponse.json({ error: "L'agenda n'a pas répondu" }, { status: 502 }); }
  if (!/BEGIN:VCALENDAR/.test(txt)) return NextResponse.json({ error: "Ce lien n'est pas une adresse iCal" }, { status: 400 });

  const from = Date.now() - 60 * 864e5, to = Date.now() + 180 * 864e5;
  const out: Ev[] = [];
  for (const block of unfold(txt).split("BEGIN:VEVENT").slice(1)) {
    const body = block.split("END:VEVENT")[0];
    const ev: Ev = { uid: "", titre: "", lieu: "", debut: "", fin: "", invites: [] };
    let start: Date | null = null, end: Date | null = null, rrule = "";
    for (const line of body.split(/\r?\n/)) {
      const i = line.indexOf(":"); if (i < 0) continue;
      const head = line.slice(0, i), val = line.slice(i + 1), [name, ...ps] = head.split(";"), params = ps.join(";");
      const n = name.toUpperCase();
      if (n === "UID") ev.uid = val;
      else if (n === "SUMMARY") ev.titre = unesc(val);
      else if (n === "LOCATION") ev.lieu = unesc(val);
      else if (n === "DTSTART") start = toDate(val.trim(), params);
      else if (n === "DTEND") end = toDate(val.trim(), params);
      else if (n === "RRULE") rrule = val;
      else if (n === "ATTENDEE") {
        const st = (params.match(/PARTSTAT=([A-Z-]+)/i) || [])[1]?.toUpperCase() || "NEEDS-ACTION";
        const cn = unesc((params.match(/CN="?([^";]+)"?/i) || [])[1] || "");
        ev.invites.push({ email: val.replace(/^mailto:/i, "").trim().toLowerCase(), nom: cn, rep: st === "ACCEPTED" ? "oui" : st === "DECLINED" ? "non" : "att" });
      }
    }
    if (!start) continue;
    const dur = end ? end.getTime() - start.getTime() : 36e5;
    // répétitions simples (chaque jour / chaque semaine)
    const occ: Date[] = [start];
    const f = (rrule.match(/FREQ=(DAILY|WEEKLY)/) || [])[1];
    if (f) {
      const step = (f === "DAILY" ? 1 : 7) * 864e5 * +((rrule.match(/INTERVAL=(\d+)/) || [])[1] || 1);
      const until = (rrule.match(/UNTIL=(\w+)/) || [])[1]; const lim = until ? (toDate(until, "")?.getTime() ?? to) : to;
      let count = +((rrule.match(/COUNT=(\d+)/) || [])[1] || 500), t = start.getTime() + step;
      while (--count > 0 && t <= Math.min(lim, to) && occ.length < 400) { occ.push(new Date(t)); t += step; }
    }
    for (const d of occ) {
      if (d.getTime() < from || d.getTime() > to) continue;
      out.push({ ...ev, debut: d.toISOString(), fin: new Date(d.getTime() + dur).toISOString() });
    }
  }
  out.sort((a, b) => a.debut.localeCompare(b.debut));
  return NextResponse.json({ events: out.slice(0, 1500) }, { headers: { "Cache-Control": "private, max-age=300" } });
}
