import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { ROLE_LABEL, initials } from "@/lib/types";

// Accueil : la liste de mes hubs, chacun s'ouvre d'un geste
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

  return (
    <main className="wrap">
      <div className="top">
        <div className="brand"><i />Hub Universe</div>
        <a href="/deconnexion">Se déconnecter</a>
      </div>
      <h1 style={{ fontSize: 32 }}>Bonjour{profile?.prenom ? " " + profile.prenom : ""}</h1>
      <p className="lead">Choisissez un hub pour y entrer.</p>

      <h3>Mes hubs</h3>
      <div style={{ display: "grid", gap: 10 }}>
        {hubs.map((r) => {
          const o = r.organizations!;
          return (
            <a key={o.id} className="hub" href={`/app/hub/${o.id}`}>
              <span className="av" style={{ background: o.couleur }}>{initials(o.nom)}</span>
              <span className="t">
                <b>{o.nom}</b>
                <small>{[r.rang || ROLE_LABEL[r.role], r.poste].filter(Boolean).join(" · ")}</small>
              </span>
              <span className="go">Entrer</span>
            </a>
          );
        })}
      </div>

      <div className="row" style={{ flexWrap: "nowrap", marginTop: 6 }}>
        <a className="btn" href="/rejoindre">Rejoindre un hub</a>
        <a className="btn" href="/bienvenue?creer=1">+ Créer un hub</a>
      </div>
    </main>
  );
}
