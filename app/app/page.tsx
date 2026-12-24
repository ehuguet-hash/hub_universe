import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ROLE_LABEL, initials } from "@/lib/types";
import HubsMenu from "@/components/HubsMenu";
import assets from "@/lib/hubAssets.json";

// Accueil : la liste de mes hubs, en cartes avec leurs indicateurs
type Todo = { tache?: string; done?: boolean } | null;
type Meeting = { titre?: string; date?: string; todo?: Todo[] };
type Project = { parentId?: string | null };
type Kpi = { reu: number; done: number; tot: number; salles: number; projets: number; membres: number; next: Meeting | null };

function Ring({ pct }: { pct: number }) {
  const r = 27, c = 2 * Math.PI * r;
  return (
    <span className="hc-ring">
      <svg viewBox="0 0 62 62" width="62" height="62" aria-hidden="true">
        <circle cx="31" cy="31" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle cx="31" cy="31" r={r} fill="none" stroke="var(--ink)" strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c.toFixed(1)} strokeDashoffset={(c * (1 - pct / 100)).toFixed(1)} transform="rotate(-90 31 31)" />
      </svg>
      <b>{pct}%</b>
    </span>
  );
}

function quand(d: string) {
  const t = new Date(d), now = new Date();
  const jour = t.toDateString() === now.toDateString() ? "aujourd'hui"
    : t.toDateString() === new Date(now.getTime() + 864e5).toDateString() ? "demain"
    : t.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Paris" });
  return jour + " " + t.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}

export default async function MesHubs() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const [{ data: profile }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("prenom").eq("id", user.id).maybeSingle(),
    supabase.from("memberships").select("role, rang, poste, organizations(id, nom, type, couleur)").eq("user_id", user.id).order("created_at"),
  ]);
  type Row = { role: string; rang: string | null; poste: string | null; organizations: { id: string; nom: string; type: string; couleur: string } | null };
  const hubs = ((rows || []) as unknown as Row[]).filter((r) => r.organizations);
  if (hubs.length === 0) redirect("/bienvenue");

  // Indicateurs : mes réunions et tâches dans chaque hub (règles d'accès : seulement mes données), et le nombre de membres
  const ids = hubs.map((r) => r.organizations!.id);
  const [{ data: docs }, { data: mems }] = await Promise.all([
    supabase.from("hub_docs").select("org_id, coll, data").in("org_id", ids).in("coll", ["meetings", "projects"]),
    supabase.from("memberships").select("org_id").in("org_id", ids),
  ]);
  const kpi: Record<string, Kpi> = {};
  ids.forEach((id) => { kpi[id] = { reu: 0, done: 0, tot: 0, salles: 0, projets: 0, membres: 0, next: null }; });
  const now = Date.now();
  (docs || []).forEach((d: { org_id: string; coll: string; data: unknown }) => {
    const k = kpi[d.org_id]; if (!k) return;
    if (d.coll === "projects") { const p = d.data as Project; if (p.parentId) k.projets++; else k.salles++; return; }
    const m = d.data as Meeting; k.reu++;
    (m.todo || []).forEach((t) => { if (t && t.tache) { k.tot++; if (t.done) k.done++; } });
    if (m.date && +new Date(m.date) > now && (!k.next || +new Date(m.date) < +new Date(k.next.date!))) k.next = m;
  });
  (mems || []).forEach((m: { org_id: string }) => { if (kpi[m.org_id]) kpi[m.org_id].membres++; });

  return (
    <main className="wrap" style={{ maxWidth: 820 }}>
      {/* précharge l'appli pendant qu'on choisit son hub : l'entrée dans un hub est quasi instantanée */}
      <link rel="prefetch" href={assets.js} as="script" />
      <link rel="prefetch" href={assets.css} as="style" />
      <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} />
      <div className="top">
        <div className="brand"><i />Hub Universe</div>
        <a href="/deconnexion">Se déconnecter</a>
      </div>
      <h1 style={{ fontSize: 32 }}>Bonjour{profile?.prenom ? " " + profile.prenom : ""}</h1>
      <p className="lead">Choisissez un hub pour y entrer.</p>

      <div className="hubs">
        {hubs.map((r) => {
          const o = r.organizations!, k = kpi[o.id];
          const pct = k.tot ? Math.round((100 * k.done) / k.tot) : 0;
          return (
            <a key={o.id} className="hubc" href={`/app/hub/${o.id}`} style={{ ["--hc" as string]: o.couleur || "var(--c1)" }}>
              <div className="hc-top">
                <span className="av">{initials(o.nom)}</span>
                <span className="t"><b>{o.nom}</b><small>{[r.rang || ROLE_LABEL[r.role], r.poste].filter(Boolean).join(" · ")}</small></span>
                <span className="gor" aria-hidden="true">›</span>
              </div>
              <div className="hc-prog">
                <Ring pct={pct} />
                <span className="t">
                  <strong>{k.tot ? `${k.done} sur ${k.tot} tâches faites` : "Aucune tâche pour l'instant"}</strong>
                  <small>{k.tot ? (k.tot - k.done ? `${k.tot - k.done} encore à faire ou à valider` : "Tout est fait, bravo !") : "Elles arrivent avec vos synthèses de réunion"}</small>
                </span>
              </div>
              <div className="hc-kpi">
                <div><b>{k.reu}</b><small>réunions</small></div>
                <div><b>{k.salles}</b><small>salles</small></div>
                <div><b>{k.projets}</b><small>projets</small></div>
                <div><b>{k.membres}</b><small>membres</small></div>
              </div>
              <div className="hc-next">📅 <span>Prochaine :</span> {k.next ? `${k.next.titre || "Réunion"} · ${quand(k.next.date!)}` : "aucune réunion prévue"}</div>
            </a>
          );
        })}
      </div>

      <div className="hubs-act">
        <a className="btn" href="/rejoindre">Rejoindre un hub</a>
        <a className="btn" href="/bienvenue?creer=1">+ Créer un hub</a>
      </div>
      <HubsMenu />
    </main>
  );
}
