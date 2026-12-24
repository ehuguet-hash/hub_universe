import { NextResponse, type NextRequest } from "next/server";
import { accessToken, googleConfigured, readStore } from "@/lib/google";
import { memberOf } from "@/lib/googleAuth";
import { compteUtilise, ecrireComptes, lireComptes, type Compte } from "@/lib/googleAgenda";

// Agendas Google (plusieurs comptes, plusieurs agendas par compte), en lecture seule.
export const maxDuration = 30;
const G = "https://www.googleapis.com/calendar/v3";

type GCal = { id: string; summary?: string; summaryOverride?: string; backgroundColor?: string; primary?: boolean; selected?: boolean };
type GEv = {
  id: string; iCalUID?: string; status?: string; summary?: string; location?: string; hangoutLink?: string;
  start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string };
  attendees?: { email?: string; displayName?: string; responseStatus?: string; self?: boolean; resource?: boolean }[];
};
const rep = (s?: string) => (s === "accepted" ? "oui" : s === "declined" ? "non" : "att");

async function lire(url: string, at: string) {
  const r = await fetch(url, { headers: { authorization: `Bearer ${at}` }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (r.ok) return { ok: true as const, d: await r.json() };
  const t = await r.text().catch(() => "");
  // l'interface « Google Calendar API » doit être activée une fois dans Google Cloud
  return { ok: false as const, err: /accessNotConfigured|SERVICE_DISABLED/.test(t) ? "api" : r.status === 401 || /insufficient/i.test(t) ? "reconnecter" : "google" };
}

function jours(debut: string, fin?: string) {
  const L: string[] = [], d = new Date(debut + "T00:00:00Z"), f = fin ? new Date(fin + "T00:00:00Z") : new Date(+d + 864e5);
  do { L.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); } while (d < f && L.length < 62);
  return L;
}

async function compte(c: Compte) {
  const base = { email: c.email, ok: false, err: "", cals: [] as unknown[], events: [] as Record<string, unknown>[] };
  const at = c.rt ? await accessToken(c.rt).catch(() => null) : null;
  if (!at) return { ...base, err: "reconnecter" };
  const l = await lire(`${G}/users/me/calendarList?maxResults=250`, at).catch(() => ({ ok: false as const, err: "google" }));
  if (!l.ok) return { ...base, err: l.err };
  const cals = ((l.d.items || []) as GCal[]).map((k) => ({ id: k.id, nom: k.summaryOverride || k.summary || k.id, c: k.backgroundColor || "#1a73e8", principal: !!k.primary, on: c.choix[k.id] ?? !!(k.primary || k.selected) }));
  const q = new URLSearchParams({ singleEvents: "true", orderBy: "startTime", maxResults: "2500", timeMin: new Date(Date.now() - 60 * 864e5).toISOString(), timeMax: new Date(Date.now() + 180 * 864e5).toISOString() });
  const lots = await Promise.all(cals.filter((k) => k.on).map(async (k) => {
    const out: Record<string, unknown>[] = [];
    let page = "";
    for (let i = 0; i < 4; i++) {
      const r = await lire(`${G}/calendars/${encodeURIComponent(k.id)}/events?${q}${page ? "&pageToken=" + encodeURIComponent(page) : ""}`, at).catch(() => ({ ok: false as const, err: "google" }));
      if (!r.ok) return { k, out, rate: true };
      for (const e of (r.d.items || []) as GEv[]) {
        if (e.status === "cancelled" || e.attendees?.some((a) => a.self && a.responseStatus === "declined")) continue;
        const ev = { uid: e.iCalUID || e.id, titre: e.summary || "", lieu: e.location || (e.hangoutLink ? "Google Meet" : ""), src: "google", cal: k.nom, c: k.c, compte: c.email,
          invites: (e.attendees || []).filter((a) => a.email && !a.resource).map((a) => ({ email: a.email!.toLowerCase(), nom: a.displayName || "", rep: rep(a.responseStatus) })) };
        if (e.start?.dateTime) out.push({ ...ev, debut: new Date(e.start.dateTime).toISOString(), fin: new Date(e.end?.dateTime || e.start.dateTime).toISOString() });
        else if (e.start?.date) for (const j of jours(e.start.date, e.end?.date)) out.push({ ...ev, jour: true, debut: j + "T00:00:00", fin: j + "T23:59:00" });
      }
      page = r.d.nextPageToken || "";
      if (!page) break;
    }
    return { k, out, rate: false };
  }));
  return { ...base, ok: true, cals: cals.map((k) => ({ ...k, rate: lots.some((x) => x.k.id === k.id && x.rate) })), events: lots.flatMap((x) => x.out) };
}

const non = () => NextResponse.json({ error: "connexion" }, { status: 401 });

export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("org"), me = await memberOf(org);
  if (!me) return non();
  if (!googleConfigured()) return NextResponse.json({ configured: false, comptes: [], events: [] });
  const cs = await lireComptes(org!, me.uid);
  if (!cs) return NextResponse.json({ error: "lecture" }, { status: 502 });
  const R = await Promise.all(cs.map(compte));
  // un même rendez-vous présent dans plusieurs agendas ne s'affiche qu'une fois
  const vus = new Set<string>(), events: Record<string, unknown>[] = [];
  for (const e of R.flatMap((r) => r.events)) { const k = e.uid + "|" + e.debut; if (!vus.has(k)) { vus.add(k); events.push(e); } }
  return NextResponse.json({ configured: true, comptes: R.map(({ email, ok, err, cals }) => ({ email, ok, err, cals })), events }, { headers: { "cache-control": "private, no-store" } });
}

// afficher ou masquer un agenda
export async function PUT(req: NextRequest) {
  const b = await req.json().catch(() => ({})), me = await memberOf(b.org || null);
  if (!me) return non();
  const cs = await lireComptes(b.org, me.uid), c = cs?.find((x) => x.email === b.email);
  if (!cs || !c || !b.choix || typeof b.choix !== "object") return NextResponse.json({ error: "introuvable" }, { status: 404 });
  for (const [k, v] of Object.entries(b.choix).slice(0, 250)) if (k.length < 300) c.choix[k] = !!v;
  return (await ecrireComptes(b.org, me.uid, cs)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "écriture" }, { status: 502 });
}

// retirer un compte Google
export async function DELETE(req: NextRequest) {
  const b = await req.json().catch(() => ({})), me = await memberOf(b.org || null);
  if (!me) return non();
  const cs = await lireComptes(b.org, me.uid), c = cs?.find((x) => x.email === b.email);
  if (!cs || !c) return NextResponse.json({ error: "introuvable" }, { status: 404 });
  if (!(await ecrireComptes(b.org, me.uid, cs.filter((x) => x !== c)))) return NextResponse.json({ error: "écriture" }, { status: 502 });
  // le droit est retiré chez Google seulement s'il ne sert plus ni aux agendas d'un autre hub, ni aux mails
  const mail = Object.entries(readStore(req)).some(([k, l]) => k.startsWith(me.uid + ":") && l.some((x) => x.email === c.email));
  if (c.rt && !mail && !(await compteUtilise(me.uid, c.email))) await fetch("https://oauth2.googleapis.com/revoke?token=" + encodeURIComponent(c.rt), { method: "POST" }).catch(() => {});
  return NextResponse.json({ ok: true });
}
