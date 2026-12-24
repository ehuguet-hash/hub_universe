import ICAL from "ical.js";

// Lit un agenda iCal : fuseaux horaires, répétitions (jour, semaine, mois, année), exceptions et journées entières.
export type Ev = { uid: string; titre: string; lieu: string; debut: string; fin: string; jour?: boolean; invites: { email: string; nom: string; rep: "oui" | "non" | "att" }[] };
const J = 864e5;

// heure sans fuseau connu : celle de Paris
function paris(t: ICAL.Time): Date {
  const g = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second), d = new Date(g);
  const off = new Date(d.toLocaleString("en-US", { timeZone: "Europe/Paris" })).getTime() - new Date(d.toLocaleString("en-US", { timeZone: "UTC" })).getTime();
  return new Date(g - off);
}
const vrai = (t: ICAL.Time) => (!t.zone || t.zone.tzid === "floating" ? paris(t) : t.toJSDate());
const ymd = (t: ICAL.Time) => `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`;

export function lireIcal(txt: string, now = Date.now()): { nom: string; events: Ev[] } {
  const from = now - 60 * J, to = now + 180 * J, out: Ev[] = [];
  const root = new ICAL.Component(ICAL.parse(txt) as unknown as unknown[]);
  root.getAllSubcomponents("vtimezone").forEach((z) => { try { ICAL.TimezoneService.register(z as never); } catch {} });

  const maitres: ICAL.Event[] = [], exc = new Map<string, ICAL.Component[]>();
  for (const c of root.getAllSubcomponents("vevent")) {
    const uid = String(c.getFirstPropertyValue("uid") || "");
    if (c.hasProperty("recurrence-id")) exc.set(uid, [...(exc.get(uid) || []), c]);
    else maitres.push(new ICAL.Event(c));
  }
  const ajoute = (ev: ICAL.Event, s: ICAL.Time, e: ICAL.Time | null) => {
    if (!s || String(ev.component.getFirstPropertyValue("status") || "").toUpperCase() === "CANCELLED") return;
    const base = {
      uid: ev.uid || "", titre: ev.summary || "", lieu: ev.location || "",
      invites: ev.attendees.map((a) => {
        const st = String(a.getParameter("partstat") || "").toUpperCase();
        return { email: String(a.getFirstValue() || "").replace(/^mailto:/i, "").trim().toLowerCase(), nom: String(a.getParameter("cn") || ""), rep: (st === "ACCEPTED" ? "oui" : st === "DECLINED" ? "non" : "att") as "oui" | "non" | "att" };
      }),
    };
    if (s.isDate) {
      const d = s.clone();
      for (let i = 0; i < 62 && (i === 0 || (e && d.compare(e) < 0)); i++) {
        const t = Date.UTC(d.year, d.month - 1, d.day);
        if (t >= from - J && t <= to) out.push({ ...base, jour: true, debut: ymd(d) + "T00:00:00", fin: ymd(d) + "T23:59:00" });
        d.adjust(1, 0, 0, 0);
      }
      return;
    }
    const a = vrai(s), b = e ? vrai(e) : a;
    if (+b >= from && +a <= to) out.push({ ...base, debut: a.toISOString(), fin: b.toISOString() });
  };
  for (const ev of maitres) {
    try {
      if (!ev.isRecurring()) { ajoute(ev, ev.startDate, ev.endDate); continue; }
      (exc.get(ev.uid) || []).forEach((c) => ev.relateException(new ICAL.Event(c)));
      exc.delete(ev.uid);
      const it = ev.iterator();
      let n: ICAL.Time | null, i = 0;
      while (i++ < 6000 && (n = it.next())) {
        const o = ev.getOccurrenceDetails(n);
        if (+vrai(n) > to) break;
        ajoute(o.item, o.startDate, o.endDate);
      }
    } catch {}
  }
  // rendez-vous déplacés dont la série n'est pas dans le fichier
  exc.forEach((l) => l.forEach((c) => { try { const ev = new ICAL.Event(c); ajoute(ev, ev.startDate, ev.endDate); } catch {} }));
  out.sort((a, b) => a.debut.localeCompare(b.debut));
  return { nom: String(root.getFirstPropertyValue("x-wr-calname") || ""), events: out.slice(0, 3000) };
}
